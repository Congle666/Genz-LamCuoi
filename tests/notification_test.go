package tests

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/require"

	"github.com/genz/lamcuoi/internal/models"
)

func notifCount(t *testing.T, userID uint, typ string) int64 {
	t.Helper()
	var n int64
	q := testDB.Model(&models.Notification{}).Where("user_id = ?", userID)
	if typ != "" {
		q = q.Where("type = ?", typ)
	}
	require.NoError(t, q.Count(&n).Error)
	return n
}

// Dựng admin + leader + staff + team(leader) + hồ sơ staff trong team.
func setupNotifScenario(t *testing.T) (adminID uint, adminTok string, leaderID uint, leaderTok string, staffID uint, staffTok string, teamID uint) {
	adminID, adminTok = createUser(t, "nadmin@test.com", "secret123", models.RoleAdmin)
	leaderID, leaderTok = createUser(t, "nleader@test.com", "secret123", models.RoleLeader)
	staffID, staffTok = createUser(t, "nstaff@test.com", "secret123", models.RoleStaff)

	team := models.Team{Name: "Team Notif", LeaderUserID: &leaderID}
	require.NoError(t, testDB.Create(&team).Error)
	teamID = team.ID
	require.NoError(t, testDB.Create(&models.StaffProfile{
		UserID: staffID, TeamID: &teamID, HourlyRate: 50000, OTMultiplier: 1.5, WorkStartHour: 9, WorkEndHour: 18,
	}).Error)
	require.NoError(t, testDB.Create(&models.StaffProfile{
		UserID: leaderID, TeamID: &teamID, HourlyRate: 80000, OTMultiplier: 1.5, WorkStartHour: 9, WorkEndHour: 18,
	}).Error)
	return
}

func createTSForNotif(t *testing.T, token, date string, teamID uint) models.Timesheet {
	t.Helper()
	rec := doJSON("POST", "/api/timesheets", gin.H{
		"work_date": date, "clock_in": "09:00", "clock_out": "18:00", "team_id": teamID,
	}, token)
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())
	var ts models.Timesheet
	e := parseEnvelope(t, rec)
	require.NoError(t, json.Unmarshal(e.Data, &ts))
	return ts
}

// Staff chấm công → leader + admin có TB; staff (actor) KHÔNG có.
func TestNotifyOnStaffSubmit(t *testing.T) {
	resetDB(t)
	adminID, _, leaderID, _, staffID, staffTok, teamID := setupNotifScenario(t)

	createTSForNotif(t, staffTok, "2026-08-01", teamID)

	require.Equal(t, int64(1), notifCount(t, leaderID, models.NotifTimesheetSubmitted), "leader phải nhận TB")
	require.Equal(t, int64(1), notifCount(t, adminID, models.NotifTimesheetSubmitted), "admin phải nhận TB")
	require.Equal(t, int64(0), notifCount(t, staffID, ""), "actor (staff) KHÔNG tự nhận TB")
}

// Leader duyệt → admin có TB needs_verify.
func TestNotifyOnLeaderApprove(t *testing.T) {
	resetDB(t)
	adminID, _, leaderID, leaderTok, staffID, staffTok, teamID := setupNotifScenario(t)
	ts := createTSForNotif(t, staffTok, "2026-08-02", teamID)
	// reset đếm: leader duyệt
	rec := doJSON("PUT", "/api/timesheets/"+strconv.FormatUint(uint64(ts.ID), 10)+"/approve", nil, leaderTok)
	require.Equal(t, http.StatusOK, rec.Code, "body=%s", rec.Body.String())

	require.GreaterOrEqual(t, notifCount(t, adminID, models.NotifTimesheetNeedsVerify), int64(1))
	require.Equal(t, int64(0), notifCount(t, staffID, models.NotifTimesheetApproved), "chưa admin verify nên staff chưa có TB duyệt")
	_ = leaderID
}

// Admin duyệt → owner(staff) có TB approved.
func TestNotifyOnAdminApprove(t *testing.T) {
	resetDB(t)
	_, adminTok, _, _, staffID, staffTok, teamID := setupNotifScenario(t)
	ts := createTSForNotif(t, staffTok, "2026-08-03", teamID)
	rec := doJSON("PUT", "/api/timesheets/"+strconv.FormatUint(uint64(ts.ID), 10)+"/approve", nil, adminTok)
	require.Equal(t, http.StatusOK, rec.Code, "body=%s", rec.Body.String())
	require.Equal(t, int64(1), notifCount(t, staffID, models.NotifTimesheetApproved))
}

