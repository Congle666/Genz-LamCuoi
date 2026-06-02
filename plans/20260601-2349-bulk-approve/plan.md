# Duyệt công hàng loạt (bulk approve)

**Created:** 2026-06-01 23:49 · **Status:** 🟡 In progress

## Bối cảnh
Luồng đã đúng: **staff tự chấm công** → tự hiện cho leader (tab Team duyệt) → leader duyệt → admin verify. Leader KHÔNG phải tạo tay (nút "chấm hộ" chỉ là tùy chọn). Vấn đề: duyệt **từng ca một** → 100 nhân viên = bấm 100 lần, rất chậm.

## Mục tiêu
Duyệt **nhiều ca cùng lúc**: checkbox chọn nhiều + "Chọn tất cả" + nút "Duyệt tất cả". Áp dụng **Leader** (tab Team duyệt) và **Admin** (Duyệt công).

## Nguyên tắc
- Tái dùng logic approve hiện có: extract `approveOne(uid, role, tsID)`; single Approve + BulkApprove cùng gọi (DRY). Giữ nguyên authz + chuyển trạng thái + notification.
- Bulk = lặp approveOne, trả {approved, failed:[{id,reason}]} (partial-fail an toàn). Không endpoint /timesheets/:id để tránh xung đột route → dùng `/api/approvals/bulk-approve`.

## Phases
| # | Phase | Status | File |
|---|-------|--------|------|
| 01 | Backend — extract approveOne + BulkApprove + route | 🟡 todo | [phase-01-backend.md](phase-01-backend.md) |
| 02 | Frontend — bulk UI (checkbox + chọn tất cả + duyệt tất cả) ở Admin & Leader | ⚪ todo | [phase-02-frontend.md](phase-02-frontend.md) |
| 03 | Tests — bulk leader/admin + authz + partial-fail + tsc | ⚪ todo | [phase-03-testing.md](phase-03-testing.md) |

## Success Criteria
- Leader chọn nhiều ca team pending → 1 nút → tất cả thành leader_approved (đúng authz). Admin verify hàng loạt pending+leader_approved → approved.
- Ca không hợp lệ (khác team / sai trạng thái) bị skip + báo lý do, không chặn cả lô. Tests pass, build/tsc sạch.
