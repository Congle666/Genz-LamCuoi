package main

import (
	"log"

	"github.com/gin-gonic/gin"

	"github.com/genz/lamcuoi/internal/config"
	"github.com/genz/lamcuoi/internal/middleware"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/routes"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("[config] %v", err)
	}

	db, err := config.NewDB(cfg)
	if err != nil {
		log.Fatalf("[db] %v", err)
	}

	if err := models.AutoMigrate(db); err != nil {
		log.Fatalf("[migrate] %v", err)
	}
	log.Println("[migrate] schema up-to-date")

	if cfg.AppEnv != "development" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.Default()
	r.Use(middleware.CORS(cfg))

	routes.Register(r, db, cfg)

	log.Printf("[server] listening on :%s", cfg.AppPort)
	if err := r.Run(":" + cfg.AppPort); err != nil {
		log.Fatalf("[server] %v", err)
	}
}
