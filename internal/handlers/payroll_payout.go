package handlers

import (
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/xuri/excelize/v2"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/dto"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type PayoutHandler struct {
	DB *gorm.DB
}

func NewPayoutHandler(db *gorm.DB) *PayoutHandler {
	return &PayoutHandler{DB: db}
}

// parsePeriodBounds parse from/to dạng "2006-01-02".
// fromDate/toDate là date 00:00 (dùng làm khóa kỳ + lưu Payout);
// computeTo là cuối ngày toDate (dùng để tính lương bao trùm cả ngày cuối).
func parsePeriodBounds(fromRaw, toRaw string) (fromDate, toDate, computeTo time.Time, err error) {
	fromDate, err = time.ParseInLocation("2006-01-02", fromRaw, time.Local)
	if err != nil {
		return
	}
	toDate, err = time.ParseInLocation("2006-01-02", toRaw, time.Local)
	if err != nil {
		return
	}
	if toDate.Before(fromDate) {
		err = errors.New("period_to phải >= period_from")
		return
	}
	computeTo = toDate.Add(24*time.Hour - time.Second)
	return
}

// buildOverview tính bảng tổng quát toàn bộ staff/leader trong kỳ [fromDate, computeTo],
// kèm trạng thái trả lương theo (period_type, fromDate, toDate).
func (h *PayoutHandler) buildOverview(periodType string, fromDate, toDate, computeTo time.Time) ([]dto.PayrollOverviewItem, error) {
	var profiles []models.StaffProfile
	if err := h.DB.Preload("User").Preload("Team").Order("team_id ASC, user_id ASC").Find(&profiles).Error; err != nil {
		return nil, err
	}

	// Map payout đã trả trong kỳ này (key = user_id).
	var payouts []models.Payout
	h.DB.Where("period_type = ? AND period_from = ? AND period_to = ?", periodType, fromDate, toDate).Find(&payouts)
	paidByUser := make(map[uint]models.Payout, len(payouts))
	for _, p := range payouts {
		paidByUser[p.UserID] = p
	}

	items := make([]dto.PayrollOverviewItem, 0, len(profiles))
	for _, prof := range profiles {
		s := computePayrollSummary(h.DB, prof.UserID, fromDate, computeTo)
		teamName := ""
		if prof.Team != nil {
			teamName = prof.Team.Name
		}
		item := dto.PayrollOverviewItem{
			UserID:            prof.UserID,
			UserName:          prof.User.Name,
			UserEmail:         prof.User.Email,
			Role:              prof.User.Role,
			TeamName:          teamName,
			HourlyRate:        prof.HourlyRate,
			OTMultiplier:      prof.OTMultiplier,
			TotalRegularHours: s.TotalRegularHours,
			TotalOTHours:      s.TotalOTHours,
			GrossSalary:       s.GrossSalary,
			TotalIncome:       s.TotalIncome,
			TotalExpense:      s.TotalExpense,
			NetSalary:         s.NetSalary,
			ApprovedCount:     s.ApprovedCount,
			PendingCount:      s.PendingCount,
			BankBin:           prof.BankBin,
			BankAccountNo:     prof.BankAccountNo,
			BankAccountName:   prof.BankAccountName,
		}
		if p, ok := paidByUser[prof.UserID]; ok {
			item.Paid = true
			item.PayoutID = p.ID
			item.PaidAt = p.PaidAt.Format(time.RFC3339)
		}
		items = append(items, item)
	}
	return items, nil
}

// GET /api/admin/payroll/overview?period_type=week|month&from=&to=
func (h *PayoutHandler) Overview(c *gin.Context) {
	periodType := c.DefaultQuery("period_type", models.PayoutPeriodMonth)
	if periodType != models.PayoutPeriodWeek && periodType != models.PayoutPeriodMonth {
		utils.ValidationError(c, "period_type phải là week hoặc month")
		return
	}
	fromDate, toDate, computeTo, err := parsePeriodBounds(c.Query("from"), c.Query("to"))
	if err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	items, err := h.buildOverview(periodType, fromDate, toDate, computeTo)
	if err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	utils.OK(c, gin.H{
		"period_type": periodType,
		"period_from": fromDate.Format("2006-01-02"),
		"period_to":   toDate.Format("2006-01-02"),
		"items":       items,
	})
}

// POST /api/admin/payouts — chốt + đánh dấu đã trả lương 1 user cho 1 kỳ.
func (h *PayoutHandler) Create(c *gin.Context) {
	var req dto.PayoutCreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	fromDate, toDate, computeTo, err := parsePeriodBounds(req.PeriodFrom, req.PeriodTo)
	if err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	var profile models.StaffProfile
	if err := h.DB.Preload("User").Where("user_id = ?", req.UserID).First(&profile).Error; err != nil {
		utils.NotFound(c, "staff profile not found")
		return
	}

	// Chống double-pay cùng kỳ.
	var existing models.Payout
	err = h.DB.Where("user_id = ? AND period_type = ? AND period_from = ? AND period_to = ?",
		req.UserID, req.PeriodType, fromDate, toDate).First(&existing).Error
	if err == nil {
		utils.Conflict(c, "kỳ lương này đã được đánh dấu đã trả")
		return
	}

	s := computePayrollSummary(h.DB, req.UserID, fromDate, computeTo)
	adminID := utils.CurrentUserID(c)
	payout := models.Payout{
		UserID:          req.UserID,
		PeriodType:      req.PeriodType,
		PeriodFrom:      fromDate,
		PeriodTo:        toDate,
		GrossSalary:     s.GrossSalary,
		TotalIncome:     s.TotalIncome,
		TotalExpense:    s.TotalExpense,
		NetSalary:       s.NetSalary,
		BankBin:         profile.BankBin,
		BankAccountNo:   profile.BankAccountNo,
		BankAccountName: profile.BankAccountName,
		Note:            req.Note,
		PaidByUserID:    &adminID,
		PaidAt:          time.Now(),
	}
	if err := h.DB.Create(&payout).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}

	// Thông báo cho nhân viên: đã được trả lương.
	createNotifications(h.DB, []uint{req.UserID}, adminID, models.NotifPayoutPaid,
		"Đã thanh toán lương",
		fmt.Sprintf("Lương kỳ %s - %s: %.0f₫ đã được chuyển.", fromDate.Format("02/01/2006"), toDate.Format("02/01/2006"), payout.NetSalary),
		"/staff/payroll", &payout.ID)

	utils.Created(c, payout)
}

