package models

import (
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

const (
	RoleUser   = "user"
	RoleAdmin  = "admin"
	RoleStaff  = "staff"  // nhân viên — fill timesheet, view own payroll
	RoleLeader = "leader" // trưởng nhóm — approve timesheets của team members
)

type User struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Email     string    `gorm:"size:191;uniqueIndex;not null" json:"email"`
	Password  string    `gorm:"size:255;not null" json:"-"`
	Name      string    `gorm:"size:100;not null" json:"name"`
	Phone     string    `gorm:"size:20" json:"phone"`
	Address   string    `gorm:"size:255" json:"address"`
	Role      string    `gorm:"size:20;default:'user';not null" json:"role"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// BeforeCreate hash password tự động trước khi insert.
// Bỏ qua nếu password đã được hash (prefix $2a$ hoặc $2b$).
func (u *User) BeforeCreate(tx *gorm.DB) error {
	if err := u.hashPasswordIfNeeded(); err != nil {
		return err
	}
	if u.Role == "" {
		u.Role = RoleUser
	}
	return nil
}

// BeforeUpdate cũng hash nếu password thay đổi sang giá trị plain text.
func (u *User) BeforeUpdate(tx *gorm.DB) error {
	return u.hashPasswordIfNeeded()
}

func (u *User) hashPasswordIfNeeded() error {
	if u.Password == "" {
		return nil
	}
	if strings.HasPrefix(u.Password, "$2a$") || strings.HasPrefix(u.Password, "$2b$") {
		return nil
	}
	h, err := bcrypt.GenerateFromPassword([]byte(u.Password), 12)
	if err != nil {
		return err
	}
	u.Password = string(h)
	return nil
}

func (u *User) CheckPassword(plain string) bool {
	return bcrypt.CompareHashAndPassword([]byte(u.Password), []byte(plain)) == nil
}
