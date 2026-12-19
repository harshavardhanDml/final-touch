package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/harshavardhanDml/final-touch/backend/models"
	"github.com/harshavardhanDml/final-touch/backend/store"
)

// Shared queue instance
var queueStore = store.NewQueueStore()

type JoinQueueRequest struct {
	ServiceID int `json:"serviceId" binding:"required,gt=0"`
}

// View the current queue
func GetQueue(c *gin.Context) {
	items := queueStore.GetQueue()

	waitingCount := 0
	estimatedWait := 0
	nowServing := 0

	for _, item := range items {
		if item.Status == models.StatusWaiting {
			waitingCount++
			estimatedWait += item.Duration
		}

		if item.Status == models.StatusServing {
			nowServing = item.Token
			estimatedWait += item.Duration
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"success":       true,
		"queue":         items,
		"waitingCount":  waitingCount,
		"estimatedWait": estimatedWait,
		"nowServing":    nowServing,
	})
}

// Join the queue
func JoinQueue(c *gin.Context) {
	var request JoinQueueRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "A valid service ID is required",
		})
		return
	}

	service, exists := store.GetServiceByID(request.ServiceID)

	if !exists {
		c.JSON(http.StatusNotFound, gin.H{
			"success": false,
			"message": "Service not found",
		})
		return
	}

	item, err := queueStore.JoinQueue(service)

	if err != nil {
		c.JSON(http.StatusConflict, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"success":         true,
		"message":         "Successfully joined the queue",
		"item":            item,
		"cancellationKey": item.CancellationKey,
	})
}

// Start serving a customer
func StartService(c *gin.Context) {
	token, err := strconv.Atoi(c.Param("token"))

	if err != nil || token <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Invalid token number",
		})
		return
	}

	item, err := queueStore.StartService(token)

	if err != nil {
		c.JSON(http.StatusConflict, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Service started successfully",
		"item":    item,
	})
}

// Complete a customer's service
func CompleteService(c *gin.Context) {
	token, err := strconv.Atoi(c.Param("token"))

	if err != nil || token <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Invalid token number",
		})
		return
	}

	item, err := queueStore.CompleteService(token)

	if err != nil {
		c.JSON(http.StatusConflict, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Service completed successfully",
		"item":    item,
	})
}

type CancelQueueRequest struct {
	CancellationKey string `json:"cancellationKey" binding:"required,len=64"`
}

func CancelQueue(c *gin.Context) {
	token, err := strconv.Atoi(c.Param("token"))

	if err != nil || token <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Invalid token number",
		})
		return
	}

	var request CancelQueueRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "A valid cancellation key is required",
		})
		return
	}

	err = queueStore.CancelQueue(
		token,
		request.CancellationKey,
	)

	if err != nil {
		c.JSON(http.StatusConflict, gin.H{
			"success": false,
			"message": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Queue registration cancelled successfully",
	})
}
