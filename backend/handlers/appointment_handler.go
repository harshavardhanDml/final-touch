package handlers

import (
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"errors"
	"github.com/gin-gonic/gin"
	"github.com/harshavardhanDml/final-touch/backend/models"

	"github.com/harshavardhanDml/final-touch/backend/store"
)

type CreateAppointmentRequest struct {
	ServiceID int       `json:"serviceId" binding:"required,gt=0"`
	Date      string    `json:"date" binding:"required"`
	StartsAt  time.Time `json:"startsAt" binding:"required"`
	Name      string    `json:"name" binding:"required"`
	Phone     string    `json:"phone" binding:"required"`
}

var appointmentPhonePattern = regexp.MustCompile(
	`^[6-9][0-9]{9}$`,
)

// Retrieve available appointment slots
func GetAppointmentSlots(c *gin.Context) {

	serviceID, err := strconv.Atoi(
		c.Query("serviceId"),
	)

	if err != nil || serviceID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Invalid service ID",
		})
		return
	}

	date := c.Query("date")

	if _, err := models.ParseBookingDate(
		date,
		time.Now(),
	); err != nil {

		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	service, found, err := serviceStore.GetServiceByID(
		c.Request.Context(),
		serviceID,
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	if !found {
		c.JSON(http.StatusNotFound, gin.H{
			"success": false,
			"message": "Service not found",
		})
		return
	}

	slots, err := queueStore.GetAppointmentSlots(
		c.Request.Context(),
		service,
		date,
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"slots":   slots,
	})
}

// Create a new appointment
func CreateAppointment(c *gin.Context) {

	var request CreateAppointmentRequest

	if err := c.ShouldBindJSON(&request); err != nil {

		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Invalid appointment details",
		})
		return
	}

	request.Name = strings.TrimSpace(request.Name)
	request.Phone = strings.TrimSpace(request.Phone)

	if request.Name == "" ||
		utf8.RuneCountInString(request.Name) > 100 {

		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Enter a valid customer name",
		})
		return
	}

	if !appointmentPhonePattern.MatchString(request.Phone) {

		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Enter a valid 10-digit mobile number",
		})
		return
	}

	if _, err := models.ParseBookingDate(
		request.Date,
		time.Now(),
	); err != nil {

		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	service, found, err := serviceStore.GetServiceByID(
		c.Request.Context(),
		request.ServiceID,
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	if !found {
		c.JSON(http.StatusNotFound, gin.H{
			"success": false,
			"message": "Service not found",
		})
		return
	}

	appointment, bookingKey, err := queueStore.CreateAppointment(
		c.Request.Context(),
		service,
		request.Date,
		request.StartsAt,
		request.Name,
		request.Phone,
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"success":     true,
		"message":     "Appointment booked successfully",
		"appointment": appointment,
		"bookingKey":  bookingKey,
	})
}

type AppointmentKeyRequest struct {
	BookingKey string `json:"bookingKey" binding:"required"`
}

var bookingKeyPattern = regexp.MustCompile(
	`^[a-f0-9]{64}$`,
)

func parseAppointmentCredentials(
	c *gin.Context,
) (int64, string, bool) {

	id, err := strconv.ParseInt(
		c.Param("id"), 10, 64,
	)

	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Invalid appointment ID",
		})
		return 0, "", false
	}

	var request AppointmentKeyRequest

	if err := c.ShouldBindJSON(&request); err != nil ||
		!bookingKeyPattern.MatchString(request.BookingKey) {

		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Invalid booking key",
		})
		return 0, "", false
	}

	return id, request.BookingKey, true
}

func writeAppointmentError(
	c *gin.Context,
	err error,
) {

	if errors.Is(err, store.ErrAppointmentNotFound) {
		c.JSON(http.StatusNotFound, gin.H{
			"success": false,
			"message": "Appointment not found or invalid booking key",
		})
		return
	}

	writeQueueError(c, err)
}

// Retrieve current appointment status
func GetAppointmentStatus(c *gin.Context) {

	id, key, valid := parseAppointmentCredentials(c)
	if !valid {
		return
	}

	appointment, err := queueStore.GetOwnedAppointment(
		c.Request.Context(),
		id,
		key,
	)

	if err != nil {
		writeAppointmentError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success":     true,
		"appointment": appointment,
	})
}

// Cancel an appointment
func CancelAppointment(c *gin.Context) {

	id, key, valid := parseAppointmentCredentials(c)
	if !valid {
		return
	}

	appointment, err := queueStore.CancelAppointment(
		c.Request.Context(),
		id,
		key,
	)

	if err != nil {
		writeAppointmentError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success":     true,
		"message":     "Appointment cancelled successfully",
		"appointment": appointment,
	})
}

// Retrieve appointments for the barber dashboard
func GetBarberAppointments(c *gin.Context) {

	date := c.Query("date")

	if _, err := models.ParseBookingDate(
		date,
		time.Now(),
	); err != nil {

		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	appointments, err := queueStore.GetBarberAppointments(
		c.Request.Context(),
		date,
	)

	if err != nil {
		writeAppointmentError(c, err)
		return
	}

	c.Header("Cache-Control", "no-store")

	c.JSON(http.StatusOK, gin.H{
		"success":      true,
		"appointments": appointments,
		"count":        len(appointments),
	})
}

// Customer appointment check-in
func CheckInAppointment(c *gin.Context) {

	id, bookingKey, ok := parseAppointmentCredentials(c)

	if !ok {
		return
	}

	appointment, err := queueStore.CheckInAppointment(
		c.Request.Context(),
		id,
		bookingKey,
	)

	if err != nil {
		writeAppointmentError(c, err)
		return
	}

	c.Header("Cache-Control", "no-store")

	c.JSON(http.StatusOK, gin.H{
		"success":     true,
		"message":     "Checked in successfully",
		"appointment": appointment,
	})
}
