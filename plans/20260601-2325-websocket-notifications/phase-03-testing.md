# Phase 03 — Testing

**Context:** [plan.md](plan.md) · **Priority:** P1 · **Status:** ⚪ todo

## Requirements (real, no mocks)
1. **Hub unit** (internal/ws, in-package): add client (send chan) → PushToUser nhận đúng msg; multi-client/user đều nhận; remove → không nhận; user không tồn tại → no panic.
2. **WS e2e** (tests/): httptest.Server(testRouter) + gorilla Dialer:
   - Dial /api/ws?token=<leaderToken hợp lệ> OK; sau đó staff POST /timesheets (in-process doJSON, cùng ws.Default singleton) → WS leader nhận message JSON type="notification" trong deadline.
   - Dial /api/ws?token=bad → handshake lỗi (từ chối).
3. Frontend: tsc -b sạch (không test WS browser trong CI).

## Related
- internal/ws/hub_test.go (mới)
- tests/ws_test.go (mới) — dùng gorilla websocket dialer + httptest

## Todo
- [ ] hub unit test
- [ ] ws e2e (nhận push + reject token sai)
- [ ] go test pass + tsc pass

## Success Criteria
- Hub deliver đúng; e2e nhận push tức thì; token sai bị từ chối; không phá test cũ.
