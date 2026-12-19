package models

import "time"

type QueueItem struct {
	Token           int       `json:"token"`
	ServiceID       int       `json:"serviceId"`
	Service         string    `json:"service"`
	Duration        int       `json:"duration"`
	Price           int       `json:"price"`
	Status          string    `json:"status"`
	JoinedAt        time.Time `json:"joinedAt"`
	CancellationKey string    `json:"-"`
}

const (
	StatusWaiting   = "Waiting"
	StatusServing   = "Serving"
	StatusCompleted = "Completed"
)
