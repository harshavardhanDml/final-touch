package main

import (
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/harshavardhanDml/final-touch/backend/database"
	"github.com/harshavardhanDml/final-touch/backend/handlers"
)

func main() {
	// Connect to PostgreSQL
	pool, err := database.Connect()
	if err != nil {
		log.Fatal(err)
	}

	defer pool.Close()

	log.Println("PostgreSQL connected successfully")
	handlers.InitServiceStore(pool)
	handlers.InitQueueStore(pool)
	router := gin.Default()

	if err := router.SetTrustedProxies(nil); err != nil {
		log.Fatal(err)
	}

	router.GET("/", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"message": "Welcome to Final Touch API",
		})
	})

	router.GET("/api/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":  "success",
			"service": "Final Touch Backend",
			"message": "Server is running",
		})
	})

	// Services API
	router.GET("/api/services", handlers.GetServices)
	router.GET("/api/salon/status", handlers.GetSalonStatus)
	router.PATCH("/api/salon/status", handlers.UpdateSalonStatus)
	// Salon scheduling API
	router.GET("/api/salon/schedule", handlers.GetSalonSchedule)
	router.PUT("/api/salon/schedule", handlers.UpdateSalonSchedule)
	router.PATCH("/api/salon/schedule/resume", handlers.ResumeSalonSchedule)
	// Queue API
	router.GET("/api/queue", handlers.GetQueue)
	router.POST("/api/queue/join", handlers.JoinQueue)
	router.PATCH("/api/queue/:token/start", handlers.StartService)
	router.PATCH("/api/queue/:token/complete", handlers.CompleteService)

	router.PATCH("/api/queue/:token/cancel", handlers.CancelQueue)
	router.PATCH("/api/queue/:token/finish-and-start-next", handlers.FinishAndStartNext)
	if err := router.Run("127.0.0.1:8080"); err != nil {
		log.Fatal(err)
	}
}
