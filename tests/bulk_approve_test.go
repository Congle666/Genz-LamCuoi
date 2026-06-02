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

type bulkResult struct {
	Approved int `json:"approved"`
	Failed   []struct {
		ID    uint   `json:"id"`
		Error string `json:"error"`
	} `json:"failed"`
}

func doBulk(t *testing.T, token string, ids []uint) (*bulkResult, int) {
	t.Helper()
	rec := doJSON("POST", "/api/approvals/bulk-approve", gin.H{"ids": ids}, token)
	if rec.Code != http.StatusOK {
		return nil, rec.Code
	}
	var res bulkResult
	e := parseEnvelope(t, rec)
	require.NoError(t, json.Unmarshal(e.Data, &res))
	return &res, rec.Code
}

func statusOf(t *testing.T, id uint) string {
	t.Helper()
	var ts models.Timesheet
	require.NoError(t, testDB.First(&ts, id).Error)
	return ts.Status
}

// Leader duyệt hàng loạt ca team pending → tất cả thành leader_approved.
func TestBulkApproveLeader(t *testing.T) {
	resetDB(t)
	_, _, _, leaderTok, _, staffTok, teamID := setupNotifScenario(t)
	t1 := createTSForNotif(t, staffTok, "2026-10-01", teamID)
	t2 := createTSForNotif(t, staffTok, "2026-10-02", teamID)
	t3 := createTSForNotif(t, staffTok, "2026-10-03", teamID)

	res, code := doBulk(t, leaderTok, []uint{t1.ID, t2.ID, t3.ID})
	require.Equal(t, http.StatusOK, code)
	require.Equal(t, 3, res.Approved)
	require.Len(t, res.Failed, 0)
	require.Equal(t, models.TimesheetStatusLeaderApproved, statusOf(t, t1.ID))
	require.Equal(t, models.TimesheetStatusLeaderApproved, statusOf(t, t3.ID))
}

// Admin verify hàng loạt (cả pending lẫn leader_approved) → approved.
func TestBulkApproveAdmin(t *testing.T) {
	resetDB(t)
	_, adminTok, _, leaderTok, _, staffTok, teamID := setupNotifScenario(t)
	t1 := createTSForNotif(t, staffTok, "2026-10-01", teamID)
	t2 := createTSForNotif(t, staffTok, "2026-10-02", teamID)
	// leader duyệt t1 → leader_approved; t2 vẫn pending
	require.Equal(t, http.StatusOK, doJSON("PUT", "/api/timesheets/"+strconv.FormatUint(uint64(t1.ID), 10)+"/approve", nil, leaderTok).Code)

	res, code := doBulk(t, adminTok, []uint{t1.ID, t2.ID})
	require.Equal(t, http.StatusOK, code)
	require.Equal(t, 2, res.Approved)
	require.Equal(t, models.TimesheetStatusApproved, statusOf(t, t1.ID))
	require.Equal(t, models.TimesheetStatusApproved, statusOf(t, t2.ID))
}

// Lô gồm ca team khác → ca đó vào failed (authz), ca hợp lệ vẫn duyệt.
func TestBulkApprovePartialFailAuthz(t *testing.T) {
	resetDB(t)
	_, _, _, leaderTok, _, staffTok, teamID := setupNotifScenario(t)
	good := createTSForNotif(t, staffTok, "2026-10-05", teamID)

	// Team + staff khác mà leader không quản.
	otherStaffID, otherStaffTok := createUser(t, "otherstaff@test.com", "secret123", models.RoleStaff)
	otherTeam := models.Team{Name: "Team Khác"}
	require.NoError(t, testDB.Create(&otherTeam).Error)
	require.NoError(t, testDB.Create(&models.StaffProfile{
		UserID: otherStaffID, TeamID: &otherTeam.ID, HourlyRate: 50000, OTMultiplier: 1.5, WorkStartHour: 9, WorkEndHour: 18,
	}).Error)
	bad := createTSForNotif(t, otherStaffTok, "2026-10-05", otherTeam.ID)

	res, code := doBulk(t, leaderTok, []uint{good.ID, bad.ID})
	require.Equal(t, http.StatusOK, code)
	require.Equal(t, 1, res.Approved)
	require.Len(t, res.Failed, 1)
	require.Equal(t, bad.ID, res.Failed[0].ID)
	require.Equal(t, models.TimesheetStatusLeaderApproved, statusOf(t, good.ID))
	require.Equal(t, models.TimesheetStatusPending, statusOf(t, bad.ID)) // không bị đụng
}

// ids rỗng → 422.
func TestBulkApproveEmptyIDs(t *testing.T) {
	resetDB(t)
	_, adminTok, _, _, _, _, _ := setupNotifScenario(t)
	rec := doJSON("POST", "/api/approvals/bulk-approve", gin.H{"ids": []uint{}}, adminTok)
	require.Equal(t, http.StatusUnprocessableEntity, rec.Code, "body=%s", rec.Body.String())
}
