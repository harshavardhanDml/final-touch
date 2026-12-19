package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/harshavardhanDml/final-touch/backend/store"
	"github.com/jackc/pgx/v5/pgxpool"
)

var serviceStore *store.ServiceStore

func InitServiceStore(pool *pgxpool.Pool) {
	serviceStore = store.NewServiceStore(pool)
}

func GetServices(c *gin.Context) {
	services, err := serviceStore.GetAllServices(
		c.Request.Context(),
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"success": false,
			"message": "Unable to retrieve services",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success":  true,
		"services": services,
	})
}
