# Redesign Auth (match mockup) + Google Login + polish Dashboard

**Created:** 2026-06-02 11:09 · **Status:** 🟡 In progress

## Mục tiêu (theo mockup GenZ Làm Cưới)
1. **Google Login thật** (verify ID token), bỏ Facebook/Apple.
2. **Redesign Auth** (Login + Register): hero collage polaroid + "Cưới theo cách của GenZ" + nút Google + form đẹp + tông **hồng tươi #EC4899 (pink-500)** + light/dark. Logo giữ nguyên.
3. **Polish Dashboard admin** (stat card icon màu, bố cục) tiệm cận mockup.

## Quyết định đã chốt
- Google login: dùng Google Identity Services (ID token) → backend `idtoken.Validate`. User mới tạo password random. Match theo email (account linking).
- Chỉ Google (bỏ FB/Apple).
- Màu hồng tươi (pink-500) **scoped ở Auth** — không nuke theme dusty toàn app (tránh lệch màn khác).

## Nguyên tắc
- KISS: GIS script (không thêm npm dep nặng, hợp React 19). Cần env `GOOGLE_CLIENT_ID` (BE) + `VITE_GOOGLE_CLIENT_ID` (FE) — không có thì ẩn nút Google.
- Không giả lập: bỏ nút social không hoạt động; "Quên mật khẩu" = placeholder rõ ràng.

## Phases
| # | Phase | Status | File |
|---|-------|--------|------|
| 01 | Backend — Google OAuth (config + handler + route + dep + test) | 🟡 todo | [phase-01-google.md](phase-01-google.md) |
| 02 | Frontend — Auth redesign (hero + form + Google button) | ⚪ todo | [phase-02-auth-ui.md](phase-02-auth-ui.md) |
| 03 | Frontend — polish Dashboard admin | ⚪ todo | [phase-03-dashboard.md](phase-03-dashboard.md) |

## Success Criteria
- Bấm "Đăng nhập với Google" (có client ID) → đăng nhập thật, tạo user nếu mới. Token sai → 401.
- Auth pages khớp tinh thần mockup (hero collage, hồng tươi, form, light/dark). Dashboard gọn đẹp hơn.
- Tests pass, build/tsc sạch.
