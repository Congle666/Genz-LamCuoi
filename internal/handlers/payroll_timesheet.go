package handlers

import (
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/genz/lamcuoi/internal/dto"
	"github.com/genz/lamcuoi/internal/models"
	"github.com/genz/lamcuoi/internal/utils"
)

type TimesheetHandler struct {
	DB *gorm.DB
}

func NewTimesheetHandler(db *gorm.DB) *TimesheetHandler {
	return &TimesheetHandler{DB: db}
}

// Parse "HH:MM" hoặc full ISO datetime, combined with workDate.
func parseClockTime(workDate time.Time, raw string) (time.Time, error) {
	raw = strings.TrimSpace(raw)
	if raw == "24:00" || raw == "24:00:00" {
		return time.Date(workDate.Year(), workDate.Month(), workDate.Day()+1,
			0, 0, 0, 0, time.Local), nil
	}
	// Try HH:MM
	if t, err := time.ParseInLocation("15:04", raw, time.Local); err == nil {
		return time.Date(workDate.Year(), workDate.Month(), workDate.Day(),
			t.Hour(), t.Minute(), 0, 0, time.Local), nil
	}
	// Try ISO 8601
	if t, err := time.Parse(time.RFC3339, raw); err == nil {
		return t, nil
	}
	return time.Time{}, errors.New("invalid time format, expect HH:MM or RFC3339")
}

func parseWorkDate(raw string) (time.Time, error) {
	return time.ParseInLocation("2006-01-02", strings.TrimSpace(raw), time.Local)
}

func isClockOnly(raw string) bool {
	raw = strings.TrimSpace(raw)
	return !strings.Contains(raw, "T") && !strings.Contains(raw, " ")
}

func normalizeClockOut(clockIn, clockOut time.Time, rawClockOut string) time.Time {
	if !clockOut.After(clockIn) && isClockOnly(rawClockOut) {
		return clockOut.AddDate(0, 0, 1)
	}
	return clockOut
}

// computeFields fills hours, snapshots, salary from profile.
func computeFields(ts *models.Timesheet, profile *models.StaffProfile) {
	reg, ot := utils.SplitHours(ts.ClockIn, ts.ClockOut, profile.WorkStartHour, profile.WorkEndHour)
	ts.HoursRegular = reg
	ts.HoursOT = ot
	ts.HourlyRateSnapshot = profile.HourlyRate
	ts.OTMultiplierSnapshot = profile.OTMultiplier
	ts.TotalSalary = utils.CalcSalary(reg, ot, profile.HourlyRate, profile.OTMultiplier)
}

func computeFieldsWithManualOT(ts *models.Timesheet, profile *models.StaffProfile, manualOT *float64) {
	computeFields(ts, profile)
	if manualOT == nil {
		return
	}
	ts.HoursOT = *manualOT
	ts.TotalSalary = utils.CalcSalary(ts.HoursRegular, ts.HoursOT, profile.HourlyRate, profile.OTMultiplier)
}

func (h *TimesheetHandler) resolveTimesheetTeam(reqTeamID *uint, profile *models.StaffProfile) (*uint, error) {
	teamID := reqTeamID
	if teamID == nil {
		teamID = profile.TeamID
	}
	if teamID == nil {
		return nil, nil
	}
	var team models.Team
	if err := h.DB.First(&team, *teamID).Error; err != nil {
		return nil, err
	}
	return teamID, nil
}

func (h *TimesheetHandler) ensureLeaderOfTeam(leaderUserID uint, teamID *uint) error {
	if teamID == nil {
		return errors.New("timesheet không thuộc team")
	}
	var team models.Team
	if err := h.DB.First(&team, *teamID).Error; err != nil {
		return err
	}
	if team.LeaderUserID == nil || *team.LeaderUserID != leaderUserID {
		return errors.New("không phải leader của team này")
	}
	return nil
}

