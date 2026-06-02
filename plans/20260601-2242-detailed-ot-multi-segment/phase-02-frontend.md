# Phase 02 — Frontend (form đa-ca + preview)

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** ⚪ todo

## Requirements
1. `lib/payrollCalc.ts`: port `splitHours(clockIn, clockOut, workStartH, workEndH)` + `calcSalary` từ backend (xử lý qua nửa đêm: clockOut<=clockIn hoặc "00:00" → +1 ngày; nghỉ trưa 12-13h). Dùng preview.
2. `api/endpoints.ts`: `getMyStaffProfile()`. `types/api.ts`: `MyStaffProfile`.
3. Rewrite `TimesheetFormModal` (StaffTimesheetPage):
   - Shared: Member (nếu leader chấm hộ), Team, Ngày, Ghi chú.
   - **Segments**: danh sách động `[clock_in, clock_out]`, nút + thêm ca / xoá ca. Mặc định 1 ca 09:00-18:00.
   - Mỗi ca: preview "HC Xh · OT Yh · Lương Z" tính client-side theo khung giờ target (self = getMyStaffProfile; member = StaffProfile từ listTeamMembers).
   - Mỗi ca: nút ẩn "Điều chỉnh OT" → hiện input số; bật thì preview+submit dùng số đó.
   - Tổng ngày: HC/OT/lương cộng tất cả ca.
   - Submit: tạo tuần tự 1 timesheet/ca; body gửi `hours_ot` CHỈ khi override bật (nếu không → omit để backend auto). Lỗi (trùng ca) → toast rõ ca nào, dừng.
   - Edit mode: giữ 1 ca (đúng 1 timesheet), override pre-fill OFF (auto recompute từ giờ).
4. Bỏ ô "Giờ OT" gõ tay cũ (thay bằng override ẩn/ca).

## Related code files
- web/src/pages/staff/StaffTimesheetPage.tsx (TimesheetFormModal)
- web/src/api/endpoints.ts, web/src/types/api.ts, new web/src/lib/payrollCalc.ts

## Implementation Steps
1. payrollCalc.ts (+ verify khớp SplitHours).
2. types + endpoint getMyStaffProfile.
3. Rewrite modal: segments state, preview, override ẩn, submit loop.
4. tsc.

## Todo
- [ ] payrollCalc + types + endpoint
- [ ] rewrite modal đa-ca + preview + override
- [ ] submit loop tạo nhiều ca
- [ ] tsc sạch

## Success Criteria
- Nhập 8-18 + 21-24 trong 1 form → 2 timesheet, preview HC/OT đúng. 6-24 (không override) → OT 9h. Override hoạt động. tsc sạch.

## Risk
- Preview client-side phải khớp backend (test đối chiếu). Tạo tuần tự tránh race overlap.

## Next → phase-03-testing.md
