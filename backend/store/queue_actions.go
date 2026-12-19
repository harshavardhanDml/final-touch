package store

import (
	"context"
	"crypto/subtle"
	"errors"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/models"
	"github.com/jackc/pgx/v5"
)

// Start serving the first waiting customer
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

	if status != models.StatusOpen {
		return models.QueueItem{},
			conflict("cannot start service: salon is currently " +
				string(status))
	}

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

	var firstToken int

	err = tx.QueryRow(ctx, `
		SELECT token
		FROM queue_entries
		WHERE status = 'Waiting'
		ORDER BY token
		LIMIT 1
	`).Scan(&firstToken)

	if errors.Is(err, pgx.ErrNoRows) {
		return models.QueueItem{},
			conflict("no waiting customer found")
	}

	if err != nil {
		return models.QueueItem{}, err
	}

	if firstToken != token {
		return models.QueueItem{},
			conflict("only the first waiting customer can be served")
	}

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
