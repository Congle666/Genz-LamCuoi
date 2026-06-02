# Phase 03 — Testing

**Context:** [plan.md](plan.md) · **Priority:** P1 · **Status:** ⚪ todo

## Requirements (real DB, no mocks)
1. **OT auto từ giờ thực**: POST /api/timesheets 06:00-24:00 KHÔNG gửi hours_ot → hours_regular=8, hours_ot=9 (6-9=3 + 18-24=6). Khung 9-18, nghỉ trưa 12-13.
2. **Ca đêm OT toàn bộ**: 21:00-24:00 không hours_ot → regular=0, ot=3.
3. **Override**: gửi hours_ot=2 → hours_ot=2 (ghi đè auto).
4. **Self profile**: GET /api/staff/profile trả work_start_hour=9, work_end_hour=18, hourly_rate đúng; user thường → 403.
5. Frontend: `npx tsc -b` sạch.

## Related
- tests/payroll_ot_test.go (mới), reuse helpers setup_test.go.

## Todo
- [ ] tests OT auto/override + self profile
- [ ] go test pass
- [ ] tsc pass

## Success Criteria
- Tất cả test mới pass, không phá test cũ.
