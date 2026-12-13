# Design patterns in FitHub

FitHub is a MERN application (Node.js, Express, MongoDB, React), so the patterns are
expressed with JavaScript modules, functions and classes rather than Java interfaces.
The table lists where each pattern lives; the sections below explain why it was used.

| Category | Pattern | Where | Problem it solves |
|---|---|---|---|
| Creational | Factory Method | `server/src/utils/ApiError.js` (`badRequest`, `notFound`, `conflict` …); `createUploader` in `server/src/middleware/upload.js` | One place decides which status code and default message an error gets; one place builds the two upload middlewares (public images, private receipts) |
| Creational | Singleton | `server/src/config/db.js`, `server/src/config/env.js`, `server/src/utils/lock.js` (the `queues` map), provider key pool in `server/src/services/ai/providers.js` | ES modules are evaluated once, so every importer shares the same connection, configuration and lock table |
| Structural | Facade | `placeOrder()` in `server/src/services/order.service.js` | The controller calls one function; stock reservation, coupon handling, price calculation and rollback stay hidden behind it |
| Structural | Adapter | `server/src/services/ai/providers.js` (`requestGemini`, `openAICompatible`) | Gemini, Groq and OpenRouter have different request/response shapes; each is adapted to one `call()` contract used by `aiClient.generate()` |
| Behavioural | State (transition table) | `ORDER_ITEM_TRANSITIONS` in `server/src/config/constants.js`; `ALLOWED` in `server/src/controllers/booking.controller.js` | Which status changes are legal is data, not a chain of `if` statements |
| Behavioural | Observer | Mongoose hooks `orderSchema.pre('save')` (`server/src/models/Order.js`) and `reviewSchema.post('save')` (`server/src/models/Review.js`); React Query cache invalidation in the client | When an order changes, its status and totals are recomputed automatically; when a review is saved, the trainer's rating is updated without the controller knowing |
| Behavioural | Strategy (provider chain) | `PROVIDERS` list in `server/src/services/ai/aiClient.js` | The next healthy provider/model is chosen at run time (with retries and a circuit breaker) |

## Factory Method – `ApiError`

```js
throw ApiError.notFound('Booking not found');   // 404
throw ApiError.conflict('"Protein" just sold out'); // 409
```

Callers never write a status number. The global error handler
(`server/src/middleware/error.js`) turns any `ApiError` into a JSON response, so adding
a new kind of failure means adding one static method.

## Facade – `placeOrder`

`placeOrder(userId, { items, couponCode, shippingAddress })` is the only function the
order controller needs. Internally it merges duplicate lines, loads products, builds
lines, asks `calculateOrderTotals` for the money, reserves stock with atomic updates
and rolls everything back if a later step fails. Splitting it into small helpers
(commit `d3e39f7`) did not change what callers see – that is the point of a facade.

## Adapter – AI providers

`aiClient.generate()` loops over providers and calls `provider.call({ model, system,
messages, images, json, … })`. The Gemini adapter converts messages with
`toGeminiContents`; the OpenAI-compatible adapter serves Groq and OpenRouter. A new
provider only needs to implement `call`, `models`, and `isEnabled`.

## State – transition tables

```js
ORDER_ITEM_TRANSITIONS = { pending: ['shipped','cancelled'], shipped: ['delivered'], delivered: [], cancelled: [] }
```

`updateOrderStatus` filters the items that may legally make the requested move and
skips the rest. Bookings use the same idea with one table per actor (customer, trainer).

## Observer – Mongoose hooks

`Order.pre('save')` recalculates the order status from its items and removes the
amounts of cancelled items, then asserts the invariant `total = subtotal - discount`.
The controller only calls `order.save()`.

## Why these three (creational, structural, behavioural)

The assignment asks for one pattern from each category. FitHub uses **Factory Method**
(creational), **Facade** (structural) and **State** (behavioural) as the main three;
the others are listed because the code already contains them.