func (h *TimesheetHandler) ensureNoOverlap(userID uint, workDate time.Time, clockIn, clockOut time.Time, excludeID uint) error {
	var existing []models.Timesheet
	q := h.DB.Where("user_id = ? AND work_date = ? AND status <> ?", userID, workDate, models.TimesheetStatusRejected)
	if excludeID > 0 {
		q = q.Where("id <> ?", excludeID)
	}
	if err := q.Find(&existing).Error; err != nil {
		return err
	}

	for _, ts := range existing {
		if clockIn.Before(ts.ClockOut) && ts.ClockIn.Before(clockOut) {
			return fmt.Errorf("ca làm bị trùng với timesheet #%d (%s-%s)", ts.ID, ts.ClockIn.Format("15:04"), ts.ClockOut.Format("15:04"))
		}
	}
	return nil
}

// POST /api/staff/timesheets — staff tự tạo (status=pending)
// Also used by leader để chấm công cho member (status vẫn pending → cần approve)
func (h *TimesheetHandler) Create(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	targetUserID := uid

	// Nếu là leader → có thể truyền ?for_user_id=X để chấm công thay
	role := utils.CurrentRole(c)
	if role == models.RoleLeader || role == models.RoleAdmin {
		if v := c.Query("for_user_id"); v != "" {
			var tu uint
			if _, err := utils.ParseUint(v, &tu); err == nil {
				targetUserID = tu
			}
		}
	}

	var req dto.TimesheetCreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	workDate, err := parseWorkDate(req.WorkDate)
	if err != nil {
		utils.ValidationError(c, "invalid work_date: "+err.Error())
		return
	}
	clockIn, err := parseClockTime(workDate, req.ClockIn)
	if err != nil {
		utils.ValidationError(c, "invalid clock_in: "+err.Error())
		return
	}
	clockOut, err := parseClockTime(workDate, req.ClockOut)
	if err != nil {
		utils.ValidationError(c, "invalid clock_out: "+err.Error())
		return
	}
	clockOut = normalizeClockOut(clockIn, clockOut, req.ClockOut)
	if !clockOut.After(clockIn) {
		utils.ValidationError(c, "clock_out phải sau clock_in")
		return
	}
	if clockOut.Sub(clockIn) > 24*time.Hour {
		utils.ValidationError(c, "một ca làm không được dài quá 24 giờ")
		return
	}

	var profile models.StaffProfile
	if err := h.DB.Where("user_id = ?", targetUserID).First(&profile).Error; err != nil {
		utils.NotFound(c, "staff profile chưa được setup cho user này — liên hệ admin")
		return
	}

	// Leader chỉ chấm công cho member trong team mình
	teamID, err := h.resolveTimesheetTeam(req.TeamID, &profile)
	if err != nil {
		utils.NotFound(c, "team not found")
		return
	}

	if role == models.RoleLeader && targetUserID != uid {
		if err := h.ensureLeaderOfTeam(uid, teamID); err != nil {
			utils.Forbidden(c, err.Error())
			return
		}
	}

	if err := h.ensureNoOverlap(targetUserID, workDate, clockIn, clockOut, 0); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	ts := models.Timesheet{
		UserID:   targetUserID,
		TeamID:   teamID,
		WorkDate: workDate,
		ClockIn:  clockIn,
		ClockOut: clockOut,
		Note:     req.Note,
		Status:   models.TimesheetStatusPending,
	}
	computeFieldsWithManualOT(&ts, &profile, req.HoursOT)

	if role == models.RoleLeader && targetUserID != uid {
		now := time.Now()
		ts.Status = models.TimesheetStatusLeaderApproved
		ts.ApprovedByUserID = &uid
		ts.ApprovedAt = &now
	}

	if err := h.DB.Create(&ts).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}

	// Thông báo: không bỏ lỡ ca mới.
	refID := ts.ID
	ownerName := userName(h.DB, targetUserID)
	dateStr := ts.WorkDate.Format("02/01/2006")
	timeStr := ts.ClockIn.Format("15:04") + "-" + ts.ClockOut.Format("15:04")
	if ts.Status == models.TimesheetStatusPending {
		// Staff tự chấm → báo leader của team + admin.
		msg := fmt.Sprintf("%s chấm công %s (%s)", ownerName, dateStr, timeStr)
		if lid := teamLeaderID(h.DB, teamID); lid != nil {
			createNotifications(h.DB, []uint{*lid}, uid, models.NotifTimesheetSubmitted, "Có chấm công mới chờ duyệt", msg, "/staff/timesheet?tab=team", &refID)
		}
		createNotifications(h.DB, adminUserIDs(h.DB), uid, models.NotifTimesheetSubmitted, "Có chấm công mới chờ duyệt", msg, "/admin/attendance", &refID)
	} else if ts.Status == models.TimesheetStatusLeaderApproved {
		// Leader chấm hộ member → báo admin verify + báo chính member.
		createNotifications(h.DB, adminUserIDs(h.DB), uid, models.NotifTimesheetNeedsVerify,
			"Có timesheet cần verify", fmt.Sprintf("%s (leader chấm hộ) %s (%s)", ownerName, dateStr, timeStr), "/admin/attendance", &refID)
		createNotifications(h.DB, []uint{targetUserID}, uid, models.NotifTimesheetSubmitted,
			"Leader đã chấm công hộ bạn", fmt.Sprintf("Ca %s (%s) đã được tạo", dateStr, timeStr), "/staff/timesheet", &refID)
	}

	utils.Created(c, ts)
}

