package models

import "time"

type AppointmentStatus string

const (
	AppointmentBooked    AppointmentStatus = "Booked"
	AppointmentCheckedIn AppointmentStatus = "CheckedIn"
	AppointmentServing   AppointmentStatus = "Serving"
	AppointmentCompleted AppointmentStatus = "Completed"
	AppointmentCancelled AppointmentStatus = "Cancelled"
	AppointmentNoShow    AppointmentStatus = "NoShow"
)

type Appointment struct {
	ID            int64             `json:"id"`
	ServiceID     int               `json:"serviceId"`
	Service       string            `json:"service"`
	Price         int               `json:"price"`
	Duration      int               `json:"duration"`
	CustomerName  string            `json:"-"`
	CustomerPhone string            `json:"-"`
	StartsAt      time.Time         `json:"startsAt"`
	EndsAt        time.Time         `json:"endsAt"`
	Status        AppointmentStatus `json:"status"`
	QueueToken    *int64            `json:"queueToken"`
	CreatedAt     time.Time         `json:"createdAt"`
}

type AppointmentSlot struct {
	StartsAt time.Time `json:"startsAt"`
	EndsAt   time.Time `json:"endsAt"`
}
