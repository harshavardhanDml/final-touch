package store

import (
	"context"
	"crypto/subtle"
	"errors"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/models"
	"github.com/jackc/pgx/v5"
)

// Start serving the next eligible customer
func (q *QueueStore) StartService(
	ctx context.Context,
	token int,
) (models.QueueItem, error) {

	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	tx, status, err := q.beginMutation(ctx)
	if err != nil {
		return models.QueueItem{}, err
	}
	defer tx.Rollback(ctx)

	// Check salon availability
	if status != models.StatusOpen {
		return models.QueueItem{},
			conflict("cannot start service: salon is currently " +
				string(status))
	}

	// Check whether another customer is being served
	var serving bool

	err = tx.QueryRow(ctx, `
        SELECT EXISTS (
            SELECT 1
            FROM queue_entries
            WHERE status = 'Serving'
        )
    `).Scan(&serving)

	if err != nil {
		return models.QueueItem{}, err
	}

	if serving {
		return models.QueueItem{},
			conflict("another customer is already being served")
	}

	// Check appointment priority and walk-in availability
	firstToken, err := nextWaitingToken(ctx, tx)

	if err != nil {
		return models.QueueItem{}, err
	}

	if firstToken != token {
		return models.QueueItem{},
			conflict("another customer has priority")
	}

	// Start customer service
	item, err := scanQueueItem(
		tx.QueryRow(ctx, `
            UPDATE queue_entries
            SET status = 'Serving',
                started_at = NOW()
            WHERE token = $1
              AND status = 'Waiting'
            RETURNING `+queueColumns, token),
	)

	if err != nil {
		return models.QueueItem{}, err
	}

	// Synchronize appointment status
	if err := syncAppointmentStatus(ctx, tx, item); err != nil {
		return models.QueueItem{}, err
	}

	// Save both changes together
	if err := tx.Commit(ctx); err != nil {
		return models.QueueItem{}, err
	}

	return item, nil
}

// Complete an active service
func (q *QueueStore) CompleteService(
	ctx context.Context,
	token int,
) (models.QueueItem, error) {

	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	tx, _, err := q.beginMutation(ctx)
	if err != nil {
		return models.QueueItem{}, err
	}
	defer tx.Rollback(ctx)

	// Complete the current customer service
	item, err := scanQueueItem(
		tx.QueryRow(ctx, `
            UPDATE queue_entries
            SET status = 'Completed',
                completed_at = NOW()
            WHERE token = $1
              AND status = 'Serving'
            RETURNING `+queueColumns, token),
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return models.QueueItem{},
			conflict("customer is not currently being served")
	}

	if err != nil {
		return models.QueueItem{}, err
	}

	// Synchronize appointment status
	if err := syncAppointmentStatus(ctx, tx, item); err != nil {
		return models.QueueItem{}, err
	}

	// Save both changes together
	if err := tx.Commit(ctx); err != nil {
		return models.QueueItem{}, err
	}

	return item, nil
}

// Cancel a waiting queue registration
func (q *QueueStore) CancelQueue(
	ctx context.Context,
	token int,
	key string,
) error {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	tx, _, err := q.beginMutation(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	var storedHash string
	var status string

	err = tx.QueryRow(ctx, `
		SELECT cancellation_key_hash, status
		FROM queue_entries
		WHERE token = $1
	`, token).Scan(&storedHash, &status)

	if errors.Is(err, pgx.ErrNoRows) {
		return conflict("customer token not found")
	}

	if err != nil {
		return err
	}

	// Protect customer cancellation
	providedHash := hashCancellationKey(key)

	if key == "" || subtle.ConstantTimeCompare(
		[]byte(storedHash),
		[]byte(providedHash),
	) != 1 {
		return conflict("invalid cancellation key")
	}

	if status != models.StatusWaiting {
		return conflict("only waiting customers can cancel")
	}

	result, err := tx.Exec(ctx, `
		UPDATE queue_entries
		SET status = 'Cancelled',
			cancelled_at = NOW()
		WHERE token = $1
		  AND status = 'Waiting'
	`, token)

	if err != nil {
		return err
	}

	if result.RowsAffected() != 1 {
		return conflict("unable to cancel queue registration")
	}

	return tx.Commit(ctx)
}

// Synchronize appointment status with live queue
func syncAppointmentStatus(
	ctx context.Context,
	tx pgx.Tx,
	item models.QueueItem,
) error {

	var currentStatus string

	err := tx.QueryRow(ctx, `
        SELECT status
        FROM appointments
        WHERE queue_token = $1
        FOR UPDATE
    `, item.Token).Scan(&currentStatus)

	// Walk-in customers have no appointment
	if errors.Is(err, pgx.ErrNoRows) {
		return nil
	}

	if err != nil {
		return err
	}

	// Verify valid appointment transitions
	switch item.Status {
	case "Serving":
		if currentStatus != "CheckedIn" {
			return conflict(
				"appointment is not checked in",
			)
		}

	case "Completed":
		if currentStatus != "Serving" {
			return conflict(
				"appointment is not being served",
			)
		}

	default:
		return conflict(
			"invalid appointment status transition",
		)
	}

	result, err := tx.Exec(ctx, `
        UPDATE appointments
        SET status = $2,
            updated_at = NOW()
        WHERE queue_token = $1
          AND status = $3
    `,
		item.Token,
		string(item.Status),
		currentStatus,
	)

	if err != nil {
		return err
	}

	if result.RowsAffected() != 1 {
		return conflict(
			"unable to update appointment status",
		)
	}

	return nil
}
