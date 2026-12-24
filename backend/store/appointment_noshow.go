package store

import (
	"context"
	"time"
)

// Automatically mark missed appointments
func (q *QueueStore) MarkNoShows(
	ctx context.Context,
) (int64, error) {

	ctx, cancel := context.WithTimeout(
		ctx,
		5*time.Second,
	)
	defer cancel()

	tx, _, err := q.beginMutation(ctx)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback(ctx)

	// Use the existing 10-minute grace period
	deadline := time.Now().Add(
		-appointmentGracePeriod,
	)

	result, err := tx.Exec(ctx, `
        UPDATE appointments
        SET status = 'NoShow',
            updated_at = NOW()
        WHERE status = 'Booked'
          AND starts_at <= $1
          AND checked_in_at IS NULL
          AND queue_token IS NULL
    `, deadline)

	if err != nil {
		return 0, err
	}

	if err := tx.Commit(ctx); err != nil {
		return 0, err
	}

	return result.RowsAffected(), nil
}
