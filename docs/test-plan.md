# Test plan

**Tooling.** The server tests use Node's built-in test runner (`node:test`) with
`node:assert/strict`. Database calls are replaced with `mock.method` test doubles, so
the suite needs no MongoDB. Run: `npm test` (all) or `npm run test:coverage` (with the
70 % line gate). Tests sit in `server/test/`, mirroring `server/src/`.

**Naming and style.** Every test is an `it('does X when Y')` with at least one
assertion; tests do not depend on each other (state is rebuilt in `beforeEach`).

## 1. Black-box design: equivalence partitions and boundaries

| Unit | Input | Partitions (valid / invalid) | Boundary values tested |
|---|---|---|---|
| `calculateOrderTotals` | lines, coupon | valid cart, no coupon / % coupon / capped coupon / 100 % coupon; invalid: empty cart, quantity < 1, price < 0 | subtotal = coupon minimum (accepted) and minimum − 1 (rejected); price 0; quantity 1 |
| `Coupon#assertUsable` | order amount | active / inactive; not expired / expired; under / at limit | expires later today (accepted), usage count = limit − 1 and = limit |
| `createBooking` | start time, mode | start ≥ 1 h ahead and ≤ 90 days; too soon; too far; mode offered / not offered | start just under and just over 1 h; just inside and outside 90 days; trainer offering both modes |
| `placeOrder` | cart | enough stock / not enough / zero stock / unavailable product | buying exactly the remaining stock |
| `membershipEnd` / `addMonths` | start, months | integer ≥ 1; 0, negative, fractional | 31 Jan + 1 month → end of February (leap and non-leap year); year rollover |
| `deriveStatus` | item statuses | all same / mixed / cancelled ignored / no items | single item; empty list |
| `bmi` | weight, height | four categories | values on the category limits (see `calculators.test.js`) |
| `toCsv` / `parseCsv` | rows | plain, quotes, commas, newlines, formula characters | empty list, empty text, missing final newline |
| `validate` middleware | body, query | valid / invalid / missing body | empty object |

## 2. White-box design

Branches and error paths were chosen by reading the code: the `throw` paths in
`order.service.js`, `booking.controller.js`, `subscription.controller.js`,
`error.js` (each Mongoose error mapping) and `auth.js` (missing, bad, stale token,
deactivated user) have tests. `server/test/smoke/modules-load.test.js` imports every
module so that syntax errors and broken imports fail the build.

## 3. Exception tests

`assert.throws` / `assert.rejects` check both the **type** and the **status** (for
example `ApiError` with 409 for overlapping bookings, `PreconditionError` for a negative
price, `PostconditionError` for a discount larger than the subtotal).

## 4. Test-first (red → green → refactor) examples

| # | Feature | RED commit | GREEN commit | REFACTOR commit | Console evidence |
|---|---|---|---|---|---|
| 1 | contract helpers `requires/ensures/invariant` | `5447415` | `ce4b9e5` | `c04a875` | `docs/evidence/tdd-red-contracts.txt`, `tdd-green-contracts.txt` |
| 2 | `calculateOrderTotals` | `9980399` | `cdd82ec` | `7882551` (after RED `f917395` for the postconditions) | `docs/evidence/tdd-red-pricing.txt`, `tdd-green-pricing.txt` |
| 3 | `addMonths` / `membershipEnd` | `839f698` | `4aadec4` | – | commit diffs |

## 5. Coverage target

Gate in CI: **≥ 70 % line coverage** over `server/src` (see `docs/coverage/`). Measured:
431 tests, 83 suites, 75.29 % lines, 93.55 % branches, 64.95 % functions overall; about
90 % for services, models, utils, middleware, validators and config. Controllers are
lower (about 48 %) and are listed as a known gap.

## 6. Not covered

React client (no automated tests), real MongoDB behaviour (doubles are used), real AI
providers (`fetch` is mocked), file uploads end to end.
