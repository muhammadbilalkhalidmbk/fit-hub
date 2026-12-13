# Concurrency and thread safety

Node.js runs JavaScript on one thread, but requests overlap whenever code waits for
the database (`await`). Two requests can therefore interleave between a "check" and the
following "write". FitHub has three places where that would be a bug.

## 1. Double booking a trainer

**Race (without protection).** Request A and request B ask for the same hour. Both run
"is the slot free?" and both see "yes" before either has saved. Both bookings are created.

**Protection.** `createIfSlotFree` (`server/src/controllers/booking.controller.js`) runs
the check and the insert inside `withLock('trainer:<id>', …)`
(`server/src/utils/lock.js`). `withLock` keeps a promise chain per key, so the second
request starts only after the first has finished. Different trainers do not block each other.

**Limit.** The lock lives in memory, so it covers one server process. With several
instances a database-level unique constraint would be needed (listed under known issues).

## 2. Overselling stock and coupons

`reserveStock` and `reserveCouponUse` (`server/src/services/order.service.js`) use one
atomic conditional update instead of "read, then write":

```js
Product.updateOne({ _id, stock: { $gte: quantity } }, { $inc: { stock: -quantity } })
```

If `modifiedCount === 0`, someone else took the last items and the order fails with a
409. MongoDB applies each update atomically, so stock cannot become negative. If a later
step fails, `restock` and `releaseCoupon` give everything back.

## 3. One pending membership request per customer

`createSubscription` runs inside `withLock('subscription:<userId>', …)` so two quick
clicks cannot create two pending requests.

## Other tools used

- `optimisticConcurrency: true` on `Order`, `Booking` and `Subscription` schemas: a stale
  save raises `VersionError`, which the error handler reports as 409.
- A background job (`server/src/services/ai/scheduler.js`) runs every hour with
  `setInterval` and `timer.unref()` so it never keeps the process alive.
- `Promise.all` in `restock` runs independent updates at the same time.

## How it is tested

`server/test/utils/lock.test.js` starts overlapping tasks with the same key and checks
that they run in order, that different keys run in parallel, and that a failing task does
not block the next one. `server/test/services/order.service.test.js` simulates the
"sold out between check and reserve" case and checks the rollback.