// GET /api/staff/timesheets?from=&to=
// Staff thấy own; Leader thấy team; Admin thấy all (qua query ?team_id=)
func (h *TimesheetHandler) List(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	role := utils.CurrentRole(c)

	q := h.DB.Model(&models.Timesheet{}).Preload("User").Preload("Team").Preload("ApprovedBy")

	// Scope
	switch role {
	case models.RoleAdmin:
		if v := c.Query("team_id"); v != "" {
			q = q.Where("team_id = ?", v)
		}
		if v := c.Query("user_id"); v != "" {
			q = q.Where("user_id = ?", v)
		}
	case models.RoleLeader:
		// Leader thấy timesheets của tất cả members trong team mình lead
		var teams []models.Team
		h.DB.Where("leader_user_id = ?", uid).Find(&teams)
		teamIDs := make([]uint, 0, len(teams))
		for _, t := range teams {
			teamIDs = append(teamIDs, t.ID)
		}
		if len(teamIDs) == 0 {
			// leader chưa có team → chỉ thấy own
			q = q.Where("user_id = ?", uid)
		} else {
			// thấy timesheets của member trong team + own timesheet
			q = q.Where("team_id IN ? OR user_id = ?", teamIDs, uid)
		}
		if v := c.Query("user_id"); v != "" {
			q = q.Where("user_id = ?", v)
		}
	default:
		// staff hoặc user thường — own only
		q = q.Where("user_id = ?", uid)
	}

	if from := c.Query("from"); from != "" {
		q = q.Where("work_date >= ?", from)
	}
	if to := c.Query("to"); to != "" {
		q = q.Where("work_date <= ?", to)
	}
	if status := c.Query("status"); status != "" {
		q = q.Where("status = ?", status)
	}

	var items []models.Timesheet
	if err := q.Order("work_date DESC, created_at DESC").Find(&items).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	utils.OK(c, items)
}

// GET /api/work-teams
func (h *TimesheetHandler) ListWorkTeams(c *gin.Context) {
	var teams []models.Team
	if err := h.DB.Preload("Leader").Order("name ASC").Find(&teams).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	utils.OK(c, teams)
}

// GET /api/team-members
// Leader/admin can pick any staff profile, then assign the exact team per timesheet.
func (h *TimesheetHandler) ListTeamMembers(c *gin.Context) {
	role := utils.CurrentRole(c)

	q := h.DB.Model(&models.StaffProfile{}).
		Joins("JOIN users ON users.id = staff_profiles.user_id").
		Where("users.role IN ?", []string{models.RoleStaff, models.RoleLeader}).
		Preload("User").
		Preload("Team")
	if role != models.RoleAdmin && role != models.RoleLeader {
		utils.Forbidden(c, "leader hoặc admin only")
		return
	}

	var profiles []models.StaffProfile
	if err := q.Order("team_id ASC, user_id ASC").Find(&profiles).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	utils.OK(c, profiles)
}

