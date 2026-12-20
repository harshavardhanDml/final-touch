package models

import (
	"errors"
	"time"
)

type SalonSchedule struct {
	ScheduleEnabled  bool    `json:"scheduleEnabled"`
	ManualOverride   bool    `json:"manualOverride"`
	OpeningMinute    int     `json:"openingMinute"`
	ClosingMinute    int     `json:"closingMinute"`
	BreakStartMinute *int    `json:"breakStartMinute"`
	BreakEndMinute   *int    `json:"breakEndMinute"`
	WorkingDays      []int16 `json:"workingDays"`
}

var salonTimezone = time.FixedZone(
	"IST",
	5*60*60+30*60,
)

// Calculate the current salon availability
func (s SalonSchedule) EffectiveStatus(
	manualStatus SalonStatus,
	now time.Time,
) SalonStatus {

	if !s.ScheduleEnabled || s.ManualOverride {
		return manualStatus
	}

	localTime := now.In(salonTimezone)

	currentDay := int16(localTime.Weekday())

	isWorkingDay := false

	for _, day := range s.WorkingDays {
		if day == currentDay {
			isWorkingDay = true
			break
		}
	}

	if !isWorkingDay {
		return StatusClosed
	}

	currentMinute := localTime.Hour()*60 +
		localTime.Minute()

	if currentMinute < s.OpeningMinute ||
		currentMinute >= s.ClosingMinute {
		return StatusClosed
	}

	if s.BreakStartMinute != nil &&
		s.BreakEndMinute != nil {

		if currentMinute >= *s.BreakStartMinute &&
			currentMinute < *s.BreakEndMinute {
			return StatusOnBreak
		}
	}

	return StatusOpen
}

// Validate custom salon timings
func (s SalonSchedule) Validate() error {

	if s.OpeningMinute < 0 ||
		s.OpeningMinute >= 1440 ||
		s.ClosingMinute <= s.OpeningMinute ||
		s.ClosingMinute >= 1440 {

		return errors.New(
			"closing time must be after opening time",
		)
	}

	if (s.BreakStartMinute == nil) !=
		(s.BreakEndMinute == nil) {

		return errors.New(
			"both break timings must be provided",
		)
	}

	if s.BreakStartMinute != nil &&
		s.BreakEndMinute != nil {

		if *s.BreakStartMinute < s.OpeningMinute ||
			*s.BreakEndMinute > s.ClosingMinute ||
			*s.BreakStartMinute >= *s.BreakEndMinute {

			return errors.New(
				"break must be within working hours",
			)
		}
	}

	if len(s.WorkingDays) == 0 ||
		len(s.WorkingDays) > 7 {

		return errors.New(
			"select at least one valid working day",
		)
	}

	seen := make(map[int16]bool)

	for _, day := range s.WorkingDays {

		if day < 0 || day > 6 || seen[day] {
			return errors.New(
				"invalid or duplicate working day",
			)
		}

		seen[day] = true
	}

	return nil
}
