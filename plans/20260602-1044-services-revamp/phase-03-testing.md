# Phase 03 — Testing

**Context:** [plan.md](plan.md) · **Priority:** P1 · **Status:** ⚪ todo

## Requirements (real)
1. **Upload valid**: admin POST multipart PNG (magic bytes) → 201, url prefix `/api/uploads/`. File tồn tại trên đĩa.
2. **Upload invalid type**: gửi text/plain → 422.
3. **Upload authz**: staff → 403 (AdminOnly).
4. **Serve**: GET url trả 200 + content.
5. **WS broadcast**: dial WS (token admin), admin tạo service → client nhận message type `service_changed`.
6. **Service CRUD cũ** vẫn pass (DTO relax không phá).
7. Frontend tsc -b sạch.

## Related
- tests/upload_test.go (new) — mime/multipart.
- tests/ws_service_test.go (new) — reuse wsURL + gorilla dialer.

## Todo
- [ ] upload valid/invalid/authz/serve
- [ ] ws service broadcast
- [ ] go test pass (+ service cũ)
- [ ] tsc pass

## Success Criteria
- Upload đúng/chặn sai/authz; serve ảnh; WS broadcast nhận được; không phá test cũ.
