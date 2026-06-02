package models

import "gorm.io/gorm"

func AutoMigrate(db *gorm.DB) error {
	return db.AutoMigrate(
		&User{},
		&Service{},
		&Project{},
		&ProjectService{},
		&Review{},
		&Favorite{},
		// HR / Payroll
		&Team{},
		&StaffProfile{},
		&StaffInvite{},
		&StaffInviteRedemption{},
		&Timesheet{},
		&ExpenseNote{},
		&Payout{},
		&Notification{},
	)
}
