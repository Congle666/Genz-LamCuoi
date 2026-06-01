package dto

type AdminOverview struct {
	TotalUsers         int64   `json:"total_users"`
	TotalServices      int64   `json:"total_services"`
	TotalProjects      int64   `json:"total_projects"`
	TotalReviews       int64   `json:"total_reviews"`
	TotalFavorites     int64   `json:"total_favorites"`
	ExpectedRevenue    float64 `json:"expected_revenue"`    // sum project_services where project confirmed/completed
	PotentialRevenue   float64 `json:"potential_revenue"`   // sum all project_services regardless status
	NewUsersThisMonth  int64   `json:"new_users_this_month"`
	NewProjectsMonth   int64   `json:"new_projects_this_month"`
}

type RevenuePoint struct {
	Month   string  `json:"month"`   // "2025-03"
	Revenue float64 `json:"revenue"` // confirmed/completed
	Bookings int64  `json:"bookings"`
}

type CategoryBreakdown struct {
	Category string  `json:"category"`
	Count    int64   `json:"count"`
	AvgPrice float64 `json:"avg_price"`
}

type StatusBreakdown struct {
	Status string `json:"status"`
	Count  int64  `json:"count"`
}

type TopService struct {
	ServiceID    uint    `json:"service_id"`
	Name         string  `json:"name"`
	Category     string  `json:"category"`
	Price        float64 `json:"price"`
	TimesBooked  int64   `json:"times_booked"`
	TotalRevenue float64 `json:"total_revenue"`
}

type AdminUserRow struct {
	ID            uint    `json:"id"`
	Email         string  `json:"email"`
	Name          string  `json:"name"`
	Phone         string  `json:"phone"`
	Role          string  `json:"role"`
	ProjectsCount int64   `json:"projects_count"`
	TotalBudget   float64 `json:"total_budget"`
	CreatedAt     string  `json:"created_at"`
}

type UpdateUserRoleRequest struct {
	Role string `json:"role" binding:"required,oneof=user admin staff leader"`
}
