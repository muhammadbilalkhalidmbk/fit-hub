# Specifications: preconditions, postconditions and invariants

Contracts are written as code in `server/src/utils/contracts.js`:

- `requires(condition, message)` throws `PreconditionError` (the **caller** broke the rule)
- `ensures(condition, message)` throws `PostconditionError` (the **method** broke its promise)
- `invariant(condition, message)` throws `InvariantError` (a rule about the data broke)

All three extend `ContractViolationError`. A broken contract is a programming error, so
the global error handler reports it as a 500 and the logger records it. It is different
from `ApiError`, which reports a mistake by the user (400, 404, 409 …).

## 1. `calculateOrderTotals(lines, coupon)` – `server/src/services/pricing.js`

| | |
|---|---|
| Preconditions | `lines.length > 0`; every `quantity >= 1`; every `price >= 0` |
| Postconditions | `0 <= discount <= subtotal`; `total === subtotal - discount` and `total >= 0` |
| Tests | `server/test/services/pricing.test.js` |

## 2. `Coupon#calculateDiscount(orderAmount)` – `server/src/models/Coupon.js`

| | |
|---|---|
| Precondition | `orderAmount >= 0` |
| Postcondition | `0 <= discount <= orderAmount` (also capped by `maxDiscountAmount` when set) |
| Tests | `server/test/models/Coupon.test.js` |

## 3. `membershipEnd(start, months)` – `server/src/utils/dates.js`

| | |
|---|---|
| Precondition | `months` is an integer `>= 1` |
| Postcondition | the end date is strictly after the start date |
| Tests | `server/test/utils/dates.test.js` (including 31 January + 1 month = end of February) |

## 4. Order invariant – `removeCancelledAmounts(order)` in `server/src/models/Order.js`

| | |
|---|---|
| Invariant | `order.discount >= 0` and `order.total === order.subtotal - order.discount` after every save |
| Precondition | discount is not negative before cancelled amounts are removed |
| Tests | `server/test/models/Order.test.js` |

## Class/data invariants outside the contract helpers

| Rule | Where it is enforced |
|---|---|
| Product stock never goes below zero | atomic update `{ stock: { $gte: quantity } }` in `reserveStock` (`order.service.js`) |
| A coupon is never used more often than `usageLimit` | conditional update in `reserveCouponUse` |
| Two bookings of one trainer never overlap | `createIfSlotFree` in `booking.controller.js` under `withLock` |
| An item only moves along `ORDER_ITEM_TRANSITIONS` | `updateOrderStatus` in `order.controller.js` |
