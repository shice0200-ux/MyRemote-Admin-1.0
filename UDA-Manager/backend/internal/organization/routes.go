package organization

import (
	"github.com/gin-gonic/gin"
	"github.com/shice0200-ux/UDA-Manager/backend/pkg/config"
)

func SetupRoutes(r *gin.Engine, cfg *config.Config) {
	api := r.Group("/api/v1")
	org := api.Group("/organizations")
	org.GET("", func(c *gin.Context) {
		c.JSON(200, gin.H{"organizations": []interface{}{}})
	})
	org.POST("", func(c *gin.Context) {
		c.JSON(201, gin.H{"id": "org-1", "name": "示例组织"})
	})
}