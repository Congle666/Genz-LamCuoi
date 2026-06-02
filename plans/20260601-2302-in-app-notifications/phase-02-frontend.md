# Phase 02 — Frontend

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** ⚪ todo

## Requirements
1. types/api.ts: `AppNotification` {id,type,title,message,link,ref_id,read,created_at}.
2. api/endpoints.ts: `notificationsApi.list()` → {items, unread_count}; `markRead(id)`; `markAllRead()`.
3. Component `components/notifications/NotificationBell.tsx`:
   - Chuông 🔔 + badge unread_count. Poll list refetchInterval ~10s.
   - Dropdown: danh sách (title, message, thời gian tương đối, chấm xanh nếu unread). Click item → markRead + navigate(link). Nút "Đánh dấu đã đọc tất cả".
   - **Toast khi có TB mới**: ref lưu id đã thấy; lần load đầu chỉ seed (không toast); poll sau có id mới unread → toast title. Tránh spam.
   - Đóng dropdown khi click ra ngoài.
4. Gắn `<NotificationBell/>` vào header AdminLayout (cạnh ThemeToggle) + StaffLayout.

## Related code files
- web/src/types/api.ts, web/src/api/endpoints.ts
- web/src/components/notifications/NotificationBell.tsx (mới)
- web/src/components/layout/{AdminLayout,StaffLayout}.tsx

## Implementation Steps
1. types + api.
2. NotificationBell (bell+dropdown+poll+toast+click-outside).
3. Gắn 2 layout.
4. tsc.

## Todo
- [ ] types + endpoints
- [ ] NotificationBell
- [ ] gắn 2 layout
- [ ] tsc sạch

## Success Criteria
- Badge số đúng; click item điều hướng + mark read; toast khi TB mới (không toast lần đầu); 2 layout đều có chuông. tsc sạch.

## Next → phase-03-testing.md
