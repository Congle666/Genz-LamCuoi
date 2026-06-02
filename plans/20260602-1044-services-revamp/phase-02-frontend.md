# Phase 02 — Frontend

**Context:** [plan.md](plan.md) · **Priority:** P0 · **Status:** ⚪ todo

## Requirements
1. api/endpoints.ts: `servicesApi.uploadImage(file)` → POST `/admin/uploads` multipart → {url}.
2. lib/categoryColor.ts: `categoryColor(cat)` hash → 1 trong palette (bg+text class) ổn định mỗi danh mục.
3. AdminServicesPage:
   - Bảng: thêm cột **thumbnail** (ảnh nhỏ rounded; fallback placeholder nếu trống), badge danh mục **màu** (categoryColor), giãn dòng, tên + mô tả ngắn.
   - Form: bỏ ô URL → vùng **upload ảnh** (input file ẩn + nút/dropzone) + **preview** + spinner; editing hiện ảnh hiện tại. zod image_url optional (bỏ refine http).
4. NotificationBell: onmessage thêm `service_changed` → invalidate ["admin-services"]+["services"].

## Related code files
- web/src/api/endpoints.ts, web/src/types/api.ts (nếu cần)
- web/src/lib/categoryColor.ts (new)
- web/src/pages/admin/AdminServicesPage.tsx
- web/src/components/notifications/NotificationBell.tsx

## Implementation Steps
1. uploadImage endpoint + categoryColor.
2. AdminServicesPage: bảng thumbnail+badge màu.
3. Form upload + preview (thay URL).
4. NotificationBell service_changed.
5. tsc.

## Todo
- [ ] endpoint + categoryColor
- [ ] bảng thumbnail + badge màu
- [ ] form upload + preview
- [ ] WS service_changed
- [ ] tsc sạch

## Success Criteria
- Upload từ máy → preview + lưu; bảng có ảnh + danh mục màu; sửa ở tab này → tab khác tự đổi. tsc sạch.

## Risk
- Ảnh /api/uploads trong dev đi qua vite proxy /api (OK). Ảnh trống → placeholder, onError ẩn.

## Next → phase-03-testing.md
