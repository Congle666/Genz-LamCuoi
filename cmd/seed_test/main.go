// Seed 4 test accounts (admin/user/staff/leader) + one payroll team.
// Run: go run ./cmd/seed_test
package main

import (
	"fmt"
	"log"
	"time"

	"github.com/genz/lamcuoi/internal/config"
	"github.com/genz/lamcuoi/internal/models"
	"gorm.io/gorm"
)

const testPassword = "123123"

type seedUser struct {
	Email   string
	Name    string
	Phone   string
	Address string
	Role    string
}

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

	admin := upsertUser(db, seedUser{
		Email:   "admin@test.com",
		Name:    "Test Admin",
		Phone:   "0900000001",
		Address: "HCM",
		Role:    models.RoleAdmin,
	})
	user := upsertUser(db, seedUser{
		Email:   "user@test.com",
		Name:    "Test User",
		Phone:   "0900000002",
		Address: "HCM",
		Role:    models.RoleUser,
	})
	leader := upsertUser(db, seedUser{
		Email:   "leader@test.com",
		Name:    "Test Leader",
		Phone:   "0900000003",
		Address: "HCM",
		Role:    models.RoleLeader,
	})
	staff := upsertUser(db, seedUser{
		Email:   "staff@test.com",
		Name:    "Test Staff",
		Phone:   "0900000004",
		Address: "HCM",
		Role:    models.RoleStaff,
	})

	var team models.Team
	if err := db.Where("name = ?", "Team Test").First(&team).Error; err != nil {
		team = models.Team{
			Name:         "Team Test",
			Description:  "Default team for seeded leader and staff accounts",
			LeaderUserID: &leader.ID,
		}
		if err := db.Create(&team).Error; err != nil {
			log.Fatalf("[create team] %v", err)
		}
		fmt.Printf("Created team: %s (id=%d)\n", team.Name, team.ID)
	} else {
		team.Description = "Default team for seeded leader and staff accounts"
		team.LeaderUserID = &leader.ID
		if err := db.Save(&team).Error; err != nil {
			log.Fatalf("[update team] %v", err)
		}
		fmt.Printf("Updated team: %s (id=%d)\n", team.Name, team.ID)
	}

	upsertProfile(db, leader.ID, &team.ID, 80000)
	upsertProfile(db, staff.ID, &team.ID, 50000)

	fmt.Println()
	fmt.Println("==========================================")
	fmt.Println("DONE - test accounts ready")
	fmt.Println("==========================================")
	printAccount("ADMIN ", admin.Email)
	printAccount("USER  ", user.Email)
	printAccount("STAFF ", staff.Email)
	printAccount("LEADER", leader.Email)
	fmt.Println()
	fmt.Printf("Team: %s (id=%d), leader=%s, staff=%s\n", team.Name, team.ID, leader.Email, staff.Email)
	fmt.Println("Password for all accounts: 123123")
	fmt.Println("==========================================")
}

func upsertUser(db *gorm.DB, input seedUser) models.User {
	var user models.User
	if err := db.Where("email = ?", input.Email).First(&user).Error; err != nil {
		user = models.User{
			Email:    input.Email,
			Password: testPassword,
			Name:     input.Name,
			Phone:    input.Phone,
			Address:  input.Address,
			Role:     input.Role,
		}
		if err := db.Create(&user).Error; err != nil {
			log.Fatalf("[create %s] %v", input.Email, err)
		}
		fmt.Printf("Created user: %s (%s, id=%d)\n", input.Email, input.Role, user.ID)
		return user
	}

	user.Password = testPassword
	user.Name = input.Name
	user.Phone = input.Phone
	user.Address = input.Address
	user.Role = input.Role
	if err := db.Save(&user).Error; err != nil {
		log.Fatalf("[update %s] %v", input.Email, err)
	}
	fmt.Printf("Updated user: %s (%s, id=%d)\n", input.Email, input.Role, user.ID)
	return user
}

func upsertProfile(db *gorm.DB, userID uint, teamID *uint, hourlyRate float64) {
	profile := models.StaffProfile{
		UserID:        userID,
		TeamID:        teamID,
		HourlyRate:    hourlyRate,
		OTMultiplier:  1.5,
		WorkStartHour: 9,
		WorkEndHour:   18,
		JoinedAt:      time.Now(),
	}
	var existing models.StaffProfile
	if err := db.Where("user_id = ?", userID).First(&existing).Error; err != nil {
		if err := db.Create(&profile).Error; err != nil {
			log.Fatalf("[create profile user=%d] %v", userID, err)
		}
		fmt.Printf("Created staff profile: user_id=%d rate=%.0f team_id=%d\n", userID, hourlyRate, *teamID)
		return
	}

	existing.TeamID = teamID
	existing.HourlyRate = hourlyRate
	existing.OTMultiplier = 1.5
	existing.WorkStartHour = 9
	existing.WorkEndHour = 18
	if err := db.Save(&existing).Error; err != nil {
		log.Fatalf("[update profile user=%d] %v", userID, err)
	}
	fmt.Printf("Updated staff profile: user_id=%d rate=%.0f team_id=%d\n", userID, hourlyRate, *teamID)
}

func printAccount(label, email string) {
	fmt.Printf("%s  email: %-16s password: %s\n", label, email, testPassword)
}