// PUT /api/staff/timesheets/:id — staff edit own pending
func (h *TimesheetHandler) Update(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	role := utils.CurrentRole(c)

	var ts models.Timesheet
	if err := h.DB.First(&ts, c.Param("id")).Error; err != nil {
		utils.NotFound(c, "timesheet not found")
		return
	}

	// Permission: own pending, or leader of team, or admin
	canEdit := false
	if ts.UserID == uid && ts.Status == models.TimesheetStatusPending {
		canEdit = true
	}
	if role == models.RoleAdmin {
		canEdit = true
	}
	if role == models.RoleLeader && ts.TeamID != nil {
		var team models.Team
		if err := h.DB.First(&team, *ts.TeamID).Error; err == nil && team.LeaderUserID != nil && *team.LeaderUserID == uid {
			canEdit = true
		}
	}
	if !canEdit {
		utils.Forbidden(c, "không có quyền sửa timesheet này")
		return
	}

	var req dto.TimesheetCreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	workDate, err := parseWorkDate(req.WorkDate)
	if err != nil {
		utils.ValidationError(c, "invalid work_date")
		return
	}
	clockIn, err := parseClockTime(workDate, req.ClockIn)
	if err != nil {
		utils.ValidationError(c, "invalid clock_in")
		return
	}
	clockOut, err := parseClockTime(workDate, req.ClockOut)
	if err != nil {
		utils.ValidationError(c, "invalid clock_out")
		return
	}
	clockOut = normalizeClockOut(clockIn, clockOut, req.ClockOut)
	if !clockOut.After(clockIn) {
		utils.ValidationError(c, "clock_out phải sau clock_in")
		return
	}
	if clockOut.Sub(clockIn) > 24*time.Hour {
		utils.ValidationError(c, "một ca làm không được dài quá 24 giờ")
		return
	}

	var profile models.StaffProfile
	if err := h.DB.Where("user_id = ?", ts.UserID).First(&profile).Error; err != nil {
		utils.NotFound(c, "staff profile not found")
		return
	}

	desiredTeamID := req.TeamID
	if desiredTeamID == nil {
		desiredTeamID = ts.TeamID
	}
	teamID, err := h.resolveTimesheetTeam(desiredTeamID, &profile)
	if err != nil {
		utils.NotFound(c, "team not found")
		return
	}
	if role == models.RoleLeader {
		if err := h.ensureLeaderOfTeam(uid, teamID); err != nil {
			utils.Forbidden(c, err.Error())
			return
		}
	}

	if err := h.ensureNoOverlap(ts.UserID, workDate, clockIn, clockOut, ts.ID); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	ts.WorkDate = workDate
	ts.ClockIn = clockIn
	ts.ClockOut = clockOut
	ts.TeamID = teamID
	ts.Note = req.Note

	// OT tính lại từ giờ mới khi không gửi hours_ot; có hours_ot → override tay.
	// (Khớp Create: omit → auto theo giờ thực, không giữ OT cũ.)
	computeFieldsWithManualOT(&ts, &profile, req.HoursOT)

	if err := h.DB.Save(&ts).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	utils.OK(c, ts)
}

// DELETE /api/staff/timesheets/:id
func (h *TimesheetHandler) Delete(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	role := utils.CurrentRole(c)

	var ts models.Timesheet
	if err := h.DB.First(&ts, c.Param("id")).Error; err != nil {
		utils.NotFound(c, "timesheet not found")
		return
	}

	canDelete := false
	if ts.UserID == uid && ts.Status == models.TimesheetStatusPending {
		canDelete = true
	}
	if role == models.RoleAdmin {
		canDelete = true
	}
	if !canDelete {
		utils.Forbidden(c, "không có quyền xoá timesheet này (chỉ xoá được khi status pending)")
		return
	}

	if err := h.DB.Delete(&ts).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	utils.OK(c, gin.H{"message": "deleted"})
}

