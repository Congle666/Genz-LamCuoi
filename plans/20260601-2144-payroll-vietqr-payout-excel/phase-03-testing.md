# Phase 03 — Testing

**Context:** [plan.md](plan.md) · **Date:** 2026-06-01 · **Priority:** P1 · **Status:** ⚪ todo

## Overview
Integration tests thật (MySQL test DB, không mock) cho bank + payout + overview + export. Frontend type-check + build.

## Requirements
- Backend integration tests (theo style `tests/*_test.go`, real DB `genz_lamcuoi_test`):
  1. Bank: PUT bank account self → GET trả đúng; staff không sửa được của người khác.
  2. Overview: tạo staff + timesheet approved → overview trả đúng net + status=unpaid.
  3. Payout create: mark paid → status=paid, snapshot net khớp; POST lại cùng kỳ → 409.
  4. Payout delete: revert → overview lại unpaid.
  5. Export: GET export → 200, Content-Type xlsx, body không rỗng.
  6. AuthZ: staff gọi admin overview/payout/export → 403.
- Frontend: `npx tsc -b` + `npm run build` sạch.

## Related code files
- `tests/payroll_payout_test.go` (mới), helpers trong `tests/` hiện có.

## Implementation Steps
1. Đọc test helpers hiện có (setup app, seed user, JWT).
2. Viết test cases trên.
3. `go test ./tests/ -run Payout -v -count=1`.
4. `cd web && npx tsc -b`.

## Todo list
- [ ] đọc test harness
- [ ] viết payout tests (real data)
- [ ] go test pass
- [ ] tsc/build pass

## Success Criteria
- Tất cả test mới pass, không phá test cũ. Không dùng fake/mock để qua bài.

## Risk Assessment
- Test DB cần tồn tại (`genz_lamcuoi_test` đã tạo ở migration 001). Excel test chỉ kiểm header + non-empty body (không parse sâu).
