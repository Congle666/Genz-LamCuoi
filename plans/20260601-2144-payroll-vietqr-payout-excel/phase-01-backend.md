# Phase 01 — Backend

**Context:** [plan.md](plan.md) · **Date:** 2026-06-01 · **Priority:** P0 · **Status:** 🟡 todo

## Overview
Thêm bank account vào StaffProfile (self-service), model Payout + endpoints admin (overview, mark-paid, revert, export Excel). Extract logic tính lương dùng chung.

## Key Insights
- `TimesheetHandler.PayrollSummary` chứa logic tính lương inline → extract thành `ComputePayrollSummary(db, userID, from, to) dto.PayrollSummary` (reuse cho overview + payout snapshot).
- Salary chỉ tính trên timesheet `approved`. Net = gross + income − expense (đã có).
- VietQR build URL ở frontend → backend KHÔNG cần endpoint QR.

## Requirements
1. **StaffProfile** thêm 3 field: `BankBin`, `BankAccountNo`, `BankAccountName` (string).
2. **Self bank endpoints** (StaffOnly):
   - `GET /api/staff/bank-account` → bank info của chính mình.
   - `PUT /api/staff/bank-account` → cập nhật (validate BIN 6 số, account no, name).
3. **Payout model** (xem Architecture) + AutoMigrate.
4. **Admin endpoints**:
   - `GET /api/admin/payroll/overview?period_type=week|month&from=&to=` → list mỗi staff: hours, gross, income, expense, net, approved/pending count, payout status, bank info.
   - `POST /api/admin/payouts` {user_id, period_type, period_from, period_to, note} → snapshot + mark paid. 409 nếu đã có payout cùng (user, period_type, from, to).
   - `DELETE /api/admin/payouts/:id` → revert.
   - `GET /api/admin/payroll/export?period_type=&from=&to=` → .xlsx (excelize).
5. Thêm dep `github.com/xuri/excelize/v2`.

## Architecture
```go
// models/payout.go
const (PayoutPeriodWeek="week"; PayoutPeriodMonth="month"; PayoutStatusPaid="paid")
type Payout struct {
  ID uint
  UserID uint `gorm:"not null;uniqueIndex:idx_payout_period,priority:1"`
  PeriodType string `gorm:"size:10;not null;uniqueIndex:idx_payout_period,priority:2"`
  PeriodFrom time.Time `gorm:"type:date;not null;uniqueIndex:idx_payout_period,priority:3"`
  PeriodTo   time.Time `gorm:"type:date;not null;uniqueIndex:idx_payout_period,priority:4"`
  GrossSalary, TotalIncome, TotalExpense, NetSalary float64 `gorm:"type:decimal(12,2)"`
  BankBin, BankAccountNo, BankAccountName string
  Note string `gorm:"type:text"`
  PaidByUserID *uint
  PaidAt time.Time
  CreatedAt, UpdatedAt time.Time
  User User `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE"`
  PaidBy *User `gorm:"foreignKey:PaidByUserID"`
}
```
- DTO: `PayrollOverviewItem`, `PayoutCreateRequest`, `BankAccountRequest/Response`.
- Handler mới: `handlers/payroll_payout.go` (PayoutHandler: Overview, Create, Delete, Export) + bank methods trong TimesheetHandler hoặc UserHandler.
- Excel: sheet "Bang luong", header row + 1 row/NV + row tổng; SetColWidth; stream qua `f.Write(c.Writer)` + headers.

## Related code files
- `internal/models/staff_profile.go`, `internal/models/migrate.go`
- `internal/handlers/payroll_timesheet.go` (extract ComputePayrollSummary)
- `internal/dto/payroll.go`, `internal/routes/routes.go`, `go.mod`

## Implementation Steps
1. `go get github.com/xuri/excelize/v2`.
2. Add bank fields → StaffProfile; create `models/payout.go`; register AutoMigrate.
3. Extract `ComputePayrollSummary` (move shared logic; PayrollSummary gọi lại).
4. Bank GET/PUT self endpoints + DTO.
5. PayoutHandler: Overview, Create (snapshot+409 dup), Delete, Export(xlsx).
6. Wire routes (admin group + staffArea bank).
7. `go build ./...` sạch.

## Todo list
- [ ] excelize dep
- [ ] StaffProfile bank fields + Payout model + migrate
- [ ] ComputePayrollSummary extract
- [ ] bank self endpoints
- [ ] payout overview/create/delete/export
- [ ] routes + build

## Success Criteria
- `go build ./...` pass; overview trả đúng net + paid status; double-pay → 409; export trả file xlsx hợp lệ.

## Risk Assessment
- Snapshot lệch nếu timesheet đổi sau khi trả → chấp nhận (immutable snapshot là đúng nghiệp vụ).
- Unique index ngăn double-pay cùng kỳ; kỳ chồng lấn (tuần vs tháng) không bị chặn — by design.

## Security Considerations
- Bank endpoints self-scope (chỉ sửa của mình). Overview/payout/export = AdminOnly. Không leak bank người khác cho staff.

## Next steps → phase-02-frontend.md
