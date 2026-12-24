package store

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/models"
	"github.com/jackc/pgx/v5"
)

const (
	appointmentEarlyCheckIn = 15 * time.Minute
	appointmentGracePeriod  = 10 * time.Minute
)

// Check in a customer with a confirmed appointment
func (q *QueueStore) CheckInAppointment(
	ctx context.Context,
	id int64,
	bookingKey string,
) (models.Appointment, error) {

	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	empty := models.Appointment{}

	tx, _, err := q.beginMutation(ctx)
	if err != nil {
		return empty, err
	}
	defer tx.Rollback(ctx)

	// Verify appointment ownership
	appointment, err := scanAppointment(
		tx.QueryRow(ctx, `
            SELECT `+appointmentColumns+`
            FROM appointments
            WHERE id = $1
              AND booking_key_hash = $2
            FOR UPDATE
        `, id, hashCancellationKey(bookingKey)),
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return empty, ErrAppointmentNotFound
	}

	if err != nil {
		return empty, err
	}

	// Prevent duplicate check-ins
	if appointment.Status == models.AppointmentCheckedIn {
		return appointment, nil
	}

	if appointment.Status != models.AppointmentBooked {
		return empty, conflict(
			"appointment is not available for check-in",
		)
	}

	now := time.Now()

	earliest := appointment.StartsAt.Add(
		-appointmentEarlyCheckIn,
	)

	deadline := appointment.StartsAt.Add(
		appointmentGracePeriod,
	)

	if now.Before(earliest) {
		return empty, conflict(
			"check-in opens 15 minutes before your appointment",
		)
	}

	if !now.Before(deadline) {
		return empty, conflict(
			"appointment check-in time has expired",
		)
	}

	// Generate a separate private queue key
	var key [32]byte

	if _, err := rand.Read(key[:]); err != nil {
		return empty, err
	}

	cancellationKey := hex.EncodeToString(key[:])

	var token int64

	// Add appointment customer to the live queue
	err = tx.QueryRow(ctx, `
        INSERT INTO queue_entries (
            service_id,
            service,
            duration,
            price,
            cancellation_key_hash
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING token
    `,
		appointment.ServiceID,
		appointment.Service,
		appointment.Duration,
		appointment.Price,
		hashCancellationKey(cancellationKey),
	).Scan(&token)

	if err != nil {
		return empty, err
	}

	// Connect the appointment with its queue token
	updated, err := scanAppointment(
		tx.QueryRow(ctx, `
            UPDATE appointments
            SET status = 'CheckedIn',
                queue_token = $2,
                checked_in_at = NOW(),
                updated_at = NOW()
            WHERE id = $1
              AND status = 'Booked'
            RETURNING `+appointmentColumns,
			id, token),
	)

	if err != nil {
		return empty, err
	}

	if err := tx.Commit(ctx); err != nil {
		return empty, err
	}

	return updated, nil
}
