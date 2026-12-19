package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/harshavardhanDml/final-touch/backend/models"
)

type UpdateSalonStatusRequest struct {
	Status models.SalonStatus `json:"status" binding:"required"`
}

// Get current salon status
func GetSalonStatus(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"status":  queueStore.GetSalonStatus(),
	})
}

// Update salon status
func UpdateSalonStatus(c *gin.Context) {
	var request UpdateSalonStatusRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Salon status is required",
		})
		return
	}

	if err := queueStore.SetSalonStatus(request.Status); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Salon status updated successfully",
		"status":  request.Status,
	})
}
