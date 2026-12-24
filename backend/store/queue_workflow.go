package store

import (
	"context"
	"errors"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/models"
	"github.com/jackc/pgx/v5"
)

func (q *QueueStore) FinishAndStartNext(
	ctx context.Context,
	currentToken int,
	nextToken int,
) (models.QueueItem, models.QueueItem, error) {

	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	empty := models.QueueItem{}

	tx, status, err := q.beginMutation(ctx)

	if err != nil {
		return empty, empty, err
	}
	defer tx.Rollback(ctx)

	// Salon must be open to start the next service
	if status != models.StatusOpen {
		return empty, empty,
			conflict("salon must be open to start the next service")
	}
	// Verify appointment priority and walk-in availability
	firstToken, err := nextWaitingToken(ctx, tx)

	if err != nil {
		return empty, empty, err
	}

	if firstToken != nextToken {
		return empty, empty,
			conflict("next customer has changed")
	}

	// Complete the current service
	completed, err := scanQueueItem(
		tx.QueryRow(ctx, `
			UPDATE queue_entries
			SET status = 'Completed',
				completed_at = NOW()
			WHERE token = $1
			  AND status = 'Serving'
			RETURNING `+queueColumns,
			currentToken),
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return empty, empty,
			conflict("current customer is not being served")
	}

	if err != nil {
		return empty, empty, err
	}

	// Start the next waiting service
	started, err := scanQueueItem(
		tx.QueryRow(ctx, `
			UPDATE queue_entries
			SET status = 'Serving',
				started_at = NOW()
			WHERE token = $1
			  AND status = 'Waiting'
			RETURNING `+queueColumns,
			nextToken),
	)

	if err != nil {
		return empty, empty, err
	}
	// Complete previous appointment
	if err := syncAppointmentStatus(
		ctx, tx, completed,
	); err != nil {
		return empty, empty, err
	}

	// Start next appointment
	if err := syncAppointmentStatus(
		ctx, tx, started,
	); err != nil {
		return empty, empty, err
	}
	// Save both operations together
	if err := tx.Commit(ctx); err != nil {
		return empty, empty, err
	}

	return completed, started, nil
}
