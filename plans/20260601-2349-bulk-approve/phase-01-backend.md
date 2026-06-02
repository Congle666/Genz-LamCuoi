# Phase 01 — Backend

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** 🟡 todo

## Requirements
- Extract `approveOne(uid uint, role string, tsID uint) (*models.Timesheet, *apError)` từ Approve: giữ nguyên authz (leader của team / admin), check trạng thái (leader: pending→leader_approved; admin: pending|leader_approved→approved), recompute, notification.
- `Approve(c)` gọi approveOne, map apError.status → helper (404/403/422/500).
- `BulkApprove(c)`: body `{ids:[]uint binding required,min=1,max=500}`; lặp approveOne; trả `{approved:int, failed:[{id,error}]}`. Authz per-item (mỗi ca tự kiểm) → leader chỉ duyệt được ca team mình.
- Route: `POST /api/approvals/bulk-approve` trong nhóm LeaderOrAdmin (KHÔNG đặt dưới /timesheets/ để tránh xung đột với :id).

## Architecture
- apError{status int, msg string} (handlers nội bộ).
- approveOne dùng h.DB; notification reuse createNotifications.

## Related code files
- internal/handlers/payroll_timesheet.go (refactor Approve + thêm BulkApprove)
- internal/routes/routes.go (route)
- internal/dto/payroll.go (BulkApproveRequest optional — hoặc inline struct)

## Implementation Steps
1. apError + approveOne (move logic).
2. Approve gọi approveOne.
3. BulkApprove loop + summary.
4. Route /approvals/bulk-approve.
5. go build + chạy test cũ (approve không đổi behavior).

## Todo
- [ ] approveOne + Approve refactor
- [ ] BulkApprove
- [ ] route
- [ ] build + test approve cũ pass

## Success Criteria
- Approve đơn giữ nguyên (test cũ pass). Bulk duyệt nhiều, partial-fail trả failed list.

## Security
- Per-item authz như single approve. max 500 ids/lô.

## Next → phase-02-frontend.md
