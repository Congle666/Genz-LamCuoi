# Phase 01 — Backend (WS hub + push)

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** 🟡 todo

## Architecture
- `internal/ws/hub.go`: `var Default = NewHub()`; Hub{mutex, map[uint]map[*Client]bool}; add/remove/PushToUser/PushToUsers; Client{conn, userID, send chan}; readPump/writePump (ping/pong gorilla pattern); `ServeWS(w, r, userID)` upgrade + register + chạy pumps. CheckOrigin: true (dev).
- `internal/handlers/ws.go`: `WSHandler{Cfg}`; `Serve(c)` đọc `?token`, `utils.ParseToken`, lỗi → 401, ok → `ws.ServeWS(c.Writer, c.Request, claims.UserID)`.
- `createNotifications` (notification.go): sau `db.Create(&rows)` → loop, `json.Marshal({type:"notification", data: row})`, `ws.Default.PushToUser(row.UserID, payload)`.
- routes: `api.GET("/ws", wsH.Serve)` NGOÀI nhóm JWT (token ở query). Tạo wsH = NewWSHandler(cfg).

## Related code files
- internal/ws/hub.go (mới), internal/handlers/ws.go (mới)
- internal/handlers/notification.go (push), internal/routes/routes.go, go.mod (gorilla)

## Implementation Steps
1. ws/hub.go (hub + client + pumps + ServeWS + Default).
2. handlers/ws.go (auth qua query + upgrade).
3. Push trong createNotifications.
4. Route /api/ws.
5. go build.

## Todo
- [ ] hub.go
- [ ] handlers/ws.go
- [ ] push trong createNotifications
- [ ] route + build

## Success Criteria
- go build sạch; upgrade thành công với token hợp lệ; push tới đúng user.

## Security
- Bắt buộc JWT hợp lệ (query token) mới upgrade. Push chỉ tới đúng user_id người nhận. CheckOrigin nới lỏng cho dev — prod nên siết theo CORS origin.

## Next → phase-02-frontend.md
