# Phase 02 — Frontend (WS client)

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** ⚪ todo

## Requirements
1. vite.config.ts: proxy `/api` thêm `ws: true` (để proxy WebSocket upgrade qua 5173).
2. NotificationBell.tsx: mở WS tới `${ws|wss}://${location.host}/api/ws?token=${localStorage genz_token}`.
   - onmessage: parse JSON; type==="notification" → `seenRef.add(data.id)` (tránh poll re-toast) → `toast("🔔 "+data.title)` → `qc.invalidateQueries(["notifications"])` + `(["timesheets"])`.
   - Reconnect: onclose → setTimeout backoff (1s→tối đa ~15s), chỉ khi component còn mount + còn token.
   - Cleanup unmount: đóng socket + clear timer; không reconnect.
3. Notifications query: refetchInterval 30000 (fallback) thay vì 10000.

## Related code files
- web/vite.config.ts
- web/src/components/notifications/NotificationBell.tsx
- web/src/api/client.ts (TOKEN_KEY)

## Implementation Steps
1. vite proxy ws:true.
2. NotificationBell: thêm useEffect mở WS + reconnect + cleanup; chỉnh poll 30s.
3. tsc.

## Todo
- [ ] vite ws:true
- [ ] WS trong NotificationBell + reconnect + dedupe toast
- [ ] poll 30s fallback
- [ ] tsc sạch

## Success Criteria
- Có sự kiện → bell/toast bật tức thì (không chờ 30s). Mất mạng → reconnect, fallback poll vẫn cập nhật. tsc sạch. Không double-toast.

## Risk
- Token hết hạn giữa chừng → WS đóng; reconnect sẽ 401 → dừng (poll fallback + 401 interceptor xử lý). Chấp nhận.

## Next → phase-03-testing.md
