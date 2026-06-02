# Realtime notifications qua WebSocket

**Created:** 2026-06-01 23:25 · **Status:** 🟡 In progress

## Mục tiêu
Đẩy thông báo **tức thì** qua WebSocket thay vì poll 10s. Khi có sự kiện chấm công/duyệt/trả lương → server push ngay tới đúng người nhận → chuông + toast bật liền.

## Quyết định
- `gorilla/websocket` + Hub theo `user_id` (1 user nhiều tab). Endpoint `GET /api/ws?token=<jwt>` (auth qua query vì browser WS không set header).
- **WS primary + giữ poll 30s fallback** (resilience khi mất kết nối/reconnect — không miss).
- Tái dùng `createNotifications`: sau khi insert → push từng row qua `ws.Default.PushToUser`. DRY, không đổi nghiệp vụ.
- Frontend: NotificationBell mở WS, onmessage → toast + invalidate `["notifications"]`+`["timesheets"]`. Reconnect backoff. Tránh double-toast (seenRef add trước khi invalidate).

## Phạm vi
- WS chỉ cho kênh notifications (đúng mối lo "không bị miss"). Bảng timesheet vẫn poll (fallback) + được invalidate khi có WS push → gần realtime cho người nhận.

## Phases
| # | Phase | Status | File |
|---|-------|--------|------|
| 01 | Backend — ws hub + upgrade handler + push trong createNotifications + route | 🟡 todo | [phase-01-backend.md](phase-01-backend.md) |
| 02 | Frontend — vite proxy ws + WS trong NotificationBell + fallback poll 30s | ⚪ todo | [phase-02-frontend.md](phase-02-frontend.md) |
| 03 | Tests — hub unit + WS e2e (dial nhận push, token sai bị từ chối) + tsc | ⚪ todo | [phase-03-testing.md](phase-03-testing.md) |

## Success Criteria
- Dial /api/ws?token=hợp_lệ → khi staff chấm công, leader/admin nhận message "notification" tức thì (không chờ poll). Token sai → từ chối.
- Chuông/toast bật ngay; reconnect tự động; poll 30s fallback. Tests pass, build/tsc sạch.
