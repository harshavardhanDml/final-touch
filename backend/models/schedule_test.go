package models

import (
	"testing"
	"time"
)

func TestEffectiveStatus(t *testing.T) {
	breakStart := 780
	breakEnd := 840

	schedule := SalonSchedule{
		ScheduleEnabled:  true,
		OpeningMinute:    540,
		ClosingMinute:    1260,
		BreakStartMinute: &breakStart,
		BreakEndMinute:   &breakEnd,
		WorkingDays:      []int16{1, 2, 3, 4, 5, 6},
	}

	tests := []struct {
		name     string
		hour     int
		minute   int
		expected SalonStatus
	}{
		{"Before opening", 8, 59, StatusClosed},
		{"Opening time", 9, 0, StatusOpen},
		{"Before break", 12, 59, StatusOpen},
		{"Break starts", 13, 0, StatusOnBreak},
		{"Break ends", 14, 0, StatusOpen},
		{"Before closing", 20, 59, StatusOpen},
		{"Closing time", 21, 0, StatusClosed},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			now := time.Date(
				2026, 12, 21,
				tt.hour, tt.minute, 0, 0,
				salonTimezone,
			)

			result := schedule.EffectiveStatus(
				StatusOpen,
				now,
			)

			if result != tt.expected {
				t.Errorf(
					"Expected %s, got %s",
					tt.expected,
					result,
				)
			}
		})
	}
}
func TestScheduleModes(t *testing.T) {
	now := time.Date(
		2026, 12, 21,
		10, 0, 0, 0,
		salonTimezone,
	)

	schedule := SalonSchedule{
		ScheduleEnabled: true,
		OpeningMinute:   540,
		ClosingMinute:   1260,
		WorkingDays:     []int16{1},
	}

	t.Run("Working day", func(t *testing.T) {
		if schedule.EffectiveStatus(StatusClosed, now) != StatusOpen {
			t.Fatal("Salon should be open")
		}
	})

	t.Run("Weekly holiday", func(t *testing.T) {
		nextDay := now.AddDate(0, 0, 1)

		if schedule.EffectiveStatus(StatusOpen, nextDay) != StatusClosed {
			t.Fatal("Salon should be closed on holiday")
		}
	})

	t.Run("Manual override", func(t *testing.T) {
		custom := schedule
		custom.ManualOverride = true

		if custom.EffectiveStatus(StatusOnBreak, now) != StatusOnBreak {
			t.Fatal("Manual override should take priority")
		}
	})

	t.Run("Automation disabled", func(t *testing.T) {
		custom := schedule
		custom.ScheduleEnabled = false

		if custom.EffectiveStatus(StatusClosed, now) != StatusClosed {
			t.Fatal("Manual status should be preserved")
		}
	})
}
