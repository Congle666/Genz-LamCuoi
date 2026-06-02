package routes

import (
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/config"
	"github.com/genz/lamcuoi/internal/handlers"
	"github.com/genz/lamcuoi/internal/middleware"
	"github.com/genz/lamcuoi/internal/utils"
)

func Register(r *gin.Engine, db *gorm.DB, cfg *config.Config) {
	authH := handlers.NewAuthHandler(db, cfg)
	userH := handlers.NewUserHandler(db)
	serviceH := handlers.NewServiceHandler(db)
	projectH := handlers.NewProjectHandler(db)
	favoriteH := handlers.NewFavoriteHandler(db)
	reviewH := handlers.NewReviewHandler(db)
	adminStatsH := handlers.NewAdminStatsHandler(db)
	adminUsersH := handlers.NewAdminUsersHandler(db)
	adminProjectsH := handlers.NewAdminProjectsHandler(db)
	adminReviewsH := handlers.NewAdminReviewsHandler(db)
	payrollAdminH := handlers.NewPayrollAdminHandler(db)
	timesheetH := handlers.NewTimesheetHandler(db)
	payoutH := handlers.NewPayoutHandler(db)
	notifH := handlers.NewNotificationHandler(db)
	wsH := handlers.NewWSHandler(cfg)
	uploadH := handlers.NewUploadHandler("uploads", "/api/uploads")

	api := r.Group("/api")

	api.GET("/health", func(c *gin.Context) {
		utils.OK(c, gin.H{"status": "ok", "env": cfg.AppEnv})
	})

	// WebSocket realtime notifications (auth qua ?token=, không qua header JWT).
	api.GET("/ws", wsH.Serve)

	// Ảnh upload (public xem được): /api/uploads/<file>. Serve 1 file, không listing.
	api.GET("/uploads/:name", uploadH.Serve)

	// Auth (public)
	auth := api.Group("/auth")
	{
		auth.POST("/register", authH.Register)
		auth.POST("/login", authH.Login)
		auth.POST("/google", authH.GoogleLogin)
		auth.POST("/logout", middleware.JWT(cfg), authH.Logout)
	}

	// Services - public read
	api.GET("/services", serviceH.List)
	api.GET("/services/:id", serviceH.Get)

	// Reviews - public read
	api.GET("/services/:id/reviews", reviewH.List)

	// Protected (auth required)
	authed := api.Group("/", middleware.JWT(cfg))
	{
		// Users
		authed.GET("/users/profile", userH.GetProfile)
		authed.PUT("/users/profile", userH.UpdateProfile)
		authed.PUT("/users/change-password", userH.ChangePassword)

		// Projects (user scoped)
		authed.GET("/projects", projectH.List)
		authed.POST("/projects", projectH.Create)
		authed.GET("/projects/:id", projectH.Get)
		authed.PUT("/projects/:id", projectH.Update)
		authed.DELETE("/projects/:id", projectH.Delete)
		authed.POST("/projects/:id/services", projectH.AddService)
		authed.DELETE("/projects/:id/services/:service_id", projectH.RemoveService)

		// Favorites
		authed.GET("/favorites", favoriteH.List)
		authed.POST("/favorites/:service_id", favoriteH.Add)
		authed.DELETE("/favorites/:service_id", favoriteH.Remove)

		// Reviews - write requires auth
		authed.POST("/services/:id/reviews", reviewH.Create)

		// Notifications (mọi user đăng nhập — chỉ thấy của chính mình)
		authed.GET("/notifications", notifH.List)
		authed.PUT("/notifications/:id/read", notifH.MarkRead)
		authed.PUT("/notifications/read-all", notifH.MarkAllRead)

		// Admin-only routes
		admin := authed.Group("/", middleware.AdminOnly())
		{
			// Services mutations
			admin.POST("/services", serviceH.Create)
			admin.PUT("/services/:id", serviceH.Update)
			admin.DELETE("/services/:id", serviceH.Delete)

			// Upload ảnh từ máy (dùng cho dịch vụ)
			admin.POST("/admin/uploads", uploadH.Upload)

			// Admin stats
			admin.GET("/admin/stats/overview", adminStatsH.Overview)
			admin.GET("/admin/stats/revenue", adminStatsH.RevenueSeries)
			admin.GET("/admin/stats/category-breakdown", adminStatsH.CategoryBreakdown)
			admin.GET("/admin/stats/project-status", adminStatsH.ProjectStatusBreakdown)
			admin.GET("/admin/stats/top-services", adminStatsH.TopServices)

			// User management
			admin.GET("/admin/users", adminUsersH.List)
			admin.PUT("/admin/users/:id/role", adminUsersH.UpdateRole)
			admin.DELETE("/admin/users/:id", adminUsersH.Delete)

			// Project management
			admin.GET("/admin/projects", adminProjectsH.List)
			admin.PUT("/admin/projects/:id/status", adminProjectsH.UpdateStatus)
			admin.DELETE("/admin/projects/:id", adminProjectsH.Delete)

			// Review moderation
			admin.GET("/admin/reviews", adminReviewsH.List)
			admin.DELETE("/admin/reviews/:id", adminReviewsH.Delete)

			// HR / Payroll — Teams
			admin.GET("/admin/teams", payrollAdminH.ListTeams)
			admin.POST("/admin/teams", payrollAdminH.CreateTeam)
			admin.PUT("/admin/teams/:id", payrollAdminH.UpdateTeam)
			admin.DELETE("/admin/teams/:id", payrollAdminH.DeleteTeam)

			// HR / Payroll — Staff profiles
			admin.GET("/admin/staff-profiles", payrollAdminH.ListStaffProfiles)
			admin.POST("/admin/staff-profiles", payrollAdminH.UpsertStaffProfile)
			admin.DELETE("/admin/staff-profiles/:user_id", payrollAdminH.DeleteStaffProfile)
			admin.POST("/admin/staff-invites", payrollAdminH.CreateStaffInvite)

			// HR / Payroll — Bảng tổng quát + trả lương + xuất Excel
			admin.GET("/admin/payroll/overview", payoutH.Overview)
			admin.GET("/admin/payroll/export", payoutH.Export)
			admin.GET("/admin/payouts", payoutH.List)
			admin.POST("/admin/payouts", payoutH.Create)
			admin.DELETE("/admin/payouts/:id", payoutH.Delete)
		}

		// Payroll endpoints (cho staff/leader/admin)
		staffArea := authed.Group("/", middleware.StaffOnly())
		{
			staffArea.GET("/work-teams", timesheetH.ListWorkTeams)

			// Timesheets
			staffArea.GET("/timesheets", timesheetH.List)
			staffArea.POST("/timesheets", timesheetH.Create)
			staffArea.PUT("/timesheets/:id", timesheetH.Update)
			staffArea.DELETE("/timesheets/:id", timesheetH.Delete)

			// Payroll
			staffArea.GET("/payroll/summary", timesheetH.PayrollSummary)

			// Hồ sơ lương của chính mình (khung giờ HC + rate cho preview)
			staffArea.GET("/staff/profile", timesheetH.GetMyProfile)

			// Thông tin nhận lương (VietQR) — self-service
			staffArea.GET("/staff/bank-account", timesheetH.GetBankAccount)
			staffArea.PUT("/staff/bank-account", timesheetH.UpdateBankAccount)

			// Expense notes
			staffArea.GET("/expense-notes", timesheetH.ListExpenses)
			staffArea.POST("/expense-notes", timesheetH.CreateExpense)
			staffArea.DELETE("/expense-notes/:id", timesheetH.DeleteExpense)
		}

		// Leader/Admin-only — approve/reject
		leaderArea := authed.Group("/", middleware.LeaderOrAdmin())
		{
			leaderArea.GET("/team-members", timesheetH.ListTeamMembers)
			leaderArea.PUT("/timesheets/:id/approve", timesheetH.Approve)
			leaderArea.PUT("/timesheets/:id/reject", timesheetH.Reject)
			leaderArea.POST("/approvals/bulk-approve", timesheetH.BulkApprove)
		}
	}
}