// PUT /api/leader/timesheets/:id/approve
// apError mang status HTTP + message để vừa map cho single approve, vừa ghi lý do cho bulk.
type apError struct {
	status int
	msg    string
}

// approveOne duyệt 1 timesheet (authz + chuyển trạng thái + recompute + notification).
// Dùng chung cho Approve (single) và BulkApprove. Leader: pending→leader_approved;
// admin: pending|leader_approved→approved.
func (h *TimesheetHandler) approveOne(uid uint, role string, tsID uint) (*models.Timesheet, *apError) {
	var ts models.Timesheet
	if err := h.DB.First(&ts, tsID).Error; err != nil {
		return nil, &apError{404, "timesheet not found"}
	}

	if role != models.RoleAdmin {
		if ts.TeamID == nil {
			return nil, &apError{403, "timesheet không thuộc team"}
		}
		var team models.Team
		if err := h.DB.First(&team, *ts.TeamID).Error; err != nil || team.LeaderUserID == nil || *team.LeaderUserID != uid {
			return nil, &apError{403, "không phải leader của team này"}
		}
		if ts.Status != models.TimesheetStatusPending {
			return nil, &apError{422, "leader chỉ duyệt timesheet đang chờ duyệt"}
		}
	} else if ts.Status != models.TimesheetStatusPending && ts.Status != models.TimesheetStatusLeaderApproved {
		return nil, &apError{422, "admin chỉ verify timesheet đang chờ duyệt"}
	}

	now := time.Now()
	if role == models.RoleAdmin {
		ts.Status = models.TimesheetStatusApproved
	} else {
		ts.Status = models.TimesheetStatusLeaderApproved
	}
	ts.ApprovedByUserID = &uid
	ts.ApprovedAt = &now
	ts.RejectionReason = ""

	// Recompute (in case rate changed). Thiếu hồ sơ → KHÔNG ghi đè lương về 0.
	var profile models.StaffProfile
	if err := h.DB.Where("user_id = ?", ts.UserID).First(&profile).Error; err != nil {
		return nil, &apError{422, "staff profile không tồn tại — không thể tính lương"}
	}
	manualOT := ts.HoursOT
	computeFieldsWithManualOT(&ts, &profile, &manualOT)

	if err := h.DB.Save(&ts).Error; err != nil {
		return nil, &apError{500, err.Error()}
	}

	// Thông báo theo bước duyệt.
	refID := ts.ID
	dateStr := ts.WorkDate.Format("02/01/2006")
	if ts.Status == models.TimesheetStatusApproved {
		createNotifications(h.DB, []uint{ts.UserID}, uid, models.NotifTimesheetApproved,
			"Timesheet đã được duyệt", fmt.Sprintf("Ca ngày %s của bạn đã được duyệt.", dateStr), "/staff/timesheet", &refID)
	} else if ts.Status == models.TimesheetStatusLeaderApproved {
		createNotifications(h.DB, adminUserIDs(h.DB), uid, models.NotifTimesheetNeedsVerify,
			"Có timesheet cần verify", fmt.Sprintf("Ca ngày %s của %s đã được leader duyệt.", dateStr, userName(h.DB, ts.UserID)), "/admin/attendance", &refID)
	}

	return &ts, nil
}

// PUT /api/leader/timesheets/:id/approve
func (h *TimesheetHandler) Approve(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	role := utils.CurrentRole(c)
	var id uint
	if _, err := utils.ParseUint(c.Param("id"), &id); err != nil {
		utils.ValidationError(c, "invalid id")
		return
	}
	ts, apErr := h.approveOne(uid, role, id)
	if apErr != nil {
		switch apErr.status {
		case 404:
			utils.NotFound(c, apErr.msg)
		case 403:
			utils.Forbidden(c, apErr.msg)
		case 422:
			utils.ValidationError(c, apErr.msg)
		default:
			utils.InternalError(c, apErr.msg)
		}
		return
	}
	utils.OK(c, ts)
}

