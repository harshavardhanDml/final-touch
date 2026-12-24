package store

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/models"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

// Calculate available slots using database reservations
func (q *QueueStore) appointmentSlots(
	ctx context.Context,
	tx pgx.Tx,
	service models.Service,
	bookingDate string,
) ([]models.AppointmentSlot, error) {

	now := time.Now()

	date, err := models.ParseBookingDate(
		bookingDate,
		now,
	)

	if err != nil {
		return nil, conflict(err.Error())
	}

	manualStatus, schedule, err := scanSalonSchedule(
		tx.QueryRow(ctx, `
			SELECT `+salonScheduleColumns+`
			FROM salon_state
			WHERE id = 1
		`),
	)

	if err != nil {
		return nil, err
	}

	// Do not offer same-day slots during an
	// indefinite manual closure or break.
	if date.Format("2006-01-02") ==
		now.In(date.Location()).Format("2006-01-02") &&
		(!schedule.ScheduleEnabled || schedule.ManualOverride) &&
		manualStatus != models.StatusOpen {

		return []models.AppointmentSlot{}, nil
	}

	rows, err := tx.Query(ctx, `
		SELECT starts_at, ends_at
		FROM appointments
		WHERE status IN ('Booked', 'CheckedIn', 'Serving')
		  AND starts_at < $2
		  AND ends_at > $1

		UNION ALL

		SELECT
			started_at,
			GREATEST(
				started_at + duration * INTERVAL '1 minute',
				NOW() + INTERVAL '15 minutes'
			)
		FROM queue_entries
		WHERE status = 'Serving'
		  AND started_at IS NOT NULL
	`,
		date,
		date.AddDate(0, 0, 1),
	)

	if err != nil {
		return nil, err
	}

	defer rows.Close()

	blocked := make([]models.AppointmentSlot, 0)

	for rows.Next() {

		var slot models.AppointmentSlot

		if err := rows.Scan(
			&slot.StartsAt,
			&slot.EndsAt,
		); err != nil {
			return nil, err
		}

		blocked = append(blocked, slot)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return models.GenerateAppointmentSlots(
		schedule,
		date,
		service.Duration,
		now,
		blocked,
	), nil
}

// Retrieve available slots
func (q *QueueStore) GetAppointmentSlots(
	ctx context.Context,
	service models.Service,
	bookingDate string,
) ([]models.AppointmentSlot, error) {

	ctx, cancel := context.WithTimeout(
		ctx, 5*time.Second,
	)
	defer cancel()

	tx, _, err := q.beginMutation(ctx)

	if err != nil {
		return nil, err
	}

	defer tx.Rollback(ctx)

	return q.appointmentSlots(
		ctx,
		tx,
		service,
		bookingDate,
	)
}

const appointmentColumns = `
	id, service_id, service, price, duration,
	customer_name, customer_phone,
	starts_at, ends_at, status,
	queue_token, created_at
`

func scanAppointment(
	row pgx.Row,
) (models.Appointment, error) {

	var appointment models.Appointment
	var status string

	err := row.Scan(
		&appointment.ID,
		&appointment.ServiceID,
		&appointment.Service,
		&appointment.Price,
		&appointment.Duration,
		&appointment.CustomerName,
		&appointment.CustomerPhone,
		&appointment.StartsAt,
		&appointment.EndsAt,
		&status,
		&appointment.QueueToken,
		&appointment.CreatedAt,
	)

	appointment.Status = models.AppointmentStatus(status)

	return appointment, err
}

// Create an appointment safely
func (q *QueueStore) CreateAppointment(
	ctx context.Context,
	service models.Service,
	bookingDate string,
	startsAt time.Time,
	name string,
	phone string,
) (models.Appointment, string, error) {

	ctx, cancel := context.WithTimeout(
		ctx, 5*time.Second,
	)
	defer cancel()

	tx, _, err := q.beginMutation(ctx)

	if err != nil {
		return models.Appointment{}, "", err
	}

	defer tx.Rollback(ctx)

	// Recheck available slots inside the transaction
	slots, err := q.appointmentSlots(
		ctx,
		tx,
		service,
		bookingDate,
	)

	if err != nil {
		return models.Appointment{}, "", err
	}

	var selectedSlot *models.AppointmentSlot

	for i := range slots {

		if slots[i].StartsAt.Equal(startsAt) {
			selectedSlot = &slots[i]
			break
		}
	}

	if selectedSlot == nil {
		return models.Appointment{}, "",
			conflict("selected time slot is no longer available")
	}

	// Generate a private booking key
	var randomKey [32]byte

	if _, err := rand.Read(randomKey[:]); err != nil {
		return models.Appointment{}, "", err
	}

	bookingKey := hex.EncodeToString(randomKey[:])

	appointment, err := scanAppointment(
		tx.QueryRow(ctx, `
			INSERT INTO appointments (
				service_id,
				service,
				price,
				duration,
				customer_name,
				customer_phone,
				starts_at,
				ends_at,
				booking_key_hash
			)
			VALUES (
				$1, $2, $3, $4, $5,
				$6, $7, $8, $9
			)
			RETURNING `+appointmentColumns,
			service.ID,
			service.Name,
			service.Price,
			service.Duration,
			name,
			phone,
			selectedSlot.StartsAt,
			selectedSlot.EndsAt,
			hashCancellationKey(bookingKey),
		),
	)

	if err != nil {

		var pgErr *pgconn.PgError

		if errors.As(err, &pgErr) &&
			pgErr.Code == "23P01" {

			return models.Appointment{}, "",
				conflict("this appointment overlaps another booking")
		}

		return models.Appointment{}, "", err
	}

	if err := tx.Commit(ctx); err != nil {
		return models.Appointment{}, "", err
	}

	return appointment, bookingKey, nil
}

// Retrieve appointments for the barber dashboard
func (q *QueueStore) GetBarberAppointments(
	ctx context.Context,
	bookingDate string,
) ([]models.Appointment, error) {

	ctx, cancel := context.WithTimeout(
		ctx, 5*time.Second,
	)
	defer cancel()

	date, err := models.ParseBookingDate(
		bookingDate,
		time.Now(),
	)

	if err != nil {
		return nil, err
	}

	rows, err := q.pool.Query(ctx, `
		SELECT `+appointmentColumns+`
		FROM appointments
		WHERE starts_at >= $1
		  AND starts_at < $2
		  AND status <> 'Cancelled'
		ORDER BY starts_at ASC
	`,
		date,
		date.AddDate(0, 0, 1),
	)

	if err != nil {
		return nil, err
	}

	defer rows.Close()

	appointments := make([]models.Appointment, 0)

	for rows.Next() {

		appointment, err := scanAppointment(rows)

		if err != nil {
			return nil, err
		}

		appointments = append(
			appointments,
			appointment,
		)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return appointments, nil
}
