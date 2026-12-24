package store

import (
	"context"
	"errors"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/models"
	"github.com/jackc/pgx/v5"
)

var ErrAppointmentNotFound = errors.New(
	"appointment not found or invalid booking key",
)

// Retrieve a customer's own appointment
func (q *QueueStore) GetOwnedAppointment(
	ctx context.Context,
	id int64,
	bookingKey string,
) (models.Appointment, error) {

	ctx, cancel := context.WithTimeout(
		ctx, 5*time.Second,
	)
	defer cancel()

	appointment, err := scanAppointment(
		q.pool.QueryRow(ctx, `
			SELECT `+appointmentColumns+`
			FROM appointments
			WHERE id = $1
			  AND booking_key_hash = $2
		`,
			id,
			hashCancellationKey(bookingKey),
		),
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return models.Appointment{}, ErrAppointmentNotFound
	}

	return appointment, err
}

// Cancel a customer appointment
func (q *QueueStore) CancelAppointment(
	ctx context.Context,
	id int64,
	bookingKey string,
) (models.Appointment, error) {

	ctx, cancel := context.WithTimeout(
		ctx, 5*time.Second,
	)
	defer cancel()

	tx, _, err := q.beginMutation(ctx)

	if err != nil {
		return models.Appointment{}, err
	}

	defer tx.Rollback(ctx)

	appointment, err := scanAppointment(
		tx.QueryRow(ctx, `
			SELECT `+appointmentColumns+`
			FROM appointments
			WHERE id = $1
			  AND booking_key_hash = $2
			FOR UPDATE
		`,
			id,
			hashCancellationKey(bookingKey),
		),
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return models.Appointment{}, ErrAppointmentNotFound
	}

	if err != nil {
		return models.Appointment{}, err
	}

	if appointment.Status == models.AppointmentCancelled {
		return appointment, nil
	}

	if appointment.Status != models.AppointmentBooked &&
		appointment.Status != models.AppointmentCheckedIn {

		return models.Appointment{},
			conflict("this appointment cannot be cancelled")
	}

	// Cancel any associated waiting queue entry
	if appointment.QueueToken != nil {

		result, err := tx.Exec(ctx, `
			UPDATE queue_entries
			SET status = 'Cancelled',
			    cancelled_at = NOW()
			WHERE token = $1
			  AND status = 'Waiting'
		`, *appointment.QueueToken)

		if err != nil {
			return models.Appointment{}, err
		}

		if result.RowsAffected() != 1 {
			return models.Appointment{},
				conflict("customer is no longer waiting")
		}
	}

	appointment, err = scanAppointment(
		tx.QueryRow(ctx, `
			UPDATE appointments
			SET status = 'Cancelled',
			    updated_at = NOW()
			WHERE id = $1
			RETURNING `+appointmentColumns,
			id,
		),
	)

	if err != nil {
		return models.Appointment{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return models.Appointment{}, err
	}

	return appointment, nil
}