// Từ chối → owner có TB rejected kèm lý do trong message.
func TestNotifyOnReject(t *testing.T) {
	resetDB(t)
	_, adminTok, _, _, staffID, staffTok, teamID := setupNotifScenario(t)
	ts := createTSForNotif(t, staffTok, "2026-08-04", teamID)
	rec := doJSON("PUT", "/api/timesheets/"+strconv.FormatUint(uint64(ts.ID), 10)+"/reject", gin.H{"reason": "Sai giờ vào"}, adminTok)
	require.Equal(t, http.StatusOK, rec.Code, "body=%s", rec.Body.String())

	var n models.Notification
	require.NoError(t, testDB.Where("user_id = ? AND type = ?", staffID, models.NotifTimesheetRejected).First(&n).Error)
	require.Contains(t, n.Message, "Sai giờ vào")
}

// Trả lương → owner có TB payout_paid.
func TestNotifyOnPayout(t *testing.T) {
	resetDB(t)
	_, adminTok, _, _, staffID, staffTok, teamID := setupNotifScenario(t)
	ts := createTSForNotif(t, staffTok, "2026-08-05", teamID)
	require.Equal(t, http.StatusOK, doJSON("PUT", "/api/timesheets/"+strconv.FormatUint(uint64(ts.ID), 10)+"/approve", nil, adminTok).Code)

	rec := doJSON("POST", "/api/admin/payouts", gin.H{
		"user_id": staffID, "period_type": "month", "period_from": "2026-08-01", "period_to": "2026-08-31",
	}, adminTok)
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())
	require.Equal(t, int64(1), notifCount(t, staffID, models.NotifPayoutPaid))
}

// API: list scope theo user + mark read + read-all + không đọc TB người khác.
func TestNotificationAPIScopeAndRead(t *testing.T) {
	resetDB(t)
	adminID, _, _, leaderTok, _, staffTok, teamID := setupNotifScenario(t)
	createTSForNotif(t, staffTok, "2026-08-06", teamID) // → leader + admin có TB

	// Leader xem TB của mình.
	listRec := doJSON("GET", "/api/notifications", nil, leaderTok)
	require.Equal(t, http.StatusOK, listRec.Code)
	var list struct {
		Items []models.Notification `json:"items"`
		Unread int64                `json:"unread_count"`
	}
	e := parseEnvelope(t, listRec)
	require.NoError(t, json.Unmarshal(e.Data, &list))
	require.GreaterOrEqual(t, len(list.Items), 1)
	require.GreaterOrEqual(t, list.Unread, int64(1))
	leaderNotifID := list.Items[0].ID

	// Mark read 1 cái → unread giảm.
	require.Equal(t, http.StatusOK, doJSON("PUT", "/api/notifications/"+strconv.FormatUint(uint64(leaderNotifID), 10)+"/read", nil, leaderTok).Code)

	// Staff KHÔNG đọc được TB của leader (scope) → 404.
	denied := doJSON("PUT", "/api/notifications/"+strconv.FormatUint(uint64(leaderNotifID), 10)+"/read", nil, staffTok)
	require.Equal(t, http.StatusNotFound, denied.Code)

	// read-all → unread = 0.
	require.Equal(t, http.StatusOK, doJSON("PUT", "/api/notifications/read-all", nil, leaderTok).Code)
	after := doJSON("GET", "/api/notifications", nil, leaderTok)
	e = parseEnvelope(t, after)
	require.NoError(t, json.Unmarshal(e.Data, &list))
	require.Equal(t, int64(0), list.Unread)

	// Admin có TB submitted, link tới trang duyệt.
	var adminNotif models.Notification
	require.NoError(t, testDB.Where("user_id = ? AND type = ?", adminID, models.NotifTimesheetSubmitted).First(&adminNotif).Error)
	require.True(t, strings.HasPrefix(adminNotif.Link, "/admin/"))
}
