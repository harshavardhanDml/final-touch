package store

import (
	"context"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/models"
	"github.com/jackc/pgx/v5"
)

const salonScheduleColumns = `
	status,
	schedule_enabled,
	manual_override,
	opening_minute,
	closing_minute,
	break_start_minute,
	break_end_minute,
	working_days
`

func scanSalonSchedule(
	row pgx.Row,
) (models.SalonStatus, models.SalonSchedule, error) {

	var status string
	var schedule models.SalonSchedule

	err := row.Scan(
		&status,
		&schedule.ScheduleEnabled,
		&schedule.ManualOverride,
		&schedule.OpeningMinute,
		&schedule.ClosingMinute,
		&schedule.BreakStartMinute,
		&schedule.BreakEndMinute,
		&schedule.WorkingDays,
	)

	return models.SalonStatus(status), schedule, err
}

// Retrieve salon schedule
func (q *QueueStore) GetSalonSchedule(
	ctx context.Context,
) (models.SalonSchedule, error) {

	ctx, cancel := context.WithTimeout(
		ctx, 5*time.Second,
	)
	defer cancel()

	_, schedule, err := scanSalonSchedule(
		q.pool.QueryRow(ctx, `
			SELECT `+salonScheduleColumns+`
			FROM salon_state
			WHERE id = 1
		`),
	)

	return schedule, err
}

// Save custom salon schedule
func (q *QueueStore) SaveSalonSchedule(
	ctx context.Context,
	schedule models.SalonSchedule,
) error {

	if err := schedule.Validate(); err != nil {
		return err
	}

	ctx, cancel := context.WithTimeout(
		ctx, 5*time.Second,
	)
	defer cancel()

	tx, currentStatus, err := q.beginMutation(ctx)
	if err != nil {
		return err
	}

	defer tx.Rollback(ctx)

	_, err = tx.Exec(ctx, `
		UPDATE salon_state
		SET
			status = $1,
			schedule_enabled = $2,
			manual_override = FALSE,
			opening_minute = $3,
			closing_minute = $4,
			break_start_minute = $5,
			break_end_minute = $6,
			working_days = $7,
			updated_at = NOW()
		WHERE id = 1
	`,
		string(currentStatus),
		schedule.ScheduleEnabled,
		schedule.OpeningMinute,
		schedule.ClosingMinute,
		schedule.BreakStartMinute,
		schedule.BreakEndMinute,
		schedule.WorkingDays,
	)

	if err != nil {
		return err
	}

	return tx.Commit(ctx)
}

// Resume automatic scheduling
func (q *QueueStore) ResumeSchedule(
	ctx context.Context,
) error {

	ctx, cancel := context.WithTimeout(
		ctx, 5*time.Second,
	)
	defer cancel()

	result, err := q.pool.Exec(ctx, `
		UPDATE salon_state
		SET manual_override = FALSE,
		    updated_at = NOW()
		WHERE id = 1
		  AND schedule_enabled = TRUE
	`)

	if err != nil {
		return err
	}

	if result.RowsAffected() != 1 {
		return conflict(
			"automatic scheduling is not enabled",
		)
	}

	return nil
}
