# Phase 02 — Frontend

**Context:** [plan.md](plan.md) · **Date:** 2026-06-01 · **Priority:** P0 · **Status:** ⚪ todo

## Overview
Staff/leader nhập bank → VietQR preview. Admin: trang overview bảng tổng quát (Tuần/Tháng), modal trả lương hiển thị VietQR, nút xuất Excel.

## Requirements
1. **Types** (`web/src/types/api.ts`): thêm bank fields vào StaffProfile; `PayrollOverviewItem`, `Payout`, `BankAccount`, `PeriodType`.
2. **API** (`web/src/api/endpoints.ts`): `getBankAccount`, `updateBankAccount`, `payrollOverview(params)`, `createPayout(body)`, `deletePayout(id)`, `exportPayrollUrl(params)` (download).
3. **Bank list** (`web/src/lib/banks.ts`): static 20 ngân hàng VN {bin, shortName, fullName}.
4. **VietQR helper** (`web/src/lib/vietqr.ts`): `buildVietQrUrl({bin, accountNo, accountName, amount, addInfo})` → img.vietqr.io compact2 URL, encodeURIComponent.
5. **Staff bank card**: trên StaffPayrollPage — Select ngân hàng + Input STK + Input tên chủ TK → Save; preview `<img>` VietQR với amount = net hiện tại.
6. **Admin overview** (`/admin/payroll` rebuild AdminPayrollReviewPage hoặc trang mới):
   - Period control: toggle Tuần/Tháng + ◀ ▶ điều hướng kỳ; hiển thị khoảng ngày.
   - Bảng: NV | Team | Giờ HC | Giờ OT | Gross | Thu/Chi | Thực nhận | Trạng thái TT | Thao tác.
   - Nút "Trả lương" (nếu chưa trả) → Modal: bank info + VietQR(amount=net) + "Đã chuyển khoản" → createPayout → badge "Đã trả".
   - Nút hoàn tác (đã trả) → deletePayout.
   - Nút "Xuất Excel" → mở exportPayrollUrl (kèm JWT — dùng axios blob download).
7. Giữ bảng Tuần/Tháng của StaffPayrollPage; thêm badge "đã trả" nếu có payout.

## Related code files
- `web/src/types/api.ts`, `web/src/api/endpoints.ts`
- `web/src/pages/staff/StaffPayrollPage.tsx`
- `web/src/pages/admin/AdminPayrollReviewPage.tsx`
- `web/src/components/ui/*` (Modal, Select, Input, Button, Badge)
- new: `web/src/lib/banks.ts`, `web/src/lib/vietqr.ts`

## Implementation Steps
1. Types + API client + banks + vietqr helper.
2. Staff bank card + VietQR preview.
3. Admin overview table + period nav.
4. Pay modal (VietQR) + create/revert payout.
5. Excel download (axios responseType blob, dùng token).
6. `npx tsc -b` sạch.

## Todo list
- [ ] types + endpoints + banks + vietqr helper
- [ ] staff bank card + QR preview
- [ ] admin overview table + period nav
- [ ] pay modal + payout actions
- [ ] excel download
- [ ] tsc check

## Success Criteria
- Lưu bank → QR render đúng (scan ra đúng STK + số tiền). Admin overview đúng kỳ, trả/hoàn tác hoạt động, Excel tải về mở được. tsc sạch.

## Risk Assessment
- img.vietqr.io cần internet (preview). Offline → ảnh lỗi, không crash app (onError fallback).
- Excel download cần gửi JWT → dùng axios blob, không dùng thẻ <a href> trần.

## Security Considerations
- Staff chỉ thấy/sửa bank mình. Admin overview/QR người khác chỉ admin.

## Next steps → phase-03-testing.md
