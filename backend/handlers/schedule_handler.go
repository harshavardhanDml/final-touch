package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/harshavardhanDml/final-touch/backend/models"
)

type UpdateScheduleRequest struct {
	ScheduleEnabled  *bool   `json:"scheduleEnabled" binding:"required"`
	OpeningMinute    *int    `json:"openingMinute" binding:"required"`
	ClosingMinute    *int    `json:"closingMinute" binding:"required"`
	BreakStartMinute *int    `json:"breakStartMinute"`
	BreakEndMinute   *int    `json:"breakEndMinute"`
	WorkingDays      []int16 `json:"workingDays" binding:"required"`
}

// Retrieve saved salon schedule
func GetSalonSchedule(c *gin.Context) {

	schedule, err := queueStore.GetSalonSchedule(
		c.Request.Context(),
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success":  true,
		"schedule": schedule,
	})
}

// Save custom salon schedule
func UpdateSalonSchedule(c *gin.Context) {

	var request UpdateScheduleRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Invalid schedule settings",
		})
		return
	}

	schedule := models.SalonSchedule{
		ScheduleEnabled:  *request.ScheduleEnabled,
		OpeningMinute:    *request.OpeningMinute,
		ClosingMinute:    *request.ClosingMinute,
		BreakStartMinute: request.BreakStartMinute,
		BreakEndMinute:   request.BreakEndMinute,
		WorkingDays:      request.WorkingDays,
	}

	if err := schedule.Validate(); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	if err := queueStore.SaveSalonSchedule(
		c.Request.Context(),
		schedule,
	); err != nil {

		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Salon schedule saved successfully",
	})
}

// Resume automatic availability
func ResumeSalonSchedule(c *gin.Context) {

	err := queueStore.ResumeSchedule(
		c.Request.Context(),
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Automatic schedule resumed",
	})
}
