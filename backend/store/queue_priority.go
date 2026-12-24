package store

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
)

// Determine which customer can be served next
func nextWaitingToken(
	ctx context.Context,
	tx pgx.Tx,
) (int, error) {

	now := time.Now()

	var token int
	var duration int
	var isAppointment bool

	// Give priority to checked-in appointments
	// whose reserved time has arrived
	err := tx.QueryRow(ctx, `
        SELECT
            q.token,
            q.duration,
            a.id IS NOT NULL
        FROM queue_entries q
        LEFT JOIN appointments a
            ON a.queue_token = q.token
        WHERE q.status = 'Waiting'
          AND (
              a.id IS NULL
              OR (
                  a.status = 'CheckedIn'
                  AND a.starts_at <= $1
              )
          )
        ORDER BY
            a.starts_at ASC NULLS LAST,
            q.token ASC
        LIMIT 1
    `, now).Scan(
		&token,
		&duration,
		&isAppointment,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return 0, conflict(
			"no customer is ready for service yet",
		)
	}

	if err != nil {
		return 0, err
	}

	// Appointment is ready for service
	if isAppointment {
		return token, nil
	}

	// Calculate expected walk-in completion time
	expectedFinish := now.Add(
		time.Duration(duration) * time.Minute,
	)

	var appointmentConflict bool

	// Protect upcoming appointment reservations
	err = tx.QueryRow(ctx, `
        SELECT EXISTS (
            SELECT 1
            FROM appointments
            WHERE starts_at < $1
              AND (
                  status = 'CheckedIn'
                  OR (
                      status = 'Booked'
                      AND starts_at > $2
                  )
              )
        )
    `,
		expectedFinish,
		now.Add(-appointmentGracePeriod),
	).Scan(&appointmentConflict)

	if err != nil {
		return 0, err
	}

	if appointmentConflict {
		return 0, conflict(
			"this service would delay a reserved appointment",
		)
	}

	return token, nil
}
