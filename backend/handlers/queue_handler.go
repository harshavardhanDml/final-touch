package handlers

import (
	"errors"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/harshavardhanDml/final-touch/backend/models"
	"github.com/harshavardhanDml/final-touch/backend/store"
	"github.com/jackc/pgx/v5/pgxpool"
)

var queueStore *store.QueueStore

func InitQueueStore(pool *pgxpool.Pool) {
	queueStore = store.NewQueueStore(pool)
}

type JoinQueueRequest struct {
	ServiceID int `json:"serviceId" binding:"required,gt=0"`
}

type CancelQueueRequest struct {
	CancellationKey string `json:"cancellationKey" binding:"required,len=64"`
}

// Handle queue errors
func writeQueueError(c *gin.Context, err error) {
	var conflict *store.QueueConflictError

	if errors.As(err, &conflict) {
		c.JSON(http.StatusConflict, gin.H{
			"success": false,
			"message": conflict.Error(),
		})
		return
	}

	log.Printf("Queue operation failed: %v", err)

	c.JSON(http.StatusInternalServerError, gin.H{
		"success": false,
		"message": "Unable to process queue request",
	})
}

// Validate token
func parseQueueToken(c *gin.Context) (int, bool) {
	token, err := strconv.Atoi(c.Param("token"))

	if err != nil || token <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Invalid token number",
		})
		return 0, false
	}

	return token, true
}

// Retrieve current queue
func GetQueue(c *gin.Context) {
	items, nextToken, err := queueStore.GetQueue(c.Request.Context())

	if err != nil {
		writeQueueError(c, err)
		return
	}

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
		"nextToken":     nextToken,
	})
}

// Join queue
func JoinQueue(c *gin.Context) {
	var request JoinQueueRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "A valid service ID is required",
		})
		return
	}

	service, exists, err := serviceStore.GetServiceByID(
		c.Request.Context(),
		request.ServiceID,
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	if !exists {
		c.JSON(http.StatusNotFound, gin.H{
			"success": false,
			"message": "Service not found",
		})
		return
	}

	item, err := queueStore.JoinQueue(
		c.Request.Context(),
		service,
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"success":         true,
		"message":         "Successfully joined the queue",
		"item":            item,
		"cancellationKey": item.CancellationKey,
	})
}

// Start service
func StartService(c *gin.Context) {
	token, valid := parseQueueToken(c)
	if !valid {
		return
	}

	item, err := queueStore.StartService(
		c.Request.Context(),
		token,
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Service started successfully",
		"item":    item,
	})
}

// Complete service
func CompleteService(c *gin.Context) {
	token, valid := parseQueueToken(c)
	if !valid {
		return
	}

	item, err := queueStore.CompleteService(
		c.Request.Context(),
		token,
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Service completed successfully",
		"item":    item,
	})
}

// Cancel queue registration
func CancelQueue(c *gin.Context) {
	token, valid := parseQueueToken(c)
	if !valid {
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

	err := queueStore.CancelQueue(
		c.Request.Context(),
		token,
		request.CancellationKey,
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Queue registration cancelled successfully",
	})
}

type FinishAndStartNextRequest struct {
	NextToken int `json:"nextToken" binding:"required,gt=0"`
}

func FinishAndStartNext(c *gin.Context) {
	currentToken, valid := parseQueueToken(c)

	if !valid {
		return
	}

	var request FinishAndStartNextRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "A valid next token is required",
		})
		return
	}

	if currentToken == request.NextToken {
		c.JSON(http.StatusBadRequest, gin.H{
			"success": false,
			"message": "Current and next tokens must be different",
		})
		return
	}

	completed, started, err := queueStore.FinishAndStartNext(
		c.Request.Context(),
		currentToken,
		request.NextToken,
	)

	if err != nil {
		writeQueueError(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success":   true,
		"message":   "Service completed and next service started",
		"completed": completed,
		"started":   started,
	})
}
