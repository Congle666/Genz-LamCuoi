package handlers

import (
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/dto"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type AdminStatsHandler struct {
	DB *gorm.DB
}

func NewAdminStatsHandler(db *gorm.DB) *AdminStatsHandler {
	return &AdminStatsHandler{DB: db}
}

// GET /api/admin/stats/overview
func (h *AdminStatsHandler) Overview(c *gin.Context) {
	var out dto.AdminOverview

	h.DB.Model(&models.User{}).Count(&out.TotalUsers)
	h.DB.Model(&models.Service{}).Count(&out.TotalServices)
	h.DB.Model(&models.Project{}).Count(&out.TotalProjects)
	h.DB.Model(&models.Review{}).Count(&out.TotalReviews)
	h.DB.Model(&models.Favorite{}).Count(&out.TotalFavorites)

	// Expected revenue: project_services từ project status confirmed/completed
	h.DB.Model(&models.ProjectService{}).
		Joins("JOIN projects ON projects.id = project_services.project_id").
		Where("projects.status IN ?", []string{"confirmed", "completed"}).
		Select("COALESCE(SUM(project_services.total_price), 0)").
		Scan(&out.ExpectedRevenue)

	// Potential revenue: all project_services
	h.DB.Model(&models.ProjectService{}).
		Select("COALESCE(SUM(total_price), 0)").
		Scan(&out.PotentialRevenue)

	// This month new
	firstOfMonth := time.Date(time.Now().Year(), time.Now().Month(), 1, 0, 0, 0, 0, time.Local)
	h.DB.Model(&models.User{}).Where("created_at >= ?", firstOfMonth).Count(&out.NewUsersThisMonth)
	h.DB.Model(&models.Project{}).Where("created_at >= ?", firstOfMonth).Count(&out.NewProjectsMonth)

	utils.OK(c, out)
}

// GET /api/admin/stats/revenue?months=12
func (h *AdminStatsHandler) RevenueSeries(c *gin.Context) {
	months := 12

	out := make([]dto.RevenuePoint, 0, months)
	now := time.Now()
	for i := months - 1; i >= 0; i-- {
		mStart := time.Date(now.Year(), now.Month()-time.Month(i), 1, 0, 0, 0, 0, time.Local)
		mEnd := mStart.AddDate(0, 1, 0)
		key := mStart.Format("2006-01")

		var revenue float64
		var bookings int64

		h.DB.Model(&models.ProjectService{}).
			Joins("JOIN projects ON projects.id = project_services.project_id").
			Where("projects.status IN ? AND projects.created_at >= ? AND projects.created_at < ?",
				[]string{"confirmed", "completed"}, mStart, mEnd).
			Select("COALESCE(SUM(project_services.total_price), 0)").
			Scan(&revenue)

		h.DB.Model(&models.Project{}).
			Where("created_at >= ? AND created_at < ?", mStart, mEnd).
			Count(&bookings)

		out = append(out, dto.RevenuePoint{Month: key, Revenue: revenue, Bookings: bookings})
	}

	utils.OK(c, out)
}

// GET /api/admin/stats/category-breakdown
func (h *AdminStatsHandler) CategoryBreakdown(c *gin.Context) {
	var rows []dto.CategoryBreakdown
	h.DB.Model(&models.Service{}).
		Select("category, COUNT(*) AS count, AVG(price) AS avg_price").
		Group("category").
		Order("count DESC").
		Scan(&rows)
	utils.OK(c, rows)
}

// GET /api/admin/stats/project-status
func (h *AdminStatsHandler) ProjectStatusBreakdown(c *gin.Context) {
	var rows []dto.StatusBreakdown
	h.DB.Model(&models.Project{}).
		Select("status, COUNT(*) AS count").
		Group("status").
		Order("count DESC").
		Scan(&rows)
	utils.OK(c, rows)
}

// GET /api/admin/stats/top-services
func (h *AdminStatsHandler) TopServices(c *gin.Context) {
	type row struct {
		ServiceID    uint
		Name         string
		Category     string
		Price        float64
		TimesBooked  int64
		TotalRevenue float64
	}
	var rs []row
	h.DB.Table("project_services AS ps").
		Select("services.id AS service_id, services.name, services.category, services.price, COUNT(ps.id) AS times_booked, SUM(ps.total_price) AS total_revenue").
		Joins("JOIN services ON services.id = ps.service_id").
		Group("services.id, services.name, services.category, services.price").
		Order("times_booked DESC, total_revenue DESC").
		Limit(10).
		Scan(&rs)

	out := make([]dto.TopService, 0, len(rs))
	for _, r := range rs {
		out = append(out, dto.TopService{
			ServiceID:    r.ServiceID,
			Name:         r.Name,
			Category:     r.Category,
			Price:        r.Price,
			TimesBooked:  r.TimesBooked,
			TotalRevenue: r.TotalRevenue,
		})
	}
	utils.OK(c, out)
}
