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

// setupApprovedStaff tạo 1 staff có profile + 1 timesheet đã được admin verify (approved)
// trong tháng 5/2026. Trả về (staffID, staffToken, adminToken).
func setupApprovedStaff(t *testing.T) (uint, string, string) {
	t.Helper()
	_, adminToken := createUser(t, "admin@test.com", "secret123", models.RoleAdmin)
	staffID, staffToken := createUser(t, "staff@test.com", "secret123", models.RoleStaff)

	team := models.Team{Name: "Team Decor"}
	require.NoError(t, testDB.Create(&team).Error)
	require.NoError(t, testDB.Create(&models.StaffProfile{
		UserID:        staffID,
		TeamID:        &team.ID,
		HourlyRate:    50000,
		OTMultiplier:  1.5,
		WorkStartHour: 9,
		WorkEndHour:   18,
	}).Error)

	// Staff chấm công 09:00-18:00 (8h sau khi trừ nghỉ trưa).
	createRec := doJSON("POST", "/api/timesheets", gin.H{
		"work_date": "2026-05-04",
		"clock_in":  "09:00",
		"clock_out": "18:00",
		"team_id":   team.ID,
	}, staffToken)
	require.Equal(t, http.StatusCreated, createRec.Code, "body=%s", createRec.Body.String())
	var sheet models.Timesheet
	e := parseEnvelope(t, createRec)
	require.NoError(t, json.Unmarshal(e.Data, &sheet))

	// Admin verify → approved (mới tính vào lương).
	approveRec := doJSON("PUT", "/api/timesheets/"+strconv.FormatUint(uint64(sheet.ID), 10)+"/approve", nil, adminToken)
	require.Equal(t, http.StatusOK, approveRec.Code, "body=%s", approveRec.Body.String())

	return staffID, staffToken, adminToken
}

func TestBankAccountSelfService(t *testing.T) {
	resetDB(t)
	staffID, staffToken, _ := setupApprovedStaff(t)
	_ = staffID

	// PUT bank account của chính mình.
	putRec := doJSON("PUT", "/api/staff/bank-account", gin.H{
		"bank_bin":          "970436",
		"bank_account_no":   "0123456789",
		"bank_account_name": "nguyen van a",
	}, staffToken)
	require.Equal(t, http.StatusOK, putRec.Code, "body=%s", putRec.Body.String())

	// GET trả đúng + tên đã chuẩn hoá in hoa.
	getRec := doJSON("GET", "/api/staff/bank-account", nil, staffToken)
	require.Equal(t, http.StatusOK, getRec.Code, "body=%s", getRec.Body.String())
	var bank struct {
		BankBin         string `json:"bank_bin"`
		BankAccountNo   string `json:"bank_account_no"`
		BankAccountName string `json:"bank_account_name"`
	}
	e := parseEnvelope(t, getRec)
	require.NoError(t, json.Unmarshal(e.Data, &bank))
	require.Equal(t, "970436", bank.BankBin)
	require.Equal(t, "0123456789", bank.BankAccountNo)
	require.Equal(t, "NGUYEN VAN A", bank.BankAccountName)
}

