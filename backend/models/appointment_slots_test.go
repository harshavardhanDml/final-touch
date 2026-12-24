package models

import (
	"reflect"
	"testing"
	"time"
)

func TestGenerateAppointmentSlots(t *testing.T) {

	date := time.Date(
		2026, 12, 21,
		0, 0, 0, 0,
		salonTimezone,
	)

	now := date.Add(8 * time.Hour)

	schedule := SalonSchedule{
		OpeningMinute: 540,
		ClosingMinute: 660,
		WorkingDays:   []int16{1},
	}

	breakStart := 600
	breakEnd := 615

	breakSchedule := schedule
	breakSchedule.BreakStartMinute = &breakStart
	breakSchedule.BreakEndMinute = &breakEnd

	reservations := []AppointmentSlot{
		{
			StartsAt: date.Add(555 * time.Minute),
			EndsAt:   date.Add(575 * time.Minute),
		},
	}
	tests := []struct {
		name     string
		schedule SalonSchedule
		date     time.Time
		now      time.Time
		blocked  []AppointmentSlot
		expected []string
	}{
		{
			name:     "Normal working hours",
			schedule: schedule,
			date:     date,
			now:      now,
			expected: []string{
				"09:00", "09:05", "09:10", "09:15",
				"09:20", "09:25", "09:30", "09:35",
				"09:40", "09:45", "09:50", "09:55",
				"10:00", "10:05", "10:10", "10:15",
				"10:20", "10:25", "10:30", "10:35",
				"10:40",
			},
		},
		{
			name:     "Scheduled break",
			schedule: breakSchedule,
			date:     date,
			now:      now,
			expected: []string{
				"09:00", "09:05", "09:10",
				"09:15", "09:20", "09:25",
				"09:30", "09:35", "09:40",
				"10:15", "10:20", "10:25",
				"10:30", "10:35", "10:40",
			},
		},
		{
			name:     "Existing appointment",
			schedule: breakSchedule,
			date:     date,
			now:      now,
			blocked:  reservations,
			expected: []string{
				"09:35", "09:40",
				"10:15", "10:20", "10:25",
				"10:30", "10:35", "10:40",
			},
		},
		{
			name:     "Weekly holiday",
			schedule: schedule,
			date:     date.AddDate(0, 0, 1),
			now:      now,
			expected: []string{},
		},
		{
			name:     "Minimum booking notice",
			schedule: schedule,
			date:     date,
			now:      date.Add(599 * time.Minute),
			expected: []string{
				"10:15", "10:20", "10:25",
				"10:30", "10:35", "10:40",
			},
		},
	}

	for _, tt := range tests {

		t.Run(tt.name, func(t *testing.T) {

			slots := GenerateAppointmentSlots(
				tt.schedule,
				tt.date,
				20,
				tt.now,
				tt.blocked,
			)

			actual := make([]string, 0)

			for _, slot := range slots {
				actual = append(
					actual,
					slot.StartsAt.Format("15:04"),
				)
			}

			if !reflect.DeepEqual(actual, tt.expected) {
				t.Errorf(
					"Expected %v, got %v",
					tt.expected,
					actual,
				)
			}
		})
	}
}
