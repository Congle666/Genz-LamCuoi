# Thông báo in-app (chuông + badge + toast) cho luồng chấm công/lương

**Created:** 2026-06-01 23:02 · **Status:** 🟡 In progress

## Mục tiêu
Staff/Leader/Admin không bỏ lỡ sự kiện:
- Staff chấm công → báo **leader + admin** (có ca chờ duyệt)
- Leader duyệt (leader_approved) → báo **admin** (cần verify)
- Admin duyệt → báo **staff** (đã duyệt); từ chối → báo **staff** (kèm lý do)
- Trả lương → báo **staff**

## Quyết định đã chốt
- Kênh: **in-app** chuông 🔔 + badge số chưa đọc + dropdown + **toast khi có TB mới**. Polling (như realtime hiện tại). KHÔNG WebSocket/email/push.
- Phạm vi: **đầy đủ** luồng chấm công + trả lương.

## Nguyên tắc
- 1 bảng `notifications` (recipient-scoped). Backend tạo TB tại mỗi transition; loại trừ chính người thao tác.
- Helper dùng chung `createNotifications` (DRY). Link theo vai trò người nhận (admin→/admin/attendance, staff/leader→/staff/timesheet|payroll).
- Frontend: 1 component `NotificationBell` dùng chung 2 layout; poll ~10s; toast TB mới (bỏ qua lần load đầu).

## Phases
| # | Phase | Status | File |
|---|-------|--------|------|
| 01 | Backend — model + helper emit + API (list/read/read-all) + wire vào timesheet/payout | 🟡 todo | [phase-01-backend.md](phase-01-backend.md) |
| 02 | Frontend — types/api + NotificationBell + gắn 2 layout + toast | ⚪ todo | [phase-02-frontend.md](phase-02-frontend.md) |
| 03 | Tests — emit đúng recipient + read flow + tsc | ⚪ todo | [phase-03-testing.md](phase-03-testing.md) |

## Success Criteria
- Staff chấm công → leader+admin có TB unread. Leader duyệt → admin có TB. Admin duyệt/từ chối → staff có TB. Trả lương → staff có TB.
- Chuông hiện badge, đọc được, mark-read/all hoạt động, toast khi có TB mới. Không tự báo cho chính actor. Tests pass, build/tsc sạch.
