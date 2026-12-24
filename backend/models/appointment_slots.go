package models

import (
	"errors"
	"time"
)

const (
	SlotStepMinutes = 5
	BookingLeadTime = 15 * time.Minute
	MaxBookingDays  = 14
)

// Validate appointment date
func ParseBookingDate(
	value string,
	now time.Time,
) (time.Time, error) {

	date, err := time.ParseInLocation(
		"2006-01-02",
		value,
		salonTimezone,
	)

	if err != nil {
		return time.Time{},
			errors.New("invalid booking date")
	}

	localNow := now.In(salonTimezone)

	today := time.Date(
		localNow.Year(),
		localNow.Month(),
		localNow.Day(),
		0, 0, 0, 0,
		salonTimezone,
	)

	if date.Before(today) ||
		date.After(today.AddDate(0, 0, MaxBookingDays)) {

		return time.Time{},
			errors.New("booking date is outside the allowed range")
	}

	return date, nil
}

// Generate available appointment slots
func GenerateAppointmentSlots(
	schedule SalonSchedule,
	date time.Time,
	duration int,
	now time.Time,
	blocked []AppointmentSlot,
) []AppointmentSlot {

	slots := make([]AppointmentSlot, 0)

	if duration <= 0 || duration > 1440 ||
		schedule.Validate() != nil {
		return slots
	}

	date = date.In(salonTimezone)

	workingDay := false

	for _, day := range schedule.WorkingDays {
		if day == int16(date.Weekday()) {
			workingDay = true
			break
		}
	}

	if !workingDay {
		return slots
	}

	dayStart := time.Date(
		date.Year(),
		date.Month(),
		date.Day(),
		0, 0, 0, 0,
		salonTimezone,
	)

	for minute := schedule.OpeningMinute; minute+duration <= schedule.ClosingMinute; minute += SlotStepMinutes {

		endMinute := minute + duration

		// Skip slots overlapping the scheduled break
		if schedule.BreakStartMinute != nil &&
			schedule.BreakEndMinute != nil {

			if minute < *schedule.BreakEndMinute &&
				endMinute > *schedule.BreakStartMinute {
				continue
			}
		}

		start := dayStart.Add(
			time.Duration(minute) * time.Minute,
		)

		end := start.Add(
			time.Duration(duration) * time.Minute,
		)

		// Ignore past and last-minute slots
		if start.Before(now.Add(BookingLeadTime)) {
			continue
		}

		// Check existing reservations
		overlap := false

		for _, reservation := range blocked {

			if start.Before(reservation.EndsAt) &&
				reservation.StartsAt.Before(end) {

				overlap = true
				break
			}
		}

		if overlap {
			continue
		}

		slots = append(slots, AppointmentSlot{
			StartsAt: start,
			EndsAt:   end,
		})
	}

	return slots
}
