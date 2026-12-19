
package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/harshavardhanDml/final-touch/backend/store"
)

func GetServices(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"success":  true,
		"services": store.GetAllServices(),
	})
}