// POST /api/approvals/bulk-approve — duyệt nhiều ca cùng lúc.
// Mỗi ca tự kiểm authz (leader chỉ duyệt ca team mình); ca lỗi vào failed, không chặn cả lô.
func (h *TimesheetHandler) BulkApprove(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	role := utils.CurrentRole(c)

	var req struct {
		IDs []uint `json:"ids" binding:"required,min=1,max=500"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	approved := 0
	failed := make([]gin.H, 0)
	seen := make(map[uint]bool, len(req.IDs))
	for _, id := range req.IDs {
		if seen[id] {
			continue // bỏ id trùng → tránh báo failed giả
		}
		seen[id] = true
		if _, apErr := h.approveOne(uid, role, id); apErr != nil {
			failed = append(failed, gin.H{"id": id, "error": apErr.msg})
		} else {
			approved++
		}
	}
	utils.OK(c, gin.H{"approved": approved, "failed": failed})
}

// PUT /api/leader/timesheets/:id/reject
func (h *TimesheetHandler) Reject(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	role := utils.CurrentRole(c)

	var req dto.TimesheetRejectRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	var ts models.Timesheet
	if err := h.DB.First(&ts, c.Param("id")).Error; err != nil {
		utils.NotFound(c, "timesheet not found")
		return
	}

	if role != models.RoleAdmin {
		if ts.TeamID == nil {
			utils.Forbidden(c, "timesheet không thuộc team")
			return
		}
		var team models.Team
		if err := h.DB.First(&team, *ts.TeamID).Error; err != nil || team.LeaderUserID == nil || *team.LeaderUserID != uid {
			utils.Forbidden(c, "không phải leader của team này")
			return
		}
		if ts.Status != models.TimesheetStatusPending {
			utils.ValidationError(c, "leader chỉ từ chối timesheet đang chờ duyệt")
			return
		}
	} else if ts.Status != models.TimesheetStatusPending && ts.Status != models.TimesheetStatusLeaderApproved {
		utils.ValidationError(c, "admin chỉ từ chối timesheet đang chờ duyệt")
		return
	}

	now := time.Now()
	ts.Status = models.TimesheetStatusRejected
	ts.ApprovedByUserID = &uid
	ts.ApprovedAt = &now
	ts.RejectionReason = req.Reason

	if err := h.DB.Save(&ts).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}

	// Thông báo cho owner kèm lý do.
	refID := ts.ID
	createNotifications(h.DB, []uint{ts.UserID}, uid, models.NotifTimesheetRejected,
		"Timesheet bị từ chối", fmt.Sprintf("Ca ngày %s bị từ chối: %s", ts.WorkDate.Format("02/01/2006"), req.Reason), "/staff/timesheet", &refID)

	utils.OK(c, ts)
}

// GET /api/staff/payroll?from=&to=&user_id=
// Staff: own; Leader: any team member; Admin: any user
func (h *TimesheetHandler) PayrollSummary(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	role := utils.CurrentRole(c)
	targetUserID := uid

	if v := c.Query("user_id"); v != "" {
		var tu uint
		if _, err := utils.ParseUint(v, &tu); err == nil {
			targetUserID = tu
		}
	}

	// Authorization
	if targetUserID != uid {
		if role == models.RoleAdmin {
			// OK
		} else if role == models.RoleLeader {
			// Verify leader of target's team
			var profile models.StaffProfile
			h.DB.Where("user_id = ?", targetUserID).First(&profile)
			if profile.TeamID == nil {
				utils.Forbidden(c, "user không thuộc team nào")
				return
			}
			var team models.Team
			if err := h.DB.First(&team, *profile.TeamID).Error; err != nil || team.LeaderUserID == nil || *team.LeaderUserID != uid {
				utils.Forbidden(c, "không phải leader của team")
				return
			}
		} else {
			utils.Forbidden(c, "không có quyền xem")
			return
		}
	}

	// Period: from-to (default this month)
	now := time.Now()
	from := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.Local)
	to := from.AddDate(0, 1, 0).Add(-time.Second)
	if v := c.Query("from"); v != "" {
		if t, err := time.ParseInLocation("2006-01-02", v, time.Local); err == nil {
			from = t
		}
	}
	if v := c.Query("to"); v != "" {
		if t, err := time.ParseInLocation("2006-01-02", v, time.Local); err == nil {
			to = t.Add(24 * time.Hour).Add(-time.Second)
		}
	}

	out := computePayrollSummary(h.DB, targetUserID, from, to)
	utils.OK(c, out)
}

// computePayrollSummary tính bảng lương 1 user trong khoảng [from, to].
// Dùng chung cho staff PayrollSummary + admin overview/payout snapshot.
// Lương gross chỉ tính trên timesheet approved; net = gross + income - expense.
func computePayrollSummary(db *gorm.DB, userID uint, from, to time.Time) dto.PayrollSummary {
	var profile models.StaffProfile
	db.Preload("User").Where("user_id = ?", userID).First(&profile)

	var sheets []models.Timesheet
	db.Where("user_id = ? AND work_date >= ? AND work_date <= ?", userID, from, to).
		Order("work_date ASC").Find(&sheets)

	out := dto.PayrollSummary{
		UserID:       userID,
		UserName:     profile.User.Name,
		HourlyRate:   profile.HourlyRate,
		OTMultiplier: profile.OTMultiplier,
		PeriodFrom:   from,
		PeriodTo:     to,
		Breakdown:    make([]dto.PayrollDayItem, 0, len(sheets)),
	}

	for _, ts := range sheets {
		out.Breakdown = append(out.Breakdown, dto.PayrollDayItem{
			Date:         ts.WorkDate.Format("2006-01-02"),
			ClockIn:      ts.ClockIn.Format(time.RFC3339),
			ClockOut:     ts.ClockOut.Format(time.RFC3339),
			RegularHours: ts.HoursRegular,
			OTHours:      ts.HoursOT,
			Salary:       ts.TotalSalary,
			Status:       ts.Status,
			TimesheetID:  ts.ID,
		})

		if ts.Status == models.TimesheetStatusApproved {
			out.TotalRegularHours += ts.HoursRegular
			out.TotalOTHours += ts.HoursOT
			out.ApprovedCount++
		} else if ts.Status == models.TimesheetStatusPending || ts.Status == models.TimesheetStatusLeaderApproved {
			out.PendingCount++
		}
	}

	out.RegularSalary = utils.CalcSalary(out.TotalRegularHours, 0, profile.HourlyRate, profile.OTMultiplier)
	out.OTSalary = utils.CalcSalary(0, out.TotalOTHours, profile.HourlyRate, profile.OTMultiplier)
	out.GrossSalary = out.RegularSalary + out.OTSalary

	var expenses []models.ExpenseNote
	db.Where("user_id = ? AND occurred_at >= ? AND occurred_at <= ?", userID, from, to).
		Order("occurred_at ASC").Find(&expenses)

	out.Expenses = make([]dto.ExpenseNoteItem, 0, len(expenses))
	for _, e := range expenses {
		out.Expenses = append(out.Expenses, dto.ExpenseNoteItem{
			ID:          e.ID,
			Type:        e.Type,
			Amount:      e.Amount,
			Description: e.Description,
			OccurredAt:  e.OccurredAt.Format("2006-01-02"),
		})
		switch e.Type {
		case models.ExpenseTypeIncome:
			out.TotalIncome += e.Amount
		case models.ExpenseTypeExpense:
			out.TotalExpense += e.Amount
		}
	}
	out.NetSalary = out.GrossSalary + out.TotalIncome - out.TotalExpense

	return out
}

// ============ EXPENSE NOTES ============

func (h *TimesheetHandler) CreateExpense(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	var req dto.ExpenseNoteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}
	occurredAt, err := parseWorkDate(req.OccurredAt)
	if err != nil {
		utils.ValidationError(c, "invalid occurred_at")
		return
	}
	n := models.ExpenseNote{
		UserID:      uid,
		TimesheetID: req.TimesheetID,
		Type:        req.Type,
		Amount:      req.Amount,
		Description: req.Description,
		OccurredAt:  occurredAt,
	}
	if err := h.DB.Create(&n).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	utils.Created(c, n)
}

func (h *TimesheetHandler) ListExpenses(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	role := utils.CurrentRole(c)
	target := uid
	if v := c.Query("user_id"); v != "" {
		var tu uint
		if _, err := utils.ParseUint(v, &tu); err == nil && (role == models.RoleAdmin || role == models.RoleLeader) {
			target = tu
		}
	}
	q := h.DB.Model(&models.ExpenseNote{}).Where("user_id = ?", target)
	if from := c.Query("from"); from != "" {
		q = q.Where("occurred_at >= ?", from)
	}
	if to := c.Query("to"); to != "" {
		q = q.Where("occurred_at <= ?", to)
	}
	var items []models.ExpenseNote
	q.Order("occurred_at DESC").Find(&items)
	utils.OK(c, items)
}

// ============ BANK ACCOUNT (self-service VietQR) ============

// GET /api/staff/bank-account — thông tin nhận lương của chính mình.
func (h *TimesheetHandler) GetBankAccount(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	var profile models.StaffProfile
	if err := h.DB.Where("user_id = ?", uid).First(&profile).Error; err != nil {
		utils.NotFound(c, "staff profile chưa được setup — liên hệ admin")
		return
	}
	utils.OK(c, dto.BankAccountResponse{
		BankBin:         profile.BankBin,
		BankAccountNo:   profile.BankAccountNo,
		BankAccountName: profile.BankAccountName,
	})
}

// GET /api/staff/profile — hồ sơ lương của chính mình (khung giờ HC + rate)
// để frontend preview HC/OT/lương client-side khi chấm công.
func (h *TimesheetHandler) GetMyProfile(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	var p models.StaffProfile
	if err := h.DB.Where("user_id = ?", uid).First(&p).Error; err != nil {
		utils.NotFound(c, "staff profile chưa được setup — liên hệ admin")
		return
	}
	utils.OK(c, dto.MyStaffProfileResponse{
		UserID:          p.UserID,
		TeamID:          p.TeamID,
		HourlyRate:      p.HourlyRate,
		OTMultiplier:    p.OTMultiplier,
		WorkStartHour:   p.WorkStartHour,
		WorkEndHour:     p.WorkEndHour,
		BankBin:         p.BankBin,
		BankAccountNo:   p.BankAccountNo,
		BankAccountName: p.BankAccountName,
	})
}

// PUT /api/staff/bank-account — cập nhật thông tin ngân hàng của chính mình.
func (h *TimesheetHandler) UpdateBankAccount(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	var req dto.BankAccountRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.ValidationError(c, err.Error())
		return
	}

	var profile models.StaffProfile
	if err := h.DB.Where("user_id = ?", uid).First(&profile).Error; err != nil {
		utils.NotFound(c, "staff profile chưa được setup — liên hệ admin")
		return
	}

	profile.BankBin = strings.TrimSpace(req.BankBin)
	profile.BankAccountNo = strings.TrimSpace(req.BankAccountNo)
	profile.BankAccountName = strings.ToUpper(strings.TrimSpace(req.BankAccountName))
	if err := h.DB.Save(&profile).Error; err != nil {
		utils.InternalError(c, err.Error())
		return
	}
	utils.OK(c, dto.BankAccountResponse{
		BankBin:         profile.BankBin,
		BankAccountNo:   profile.BankAccountNo,
		BankAccountName: profile.BankAccountName,
	})
}

func (h *TimesheetHandler) DeleteExpense(c *gin.Context) {
	uid := utils.CurrentUserID(c)
	role := utils.CurrentRole(c)
	q := h.DB.Where("id = ?", c.Param("id"))
	if role != models.RoleAdmin {
		q = q.Where("user_id = ?", uid)
	}
	res := q.Delete(&models.ExpenseNote{})
	if res.RowsAffected == 0 {
		utils.NotFound(c, "expense not found")
		return
	}
	utils.OK(c, gin.H{"message": "deleted"})
}
