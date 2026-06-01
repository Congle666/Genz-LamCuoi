package dto

type UpdateProfileRequest struct {
	Name    string `json:"name"    binding:"required,min=2,max=100"`
	Phone   string `json:"phone"   binding:"omitempty,max=20"`
	Address string `json:"address" binding:"omitempty,max=255"`
}

type ChangePasswordRequest struct {
	OldPassword string `json:"old_password" binding:"required"`
	NewPassword string `json:"new_password" binding:"required,min=6,max=72,nefield=OldPassword"`
}
