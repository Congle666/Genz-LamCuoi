# Chấm công OT chi tiết — đa ca/ngày + OT theo giờ thực

**Created:** 2026-06-01 22:42 · **Status:** 🟡 In progress

## Vấn đề
Form chấm công luôn gửi `hours_ot` (mặc định 0) → backend coi là override → **ghi đè OT tự động về 0**. User chỉ "fill được số" chứ OT không bám giờ thực. Làm 6-24h mà để OT=0 → mất hết OT.

## Mục tiêu
- OT **tự tính từ giờ vào-ra thực** (ngoài khung HC theo hồ sơ = OT), bỏ ép gõ số.
- Nhập **nhiều ca/ngày trong 1 form** (vd 8-18 + 21-24) → mỗi ca 1 timesheet.
- **Preview HC/OT/lương từng ca + tổng ngày** ngay khi nhập.
- Giữ **ô chỉnh OT tay (ẩn)** mỗi ca cho trường hợp đặc biệt.

## Quyết định đã chốt
- OT auto theo giờ thực + override tay tùy chọn (ẩn).
- Khung HC theo `work_start_hour`/`work_end_hour` + nghỉ trưa 12-13h trong hồ sơ (đã có). KHÔNG đổi model.

## Nguyên tắc
- Backend `SplitHours` đã đúng → KHÔNG sửa logic OT. Chỉ thêm 1 endpoint self lấy khung giờ + rate để preview.
- `hours_ot` chỉ gửi khi user bật override (omit → backend auto). YAGNI/KISS/DRY.

## Phases
| # | Phase | Status | File |
|---|-------|--------|------|
| 01 | Backend — self profile endpoint (khung giờ + rate) | 🟡 todo | [phase-01-backend.md](phase-01-backend.md) |
| 02 | Frontend — form đa-ca + preview HC/OT/lương + override ẩn | ⚪ todo | [phase-02-frontend.md](phase-02-frontend.md) |
| 03 | Tests — OT auto vs override (real DB) + tsc | ⚪ todo | [phase-03-testing.md](phase-03-testing.md) |

## Success Criteria
- Tạo ca 06:00-24:00 không gõ OT → OT auto = 9h. Ca 21:00-24:00 → OT = 3h.
- Nhập 2 ca/ngày 1 lần → tạo 2 timesheet, preview đúng.
- Override tay vẫn hoạt động khi bật. Tests pass, tsc/build sạch.
