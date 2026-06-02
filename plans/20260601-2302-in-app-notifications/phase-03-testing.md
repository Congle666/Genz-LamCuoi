# Phase 03 — Testing

**Context:** [plan.md](plan.md) · **Priority:** P1 · **Status:** ⚪ todo

## Requirements (real DB, no mocks)
1. Staff tạo timesheet → leader của team + admin có Notification unread (type submitted/needs); staff (actor) KHÔNG có.
2. Leader approve → admin có Notification (needs_verify).
3. Admin approve → owner (staff) có Notification (approved). Reject → owner có (rejected, message chứa reason).
4. Payout create → owner có Notification (payout_paid).
5. API: GET /notifications trả items của chính mình + unread_count; PUT /:id/read giảm unread; read-all = 0. Không đọc được TB user khác.
6. Frontend: tsc -b sạch.

## Related
- tests/notification_test.go (mới), reuse setup_test helpers.

## Todo
- [ ] tests emit recipients + read flow + scope
- [ ] go test pass
- [ ] tsc pass

## Success Criteria
- Tests mới pass, không phá test cũ; recipient đúng, actor bị loại, scope đúng.
