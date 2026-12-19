package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/harshavardhanDml/final-touch/backend/models"
)

type UpdateSalonStatusRequest struct {
	Status models.SalonStatus `json:"status" binding:"required"`
}

// Retrieve salon availability
func GetSalonStatus(c *gin.Context) {
	status, err := queueStore.GetSalonStatus(
		c.Request.Context(),
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"status":  status,
	})
}

// Update salon availability
func UpdateSalonStatus(c *gin.Context) {
	var request UpdateSalonStatusRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Salon status is required",
		})
		return
	}

	if !models.IsValidSalonStatus(request.Status) {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "invalid salon status",
		})
		return
	}

	err := queueStore.SetSalonStatus(
		c.Request.Context(),
		request.Status,
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Salon status updated successfully",
		"status":  request.Status,
	})
}
