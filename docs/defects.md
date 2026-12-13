# Defect log

Severity: **High** = wrong money/stock/security; **Medium** = wrong behaviour or lost
information; **Low** = cosmetic, documentation or process. Status is *Fixed* only when a
commit is listed.

| ID | Found by | Description | Severity | Status | Fix / reference |
|---|---|---|---|---|---|
| D-01 | Code metrics (empty-catch count = 5) and review | Failed image clean-up and rejected login tokens were silently ignored, so problems could not be diagnosed | Medium | Fixed | `14bd327` – every catch now logs (`debug`/`warn`/`error`); empty catches 5 → 0 |
| D-02 | Review while refactoring `placeOrder` | `removeCancelledAmounts` rescaled the discount after cancellations but nothing verified `total = subtotal − discount` afterwards, so an inconsistent order (for example a negative discount) would have been saved silently | Medium | Fixed | `165a7d4` – invariant added, test in `Order.test.js` |
| D-03 | Metrics (duplicated regions) | Cancellation logic (restock + give coupon back) was copied in two controller functions and could drift apart | Low | Fixed | `4e8e286` – `settleCancellation` |
| D-04 | Metrics | `startOfToday()` defined twice | Low | Fixed | `1c56c19` |
| D-05 | Review of release notes | Release notes said "430 tests"; the suite has 431 | Low | Fixed | `3b730c0` |
| D-06 | First push to GitHub | CI did not run after the first push (Actions disabled for the new repo) | Low | Fixed | Actions enabled; `880343e` triggered run #1 |
| D-07 | Design review | Per-trainer booking lock is in memory, so two server processes could still double-book | Medium | Open (known issue in v1.0.0) | needs a unique database constraint before scaling out |
| D-08 | Coverage report | Controllers ≈ 48 % covered; AI/admin/simple CRUD controllers only load-tested | Medium | Open | add controller tests |
| D-09 | Review | React client has no automated tests | Medium | Open | add component tests |
| D-10 | ESLint (`eqeqeq`, 6 findings; `no-unused-vars`, 2) | `!=` used instead of `!==` in a few comparisons; two unused variables | Low | Open | see `docs/quality/eslint-after.txt`; fix on a feature branch |

Open items D-07 to D-10 are also listed under *Known issues* in `docs/releases/v1.0.0.md`.
