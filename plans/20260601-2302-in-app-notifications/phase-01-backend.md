# Phase 01 — Backend

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** 🟡 todo

## Requirements
1. Model `Notification` {id, user_id(recipient,index), type, title, message, link, ref_id, read, created_at} + AutoMigrate.
2. Helper (package handlers): `createNotifications(db, recipients []uint, typ, title, msg, link string, refID *uint)` — dedupe, bỏ 0; `adminUserIDs(db)`, exclude actor.
3. Emit tại transitions:
   - TimesheetHandler.Create:
     - staff tạo (pending): leader team → link /staff/timesheet; admins → link /admin/attendance. (loại actor)
     - leader tạo hộ (leader_approved): admins (needs_verify, /admin/attendance) + member owner (submitted, /staff/timesheet).
   - Approve: leader→leader_approved: admins (needs_verify). admin→approved: owner (approved, /staff/timesheet).
   - Reject: owner (rejected + reason, /staff/timesheet).
   - PayoutHandler.Create: owner (payout_paid, /staff/payroll).
4. API (authed, recipient = current user):
   - GET /api/notifications?limit=30 → {items, unread_count}
   - PUT /api/notifications/:id/read (chỉ của mình)
   - PUT /api/notifications/read-all

## Architecture
- internal/models/notification.go (+ const types) + migrate.
- internal/handlers/notification.go: NotificationHandler (List/MarkRead/MarkAllRead) + free helpers createNotifications/adminUserIDs.
- Gọi helper trong payroll_timesheet.go (Create/Approve/Reject) + payroll_payout.go (Create).
- routes: authed group.

## Related code files
- internal/models/{notification.go,migrate.go}
- internal/handlers/{notification.go,payroll_timesheet.go,payroll_payout.go}
- internal/routes/routes.go

## Implementation Steps
1. Model + migrate.
2. notification.go: handler + helpers.
3. Emit calls trong timesheet/payout (loại actor, dedupe).
4. Routes.
5. go build.

## Todo
- [ ] model+migrate
- [ ] handler+helpers
- [ ] emit wire (create/approve/reject/payout)
- [ ] routes + build

## Success Criteria
- go build sạch; tạo/duyệt/từ chối/trả lương sinh TB đúng recipient, không cho actor.

## Security
- List/read scope theo current user (không xem TB người khác). API authed (JWT).

## Next → phase-02-frontend.md
