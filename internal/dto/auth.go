package dto

type RegisterRequest struct {
	Email       string `json:"email"        binding:"required,email,max=191"`
	Password    string `json:"password"     binding:"required,min=6,max=72"`
	Name        string `json:"name"         binding:"required,min=2,max=100"`
	Phone       string `json:"phone"        binding:"omitempty,max=20"`
	Address     string `json:"address"      binding:"omitempty,max=255"`
	InviteToken string `json:"invite_token" binding:"omitempty,max=256"`
}

type LoginRequest struct {
	Email       string `json:"email"        binding:"required,email"`
	Password    string `json:"password"     binding:"required"`
	InviteToken string `json:"invite_token" binding:"omitempty,max=256"`
}

type AuthResponse struct {
	Token string      `json:"token"`
	User  interface{} `json:"user"`
}
