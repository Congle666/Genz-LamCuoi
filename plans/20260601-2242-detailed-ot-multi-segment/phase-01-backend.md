# Phase 01 — Backend (self profile endpoint)

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** 🟡 todo

## Key Insights
- `utils.SplitHours` + `computeFieldsWithManualOT` đã tính OT đúng từ giờ thực; `req.HoursOT` (*float64) nil → auto, có giá trị → override. KHÔNG sửa.
- Frontend cần khung giờ HC + rate của chính mình để preview client-side → thêm 1 endpoint self.

## Requirements
- `GET /api/staff/profile` (StaffOnly): trả hồ sơ của chính mình: work_start_hour, work_end_hour, hourly_rate, ot_multiplier, team_id, + bank fields. 404 nếu chưa setup.

## Architecture
- DTO `MyStaffProfileResponse` trong dto/payroll.go.
- Handler `TimesheetHandler.GetMyProfile` (giống GetBankAccount nhưng trả thêm khung giờ + rate).
- Route trong staffArea.

## Related code files
- internal/handlers/payroll_timesheet.go, internal/dto/payroll.go, internal/routes/routes.go

## Implementation Steps
1. DTO MyStaffProfileResponse.
2. Handler GetMyProfile (load StaffProfile theo uid).
3. Route GET /staff/profile.
4. go build.

## Todo
- [ ] DTO + handler + route + build

## Success Criteria
- GET /staff/profile trả đúng khung giờ + rate cho staff/leader; 403 cho user thường (StaffOnly).

## Next → phase-02-frontend.md
