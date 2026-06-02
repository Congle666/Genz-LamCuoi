# Phase 02 — Frontend

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** ⚪ todo

## Requirements
1. api/endpoints.ts: `bulkApproveTimesheets(ids:number[])` → POST `/approvals/bulk-approve` → {approved, failed}.
2. AdminAttendancePage: 
   - selected: Set<number>; cột checkbox cho dòng actionable (pending|leader_approved); header checkbox = chọn/bỏ tất cả actionable.
   - Toolbar: "Duyệt tất cả (N)" (duyệt mọi ca actionable đang hiển thị) + "Duyệt đã chọn (M)" (khi M>0).
   - onSuccess: toast `Đã duyệt X ca` (+ `Y ca lỗi` nếu failed), clear selection, invalidate ["admin","timesheets"]+["payroll"].
3. StaffTimesheetPage (tab Team duyệt): tương tự — checkbox cho ca team `pending` (canApprove), "Duyệt tất cả"/"Duyệt đã chọn". Chỉ hiện ở tab team cho leader/admin.

## Related code files
- web/src/api/endpoints.ts
- web/src/pages/admin/AdminAttendancePage.tsx
- web/src/pages/staff/StaffTimesheetPage.tsx

## Implementation Steps
1. endpoint bulkApprove.
2. AdminAttendancePage: selection + checkbox cột + toolbar + mutation.
3. StaffTimesheetPage team tab: selection + checkbox + toolbar + mutation.
4. tsc.

## Todo
- [ ] endpoint
- [ ] admin bulk UI
- [ ] leader (team tab) bulk UI
- [ ] tsc sạch

## Success Criteria
- Chọn tất cả → 1 nút duyệt hết; chọn vài ca → duyệt riêng; báo số duyệt được/lỗi. tsc sạch.

## Risk
- Bỏ chọn sau khi đổi filter/tab (clear selection khi đổi). Tránh giữ id ngoài danh sách.

## Next → phase-03-testing.md
