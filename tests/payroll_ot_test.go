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

// setupStaffWithProfile tạo staff có hồ sơ lương (rate 50k, khung 9-18) + trả token.
func setupStaffWithProfile(t *testing.T) (uint, string) {
	t.Helper()
	staffID, staffToken := createUser(t, "ot@test.com", "secret123", models.RoleStaff)
	team := models.Team{Name: "Team OT"}
	require.NoError(t, testDB.Create(&team).Error)
	require.NoError(t, testDB.Create(&models.StaffProfile{
		UserID: staffID, TeamID: &team.ID, HourlyRate: 50000, OTMultiplier: 1.5,
		WorkStartHour: 9, WorkEndHour: 18,
	}).Error)
	return staffID, staffToken
}

func createSheet(t *testing.T, token string, body gin.H) models.Timesheet {
	t.Helper()
	rec := doJSON("POST", "/api/timesheets", body, token)
	require.Equal(t, http.StatusCreated, rec.Code, "body=%s", rec.Body.String())
	var ts models.Timesheet
	e := parseEnvelope(t, rec)
	require.NoError(t, json.Unmarshal(e.Data, &ts))
	return ts
}

// OT phải tự tính từ giờ thực khi KHÔNG gửi hours_ot (đây là bug cũ: form ép hours_ot=0).
func TestOTAutoComputedFromClockTimes(t *testing.T) {
	resetDB(t)
	_, token := setupStaffWithProfile(t)

	// Ca 06:00 → 00:00 (qua nửa đêm = 18h). Khung HC 9-18, nghỉ trưa 12-13.
	// HC = 8h (9-18 trừ trưa), OT = 3h (6-9) + 6h (18-24) = 9h.
	ts := createSheet(t, token, gin.H{
		"work_date": "2026-07-01", "clock_in": "06:00", "clock_out": "00:00", "team_id": 1,
	})
	require.Equal(t, float64(8), ts.HoursRegular)
	require.Equal(t, float64(9), ts.HoursOT)
	require.Equal(t, float64(8*50000+9*50000*1.5), ts.TotalSalary)
}

// Ca đêm hoàn toàn ngoài khung HC → toàn bộ là OT.
func TestNightShiftAllOT(t *testing.T) {
	resetDB(t)
	_, token := setupStaffWithProfile(t)

	ts := createSheet(t, token, gin.H{
		"work_date": "2026-07-02", "clock_in": "21:00", "clock_out": "00:00", "team_id": 1,
	})
	require.Equal(t, float64(0), ts.HoursRegular)
	require.Equal(t, float64(3), ts.HoursOT)
}

// Gửi hours_ot → override OT tự động.
func TestOTManualOverride(t *testing.T) {
	resetDB(t)
	_, token := setupStaffWithProfile(t)

	// Ca 08:00-18:00: auto OT = 1h (8-9). Override = 5 → OT = 5.
	ts := createSheet(t, token, gin.H{
		"work_date": "2026-07-03", "clock_in": "08:00", "clock_out": "18:00", "team_id": 1, "hours_ot": 5,
	})
	require.Equal(t, float64(8), ts.HoursRegular)
	require.Equal(t, float64(5), ts.HoursOT)
}

// Sửa ca: bỏ hours_ot → OT phải tính lại từ giờ mới, KHÔNG giữ OT cũ.
func TestUpdateRecomputesOTFromNewTimes(t *testing.T) {
	resetDB(t)
	_, token := setupStaffWithProfile(t)

	// Ca gốc 09:00-21:00: HC 8h, OT auto = 3h (18-21).
	ts := createSheet(t, token, gin.H{
		"work_date": "2026-07-05", "clock_in": "09:00", "clock_out": "21:00", "team_id": 1,
	})
	require.Equal(t, float64(3), ts.HoursOT)

	// Sửa còn 09:00-18:00 (KHÔNG gửi hours_ot) → OT phải về 0, không giữ 3h.
	rec := doJSON("PUT", "/api/timesheets/"+strconv.FormatUint(uint64(ts.ID), 10), gin.H{
		"work_date": "2026-07-05", "clock_in": "09:00", "clock_out": "18:00", "team_id": 1,
	}, token)
	require.Equal(t, http.StatusOK, rec.Code, "body=%s", rec.Body.String())
	var updated models.Timesheet
	e := parseEnvelope(t, rec)
	require.NoError(t, json.Unmarshal(e.Data, &updated))
	require.Equal(t, float64(8), updated.HoursRegular)
	require.Equal(t, float64(0), updated.HoursOT)
}

func TestMyStaffProfileEndpoint(t *testing.T) {
	resetDB(t)
	_, staffToken := setupStaffWithProfile(t)

	rec := doJSON("GET", "/api/staff/profile", nil, staffToken)
	require.Equal(t, http.StatusOK, rec.Code, "body=%s", rec.Body.String())
	var prof struct {
		WorkStartHour int     `json:"work_start_hour"`
		WorkEndHour   int     `json:"work_end_hour"`
		HourlyRate    float64 `json:"hourly_rate"`
		OTMultiplier  float64 `json:"ot_multiplier"`
	}
	e := parseEnvelope(t, rec)
	require.NoError(t, json.Unmarshal(e.Data, &prof))
	require.Equal(t, 9, prof.WorkStartHour)
	require.Equal(t, 18, prof.WorkEndHour)
	require.Equal(t, float64(50000), prof.HourlyRate)
	require.Equal(t, 1.5, prof.OTMultiplier)

	// Role 'user' (không phải nhân viên) → 403 (StaffOnly).
	_, userToken := createUser(t, "plain@test.com", "secret123", models.RoleUser)
	denied := doJSON("GET", "/api/staff/profile", nil, userToken)
	require.Equal(t, http.StatusForbidden, denied.Code, "body=%s", denied.Body.String())
}
