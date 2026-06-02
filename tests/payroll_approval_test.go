package tests

import (
	"encoding/json"
	"net/http"
	"strconv"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/require"

	"github.com/genz/lamcuoi/internal/models"
)

func TestLeaderInviteAndAdminVerifiedTimesheetFlow(t *testing.T) {
	resetDB(t)

	adminID, adminToken := createUser(t, "admin@test.com", "secret123", models.RoleAdmin)
	staffID, staffToken := createUser(t, "staff@test.com", "secret123", models.RoleStaff)
	leaderID, _ := createUser(t, "nhat@test.com", "secret123", models.RoleUser)

	team := models.Team{Name: "Team Nhat"}
	require.NoError(t, testDB.Create(&team).Error)
	require.NoError(t, testDB.Create(&models.StaffProfile{
		UserID:        staffID,
		TeamID:        &team.ID,
		HourlyRate:    50000,
		OTMultiplier:  1.5,
		WorkStartHour: 9,
		WorkEndHour:   18,
	}).Error)

	inviteRec := doJSON("POST", "/api/admin/staff-invites", gin.H{
		"role":            "leader",
		"team_id":         team.ID,
		"hourly_rate":     80000,
		"ot_multiplier":   1.5,
		"work_start_hour": 9,
		"work_end_hour":   18,
		"expires_in_days": 14,
	}, adminToken)
	require.Equal(t, http.StatusCreated, inviteRec.Code, "body=%s", inviteRec.Body.String())

	var inviteData struct {
		Token string `json:"token"`
	}
	e := parseEnvelope(t, inviteRec)
	require.NoError(t, json.Unmarshal(e.Data, &inviteData))
	require.NotEmpty(t, inviteData.Token)

	loginRec := doJSON("POST", "/api/auth/login", gin.H{
		"email":        "nhat@test.com",
		"password":     "secret123",
		"invite_token": inviteData.Token,
	}, "")
	require.Equal(t, http.StatusOK, loginRec.Code, "body=%s", loginRec.Body.String())

	var loginData struct {
		Token string `json:"token"`
		User  struct {
			ID   uint   `json:"id"`
			Role string `json:"role"`
		} `json:"user"`
	}
	e = parseEnvelope(t, loginRec)
	require.NoError(t, json.Unmarshal(e.Data, &loginData))
	require.Equal(t, leaderID, loginData.User.ID)
	require.Equal(t, models.RoleLeader, loginData.User.Role)

	var reloadedTeam models.Team
	require.NoError(t, testDB.First(&reloadedTeam, team.ID).Error)
	require.NotNil(t, reloadedTeam.LeaderUserID)
	require.Equal(t, leaderID, *reloadedTeam.LeaderUserID)

	createRec := doJSON("POST", "/api/timesheets", gin.H{
		"work_date": "2026-05-29",
		"clock_in":  "09:00",
		"clock_out": "18:00",
		"team_id":   team.ID,
		"hours_ot":  2,
		"note":      "setup wedding hall",
	}, staffToken)
	require.Equal(t, http.StatusCreated, createRec.Code, "body=%s", createRec.Body.String())

	var sheet models.Timesheet
	e = parseEnvelope(t, createRec)
	require.NoError(t, json.Unmarshal(e.Data, &sheet))
	require.Equal(t, models.TimesheetStatusPending, sheet.Status)
	require.Equal(t, team.ID, *sheet.TeamID)
	require.Equal(t, float64(2), sheet.HoursOT)

	leaderApproveRec := doJSON("PUT", "/api/timesheets/"+strconv.FormatUint(uint64(sheet.ID), 10)+"/approve", nil, loginData.Token)
	require.Equal(t, http.StatusOK, leaderApproveRec.Code, "body=%s", leaderApproveRec.Body.String())
	e = parseEnvelope(t, leaderApproveRec)
	require.NoError(t, json.Unmarshal(e.Data, &sheet))
	require.Equal(t, models.TimesheetStatusLeaderApproved, sheet.Status)
	require.Equal(t, float64(2), sheet.HoursOT)

	summaryQuery := "/api/payroll/summary?user_id=" + strconv.FormatUint(uint64(staffID), 10) + "&from=2026-05-01&to=2026-05-31"
	summaryRec := doJSON("GET", summaryQuery, nil, adminToken)
	require.Equal(t, http.StatusOK, summaryRec.Code, "body=%s", summaryRec.Body.String())
	var summary struct {
		ApprovedCount int     `json:"approved_count"`
		PendingCount  int     `json:"pending_count"`
		GrossSalary   float64 `json:"gross_salary"`
	}
	e = parseEnvelope(t, summaryRec)
	require.NoError(t, json.Unmarshal(e.Data, &summary))
	require.Equal(t, 0, summary.ApprovedCount)
	require.Equal(t, 1, summary.PendingCount)
	require.Equal(t, float64(0), summary.GrossSalary)

	adminVerifyRec := doJSON("PUT", "/api/timesheets/"+strconv.FormatUint(uint64(sheet.ID), 10)+"/approve", nil, adminToken)
	require.Equal(t, http.StatusOK, adminVerifyRec.Code, "body=%s", adminVerifyRec.Body.String())
	e = parseEnvelope(t, adminVerifyRec)
	require.NoError(t, json.Unmarshal(e.Data, &sheet))
	require.Equal(t, models.TimesheetStatusApproved, sheet.Status)
	require.Equal(t, adminID, *sheet.ApprovedByUserID)
	require.Equal(t, float64(2), sheet.HoursOT)

	summaryRec = doJSON("GET", summaryQuery, nil, adminToken)
	require.Equal(t, http.StatusOK, summaryRec.Code, "body=%s", summaryRec.Body.String())
	e = parseEnvelope(t, summaryRec)
	require.NoError(t, json.Unmarshal(e.Data, &summary))
	require.Equal(t, 1, summary.ApprovedCount)
	require.Equal(t, 0, summary.PendingCount)
	require.Greater(t, summary.GrossSalary, float64(0))
}
