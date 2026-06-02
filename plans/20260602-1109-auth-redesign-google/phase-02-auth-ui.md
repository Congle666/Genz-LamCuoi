# Phase 02 — Frontend Auth redesign

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** ⚪ todo

## Requirements
1. api: `authApi.google({credential, invite_token?})` → AuthResponse. AuthContext: `loginWithGoogle(credential, inviteToken?)`.
2. `components/auth/GoogleSignInButton.tsx`: load GIS script, `google.accounts.id.initialize({client_id: VITE_GOOGLE_CLIENT_ID, callback})` + renderButton. onCredential → loginWithGoogle. Ẩn nếu thiếu client id.
3. `components/auth/AuthShell.tsx`: layout 2 cột — hero collage (trái, ẩn mobile) + form card (phải). Nền hồng nhạt, light/dark.
   - Hero: 2-3 ảnh cưới polaroid (rotate, shadow-polaroid) + "Happy Wedding Day!" bubble + hearts/sparkle (lucide + animation float/sway) + headline "GenZ / Làm cưới / Dễ thương / Hết nấc" + subtitle.
4. Redesign **LoginPage**: tiêu đề "Đăng nhập 🤍" + "Chào mừng bạn quay trở lại 👋", GoogleSignInButton, divider "hoặc đăng nhập với email", email/password (icon), "Ghi nhớ đăng nhập" + "Quên mật khẩu?" (placeholder toast), nút **pink-500** "Đăng nhập", link "Đăng ký ngay". Giữ logic login + invite + redirect.
5. Redesign **RegisterPage**: Họ tên/email/mật khẩu/xác nhận (+phone tuỳ chọn), checkbox điều khoản, Google, nút pink "Đăng ký". Giữ logic.
6. Tông Auth dùng `pink-500/600` (tươi) — scoped, không đổi tailwind global.

## Related code files
- web/src/api/endpoints.ts, web/src/context/AuthContext.tsx
- web/src/components/auth/{AuthShell,GoogleSignInButton}.tsx (new)
- web/src/pages/{LoginPage,RegisterPage}.tsx
- web/.env.example (VITE_GOOGLE_CLIENT_ID)

## Todo
- [ ] api + context google
- [ ] GoogleSignInButton + AuthShell
- [ ] LoginPage redesign
- [ ] RegisterPage redesign
- [ ] tsc sạch

## Success Criteria
- Auth khớp tinh thần mockup (hero, hồng tươi, Google, light/dark). Google bấm được (khi có client id). Logic cũ giữ nguyên.

## Next → phase-03-dashboard.md
