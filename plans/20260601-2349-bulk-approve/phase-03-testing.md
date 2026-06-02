# Phase 03 — Testing

**Context:** [plan.md](plan.md) · **Priority:** P1 · **Status:** ⚪ todo

## Requirements (real DB)
1. **Leader bulk**: 3 ca team pending → leader POST bulk-approve [ids] → approved=3, tất cả status=leader_approved.
2. **Admin bulk**: pending + leader_approved → admin bulk → approved=N, status=approved.
3. **Authz/partial-fail**: lô gồm 1 ca team khác (leader không quản) → ca đó vào `failed` (lý do), ca hợp lệ vẫn approved; approved count đúng.
4. **Validation**: ids rỗng → 422.
5. Single Approve cũ vẫn pass (không đổi behavior).
6. Frontend tsc -b sạch.

## Related
- tests/bulk_approve_test.go (mới), reuse setupNotifScenario/createTSForNotif helpers.

## Todo
- [ ] bulk leader/admin tests
- [ ] authz partial-fail test
- [ ] go test pass (+ test approve cũ) 
- [ ] tsc pass

## Success Criteria
- Bulk đúng số, partial-fail tách bạch, authz giữ; không phá test cũ.
