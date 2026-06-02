# Phase 03 — Polish Dashboard admin

**Context:** [plan.md](plan.md) · **Priority:** P1 · **Status:** ⚪ todo

## Requirements (polish, không đập đi xây lại)
- AdminDashboardPage: stat card với **chip icon màu** (mỗi metric 1 màu), bố cục gọn, tiêu đề rõ, tiệm cận mockup (Tổng quan).
- Đồng bộ stat card style (reuse component `StatCard` nếu hợp lý) giữa Dashboard + Attendance + Payroll.
- Giữ charts (recharts) hiện có; chỉ chỉnh khung/khoảng cách/đổ bóng cho sạch.

## Related code files
- web/src/pages/admin/AdminDashboardPage.tsx (+ component StatCard nếu tách)

## Todo
- [ ] đọc AdminDashboardPage
- [ ] stat card icon màu + layout gọn
- [ ] tsc sạch

## Success Criteria
- Dashboard nhìn gọn/đẹp hơn, nhất quán với mockup. Không phá chức năng.

## Note
- Đây là pass polish; match pixel-perfect toàn bộ dashboard là việc lặp nhiều turn.
