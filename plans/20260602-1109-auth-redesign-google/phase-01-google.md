# Phase 01 — Backend Google OAuth

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** 🟡 todo

## Requirements
1. Dep `google.golang.org/api/idtoken`.
2. Config: `GoogleClientID = getEnv("GOOGLE_CLIENT_ID","")` (không bắt buộc). `.env.example` thêm `GOOGLE_CLIENT_ID=`.
3. Handler `AuthHandler.GoogleLogin` (POST /api/auth/google):
   - body `{credential, invite_token?}`. Nếu Cfg.GoogleClientID rỗng → 500 "chưa cấu hình".
   - `idtoken.Validate(ctx, credential, clientID)` → lỗi → 401.
   - Lấy email/name/email_verified. email rỗng/chưa verified → 401.
   - Tìm user theo email; chưa có → tạo (password random, role user). Áp invite_token nếu có.
   - Trả `{token, user}` (như login).
4. Route `auth.POST("/google", authH.GoogleLogin)`.
5. Test: credential sai → 401; thiếu credential → 422. (Happy path cần token Google thật → không test được, ghi chú.) setup_test thêm ensureEnv GOOGLE_CLIENT_ID.

## Related code files
- internal/config/config.go, internal/handlers/auth.go, internal/routes/routes.go, .env.example, tests/setup_test.go, go.mod

## Todo
- [ ] dep + config + env
- [ ] GoogleLogin handler + randomPassword
- [ ] route
- [ ] test 401/422 + build

## Security
- Verify audience (clientID) + issuer qua idtoken. email_verified bắt buộc. Password random cho user Google.

## Next → phase-02-auth-ui.md
