package application

import (
	"github.com/gin-gonic/gin"
	"github.com/shice0200-ux/UDA-Manager/backend/pkg/config"
)

func SetupRoutes(r *gin.Engine, cfg *config.Config) {
	api := r.Group("/api/v1")
	apps := api.Group("/apps")
	apps.GET("", func(c *gin.Context) {
		c.JSON(200, gin.H{"apps": []interface{}{}})
	})
	apps.POST("", func(c *gin.Context) {
		c.JSON(201, gin.H{"id": "app-1", "app_id": "app_example", "name": "示例应用"})
	})
	apps.GET("/:id/permissions", func(c *gin.Context) {
		c.JSON(200, gin.H{"permissions": []interface{}{}})
	})
	apps.POST("/:id/permissions", func(c *gin.Context) {
		c.JSON(200, gin.H{"ok": true})
	})
}