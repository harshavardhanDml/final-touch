package models

type SalonStatus string

const (
	StatusOpen    SalonStatus = "Open"
	StatusOnBreak SalonStatus = "On Break"
	StatusClosed  SalonStatus = "Closed"
)

type Salon struct {
	Status SalonStatus `json:"status"`
}

func IsValidSalonStatus(status SalonStatus) bool {
	switch status {
	case StatusOpen, StatusOnBreak, StatusClosed:
		return true
	default:
		return false
	}
}