func TestPayrollOverviewAndPayoutLifecycle(t *testing.T) {
	resetDB(t)
	staffID, staffToken, adminToken := setupApprovedStaff(t)

	// Staff lưu bank để payout snapshot có thông tin.
	require.Equal(t, http.StatusOK, doJSON("PUT", "/api/staff/bank-account", gin.H{
		"bank_bin": "970436", "bank_account_no": "0123456789", "bank_account_name": "NGUYEN VAN A",
	}, staffToken).Code)

	overviewURL := "/api/admin/payroll/overview?period_type=month&from=2026-05-01&to=2026-05-31"

	type overviewItem struct {
		UserID      uint    `json:"user_id"`
		NetSalary   float64 `json:"net_salary"`
		GrossSalary float64 `json:"gross_salary"`
		Paid        bool    `json:"paid"`
		PayoutID    uint    `json:"payout_id"`
	}
	type overviewResp struct {
		Items []overviewItem `json:"items"`
	}

	// 1) Overview trước khi trả: net = 8h*50000 = 400000, unpaid.
	rec := doJSON("GET", overviewURL, nil, adminToken)
	require.Equal(t, http.StatusOK, rec.Code, "body=%s", rec.Body.String())
	var ov overviewResp
	e := parseEnvelope(t, rec)
	require.NoError(t, json.Unmarshal(e.Data, &ov))
	require.Len(t, ov.Items, 1)
	require.Equal(t, staffID, ov.Items[0].UserID)
	require.Equal(t, float64(400000), ov.Items[0].GrossSalary)
	require.Equal(t, float64(400000), ov.Items[0].NetSalary)
	require.False(t, ov.Items[0].Paid)

	// 2) Mark paid.
	payRec := doJSON("POST", "/api/admin/payouts", gin.H{
		"user_id":     staffID,
		"period_type": "month",
		"period_from": "2026-05-01",
		"period_to":   "2026-05-31",
		"note":        "chuyen VCB",
	}, adminToken)
	require.Equal(t, http.StatusCreated, payRec.Code, "body=%s", payRec.Body.String())
	var payout models.Payout
	e = parseEnvelope(t, payRec)
	require.NoError(t, json.Unmarshal(e.Data, &payout))
	require.Equal(t, float64(400000), payout.NetSalary)
	require.Equal(t, "970436", payout.BankBin)

	// 3) Overview giờ là paid.
	rec = doJSON("GET", overviewURL, nil, adminToken)
	e = parseEnvelope(t, rec)
	require.NoError(t, json.Unmarshal(e.Data, &ov))
	require.True(t, ov.Items[0].Paid)
	require.Equal(t, payout.ID, ov.Items[0].PayoutID)

	// 4) Trả lại cùng kỳ → 409.
	dupRec := doJSON("POST", "/api/admin/payouts", gin.H{
		"user_id": staffID, "period_type": "month", "period_from": "2026-05-01", "period_to": "2026-05-31",
	}, adminToken)
	require.Equal(t, http.StatusConflict, dupRec.Code, "body=%s", dupRec.Body.String())

	// 5) Hoàn tác → overview unpaid trở lại.
	delRec := doJSON("DELETE", "/api/admin/payouts/"+strconv.FormatUint(uint64(payout.ID), 10), nil, adminToken)
	require.Equal(t, http.StatusOK, delRec.Code, "body=%s", delRec.Body.String())
	rec = doJSON("GET", overviewURL, nil, adminToken)
	e = parseEnvelope(t, rec)
	require.NoError(t, json.Unmarshal(e.Data, &ov))
	require.False(t, ov.Items[0].Paid)
}

func TestPayrollExportExcel(t *testing.T) {
	resetDB(t)
	_, _, adminToken := setupApprovedStaff(t)

	rec := doJSON("GET", "/api/admin/payroll/export?period_type=month&from=2026-05-01&to=2026-05-31", nil, adminToken)
	require.Equal(t, http.StatusOK, rec.Code, "body=%s", rec.Body.String())
	require.Contains(t, rec.Header().Get("Content-Type"), "spreadsheetml.sheet")
	// File .xlsx là zip → bắt đầu bằng "PK".
	require.True(t, strings.HasPrefix(rec.Body.String(), "PK"), "expected xlsx zip signature")
	require.Greater(t, rec.Body.Len(), 100)
}

func TestPayrollAdminEndpointsForbiddenForStaff(t *testing.T) {
	resetDB(t)
	_, staffToken, _ := setupApprovedStaff(t)

	for _, path := range []string{
		"/api/admin/payroll/overview?period_type=month&from=2026-05-01&to=2026-05-31",
		"/api/admin/payroll/export?period_type=month&from=2026-05-01&to=2026-05-31",
		"/api/admin/payouts",
	} {
		rec := doJSON("GET", path, nil, staffToken)
		require.Equal(t, http.StatusForbidden, rec.Code, "path=%s body=%s", path, rec.Body.String())
	}
}
