package store

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/models"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type QueueStore struct {
	pool *pgxpool.Pool
}

func NewQueueStore(pool *pgxpool.Pool) *QueueStore {
	return &QueueStore{pool: pool}
}

type QueueConflictError struct {
	Message string
}

func (e *QueueConflictError) Error() string {
	return e.Message
}

func conflict(message string) error {
	return &QueueConflictError{Message: message}
}

const queueColumns = `
	token, service_id, service, duration,
	price, status, joined_at
`

// Convert a database row into a queue item
func scanQueueItem(row pgx.Row) (models.QueueItem, error) {
	var item models.QueueItem

	err := row.Scan(
		&item.Token,
		&item.ServiceID,
		&item.Service,
		&item.Duration,
		&item.Price,
		&item.Status,
		&item.JoinedAt,
	)

	return item, err
}

// Lock the salon state during queue changes
func (q *QueueStore) beginMutation(
	ctx context.Context,
) (pgx.Tx, models.SalonStatus, error) {

	tx, err := q.pool.Begin(ctx)
	if err != nil {
		return nil, "", err
	}

	manualStatus, schedule, err := scanSalonSchedule(
		tx.QueryRow(ctx, `
			SELECT `+salonScheduleColumns+`
			FROM salon_state
			WHERE id = 1
			FOR UPDATE
		`),
	)

	if err != nil {
		_ = tx.Rollback(ctx)
		return nil, "", err
	}

	status := schedule.EffectiveStatus(
		manualStatus,
		time.Now(),
	)

	return tx, status, nil
}

// Hash a private cancellation key
func hashCancellationKey(key string) string {
	hash := sha256.Sum256([]byte(key))
	return hex.EncodeToString(hash[:])
}

// Retrieve salon availability
func (q *QueueStore) GetSalonStatus(
	ctx context.Context,
) (models.SalonStatus, error) {

	ctx, cancel := context.WithTimeout(
		ctx, 5*time.Second,
	)
	defer cancel()

	manualStatus, schedule, err := scanSalonSchedule(
		q.pool.QueryRow(ctx, `
			SELECT `+salonScheduleColumns+`
			FROM salon_state
			WHERE id = 1
		`),
	)

	if err != nil {
		return "", err
	}

	return schedule.EffectiveStatus(
		manualStatus,
		time.Now(),
	), nil
}

// Update salon availability
func (q *QueueStore) SetSalonStatus(
	ctx context.Context,
	status models.SalonStatus,
) error {
	if !models.IsValidSalonStatus(status) {
		return conflict("invalid salon status")
	}

	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	result, err := q.pool.Exec(ctx, `
		UPDATE salon_state
		SET status = $1,
    manual_override = schedule_enabled,
    updated_at = NOW()
		WHERE id = 1
	`, string(status))

	if err != nil {
		return err
	}

	if result.RowsAffected() != 1 {
		return errors.New("salon state not found")
	}

	return nil
}

// Retrieve current queue and completed services
func (q *QueueStore) GetQueue(
	ctx context.Context,
) ([]models.QueueItem, *int, error) {

	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	// Read queue and priority from the same database snapshot
	tx, err := q.pool.BeginTx(ctx, pgx.TxOptions{
		IsoLevel:   pgx.RepeatableRead,
		AccessMode: pgx.ReadOnly,
	})

	if err != nil {
		return nil, nil, err
	}

	defer tx.Rollback(ctx)

	rows, err := tx.Query(ctx, `
        SELECT `+queueColumns+`
        FROM queue_entries
        WHERE status <> 'Cancelled'
        ORDER BY token
    `)

	if err != nil {
		return nil, nil, err
	}

	defer rows.Close()

	items := make([]models.QueueItem, 0)

	for rows.Next() {
		item, err := scanQueueItem(rows)

		if err != nil {
			return nil, nil, err
		}

		items = append(items, item)
	}

	if err := rows.Err(); err != nil {
		return nil, nil, err
	}

	rows.Close()

	// Calculate the next eligible customer
	token, err := nextWaitingToken(ctx, tx)

	if err != nil {
		var queueConflict *QueueConflictError

		if errors.As(err, &queueConflict) {
			// No eligible customer at this moment
			return items, nil, nil
		}

		return nil, nil, err
	}

	return items, &token, nil
}

// Join the permanent queue
func (q *QueueStore) JoinQueue(
	ctx context.Context,
	service models.Service,
) (models.QueueItem, error) {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	tx, status, err := q.beginMutation(ctx)
	if err != nil {
		return models.QueueItem{}, err
	}
	defer tx.Rollback(ctx)

	if status != models.StatusOpen {
		return models.QueueItem{},
			conflict("salon is currently " + string(status))
	}

	var key [32]byte

	if _, err := rand.Read(key[:]); err != nil {
		return models.QueueItem{}, err
	}

	cancellationKey := hex.EncodeToString(key[:])

	item, err := scanQueueItem(
		tx.QueryRow(ctx, `
			INSERT INTO queue_entries (
				service_id,
				service,
				duration,
				price,
				cancellation_key_hash
			)
			VALUES ($1, $2, $3, $4, $5)
			RETURNING `+queueColumns,
			service.ID,
			service.Name,
			service.Duration,
			service.Price,
			hashCancellationKey(cancellationKey),
		),
	)

	if err != nil {
		return models.QueueItem{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return models.QueueItem{}, err
	}

	item.CancellationKey = cancellationKey

	return item, nil
}