// GET /api/admin/payouts?user_id=&period_type= — lịch sử trả lương.
func (h *PayoutHandler) List(c *gin.Context) {
	q := h.DB.Model(&models.Payout{}).Preload("User").Preload("PaidBy")
	if v := c.Query("user_id"); v != "" {
		q = q.Where("user_id = ?", v)
	}
	if v := c.Query("period_type"); v != "" {
		q = q.Where("period_type = ?", v)
	}
	var items []models.Payout
	if err := q.Order("paid_at DESC").Find(&items).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	utils.OK(c, items)
}

// DELETE /api/admin/payouts/:id — hoàn tác trả lương.
func (h *PayoutHandler) Delete(c *gin.Context) {
	res := h.DB.Delete(&models.Payout{}, c.Param("id"))
	if res.RowsAffected == 0 {
		utils.NotFound(c, "payout not found")
		return
	}
	utils.OK(c, gin.H{"message": "đã hoàn tác trả lương"})
}

// GET /api/admin/payroll/export?period_type=&from=&to= — xuất Excel bảng lương kỳ.
func (h *PayoutHandler) Export(c *gin.Context) {
	periodType := c.DefaultQuery("period_type", models.PayoutPeriodMonth)
	if periodType != models.PayoutPeriodWeek && periodType != models.PayoutPeriodMonth {
		utils.ValidationError(c, "period_type phải là week hoặc month")
		return
	}
	fromDate, toDate, computeTo, err := parsePeriodBounds(c.Query("from"), c.Query("to"))
	if err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	items, err := h.buildOverview(periodType, fromDate, toDate, computeTo)
	if err != nil {
		utils.InternalError(c, err.Error())
		return
	}

	f := excelize.NewFile()
	defer f.Close()
	sheet := "Bang luong"
	f.SetSheetName("Sheet1", sheet)

	periodLabel := "Thang"
	if periodType == models.PayoutPeriodWeek {
		periodLabel = "Tuan"
	}
	f.SetCellValue(sheet, "A1", fmt.Sprintf("BANG LUONG (%s): %s - %s",
		periodLabel, fromDate.Format("02/01/2006"), toDate.Format("02/01/2006")))
	_ = f.MergeCell(sheet, "A1", "K1")

	headers := []string{"Nhan vien", "Email", "Team", "Gio HC", "Gio OT",
		"Luong gio", "Gross", "Thu", "Chi", "Thuc nhan", "Trang thai"}
	for i, hd := range headers {
		col, _ := excelize.ColumnNumberToName(i + 1)
		f.SetCellValue(sheet, fmt.Sprintf("%s2", col), hd)
	}

	var totalGross, totalNet float64
	row := 3
	for _, it := range items {
		status := "Chua tra"
		if it.Paid {
			status = "Da tra"
		}
		vals := []interface{}{
			it.UserName, it.UserEmail, it.TeamName,
			it.TotalRegularHours, it.TotalOTHours, it.HourlyRate,
			it.GrossSalary, it.TotalIncome, it.TotalExpense, it.NetSalary, status,
		}
		for i, v := range vals {
			col, _ := excelize.ColumnNumberToName(i + 1)
			f.SetCellValue(sheet, fmt.Sprintf("%s%d", col, row), v)
		}
		totalGross += it.GrossSalary
		totalNet += it.NetSalary
		row++
	}

	// Dòng tổng.
	f.SetCellValue(sheet, fmt.Sprintf("A%d", row), "TONG CONG")
	f.SetCellValue(sheet, fmt.Sprintf("G%d", row), totalGross)
	f.SetCellValue(sheet, fmt.Sprintf("J%d", row), totalNet)

	f.SetColWidth(sheet, "A", "A", 24)
	f.SetColWidth(sheet, "B", "B", 26)
	f.SetColWidth(sheet, "C", "C", 16)
	f.SetColWidth(sheet, "D", "K", 12)

	// Build vào buffer trước khi ghi response: nếu lỗi thì vẫn trả 500 JSON sạch
	// (không flush header/partial bytes ra client → tránh file .xlsx hỏng).
	buf, err := f.WriteToBuffer()
	if err != nil {
		utils.InternalError(c, err.Error())
		return
	}

	filename := fmt.Sprintf("bang-luong-%s-%s_%s.xlsx", periodType,
		fromDate.Format("20060102"), toDate.Format("20060102"))
	c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=%q; filename*=UTF-8''%s",
		filename, url.PathEscape(filename)))
	c.Data(http.StatusOK, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buf.Bytes())
}
