# Payroll Upgrade — VietQR + Payout + Excel + Bảng tổng quát

**Created:** 2026-06-01 21:44 · **Status:** 🟡 In progress

## Mục tiêu
Nâng cấp hệ thống lương hiện có (KHÔNG rebuild) — bổ sung 3 mảng còn thiếu:
1. **VietQR**: staff/leader nhập thông tin ngân hàng → auto sinh mã QR kèm số tiền lương.
2. **Payout (đánh dấu đã trả)**: admin chốt lương 1 user/kỳ → snapshot → đánh dấu "đã thanh toán" (thủ công, không cổng).
3. **Excel**: admin xuất bảng lương tổng hợp toàn team theo kỳ.
4. **Bảng tổng quát**: admin overview dạng bảng, chọn kỳ Tuần/Tháng, mỗi NV 1 dòng + trạng thái trả.

## Quyết định đã chốt
- VietQR: nhập STK + ngân hàng → QR auto (img.vietqr.io, không cần API key).
- Thanh toán = mark-as-paid thủ công (lưu Payout record).
- Chu kỳ: linh hoạt cả tuần & tháng (admin chọn).
- Excel: chỉ admin, bảng tổng hợp.
- Áp dụng cho cả staff & leader (leader cũng là 1 StaffProfile có lương).

## Nguyên tắc
- Tái sử dụng `utils.SplitHours/CalcSalary` + logic PayrollSummary (extract thành hàm dùng chung).
- Bank info là self-service (staff tự sửa của mình), tách khỏi admin-managed rate/team.
- Payout snapshot lương + bank tại thời điểm trả (immutable).
- YAGNI: VietQR build URL client-side, không cần backend proxy ảnh.

## Phases
| # | Phase | Status | File |
|---|-------|--------|------|
| 01 | Backend — bank account, Payout model, overview/payout/export endpoints | 🟡 todo | [phase-01-backend.md](phase-01-backend.md) |
| 02 | Frontend — bank+VietQR (staff), admin overview table + pay modal + Excel | ⚪ todo | [phase-02-frontend.md](phase-02-frontend.md) |
| 03 | Testing — integration tests backend + tsc/build frontend | ⚪ todo | [phase-03-testing.md](phase-03-testing.md) |

## Success Criteria
- Staff/leader lưu được bank info, thấy VietQR preview đúng số net.
- Admin overview hiển thị toàn team theo Tuần/Tháng, đánh dấu trả lương được, không double-pay.
- Admin tải được file .xlsx bảng lương kỳ.
- Tests pass, `go build` + `tsc -b`/`vite build` sạch.
