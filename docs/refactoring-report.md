# Refactoring report

**Method.** Before touching code, the full test suite had to pass. Each refactoring is
its own commit, and the tests were re-run after it. Where a function had no tests,
characterisation tests were added first (e.g. `1abd559` before the weekly-report refactor).
Measurements: the dependency-free script `tools/metrics.mjs` and ESLint
(`eslint.config.mjs`); outputs are in `docs/quality/`.

## Before / after

| Measure | Before | After |
|---|---|---|
| Functions longer than 30 lines (own script) | 19 | 16 |
| Longest function | 80 lines (`placeOrder`) | 54 lines (`scanFood`) |
| Empty catch handlers | 5 | 0 |
| `console.*` calls | 11 | 0 (own script) |
| Duplicated regions (≥ 4 lines) | 8 | 7 |
| Magic numbers (own script) | 218 | 196 |
| ESLint warnings (`docs/quality/eslint-*.txt`) | 52 | 38 |
| Tests | 0 | 431, 75.29 % line coverage |

The manual names Checkstyle, PMD and SpotBugs, which analyse Java. ESLint is the JavaScript
equivalent of Checkstyle/PMD style checks; SpotBugs has no direct counterpart, so the
custom script covers the "bug-prone" checks (empty catch, unused imports).

## Smell 1 – Long method: `placeOrder` (`server/src/services/order.service.js`) – commit `d3e39f7`

**Problem.** 80 lines doing six things: merge cart, load products, check stock, price,
reserve and roll back.
**Technique.** Extract Method.

Before:
```js
export async function placeOrder(userId, { items, couponCode, shippingAddress }) {
  const quantities = mergeQuantities(items);
  const products = await Product.find({ ... });
  if (products.length !== quantities.size) { throw ApiError.badRequest('Some items …'); }
  const lines = products.map((product) => { /* stock check + line */ });
  const subtotal = lines.reduce(...);
  let coupon = null; let discount = 0;
  if (couponCode) { coupon = await Coupon.findOne(...); /* … */ }
  const reserved = [];
  try { for (const line of lines) { /* atomic update */ } /* … */ } catch (err) { /* rollback */ }
}
```

After:
```js
const quantities = mergeQuantities(items);
const lines = buildLines(await loadOrderableProducts(quantities), quantities);
const coupon = couponCode ? await findCoupon(couponCode) : null;
const { subtotal, discount, total } = calculateOrderTotals(lines, coupon);
// reserveStock(lines, reserved); reserveCouponUse(coupon); rollback in catch
```
Result: longest function 80 → 54 lines; every helper has its own test.

## Smell 2 – Duplicated code: cancellation in two controllers – commit `4e8e286`

**Problem.** `cancelMyOrder` and `updateOrderStatus` both restocked items and gave the
coupon back, with slightly different code.
**Technique.** Extract Method (`settleCancellation`) and move it to the service.

Before:
```js
await restock(order.items);
if (order.couponCode) await Coupon.updateOne({ code: order.couponCode }, { $inc: { usedCount: -1 } });
```
After:
```js
await settleCancellation(order, order.items);
```

## Smell 3 – Conditional chain: BMI category – commit `14152f7`

**Technique.** Replace conditional with a lookup table.

Before:
```js
let category = 'Healthy weight';
if (value < 18.5) category = 'Underweight';
else if (value >= 30) category = 'Obese';
else if (value >= 25) category = 'Overweight';
```
After:
```js
const BMI_CATEGORIES = [{ below: 18.5, label: 'Underweight' }, { below: 25, label: 'Healthy weight' },
                        { below: 30, label: 'Overweight' }, { below: Infinity, label: 'Obese' }];
const { label } = BMI_CATEGORIES.find((c) => value < c.below);
```

## Smell 4 – Magic numbers: calorie formulas – commit `2e3852a`

**Technique.** Replace magic number with named constant.

Before: `10 * weightKg + 6.25 * heightCm - 5 * age + 5` (and similar literals).
After: `BMR_WEIGHT_FACTOR`, `BMR_HEIGHT_FACTOR`, `BMR_AGE_FACTOR`, `MIN_CALORIES`,
`CALORIE_ADJUSTMENT`, `PROTEIN_GRAMS_PER_KG` documented in `calculators.js`.

## Further refactorings (each a separate commit)

| Commit | Smell | Technique |
|---|---|---|
| `1c56c19` | `startOfToday()` duplicated | Move method to `utils/dates.js` |
| `12e0054` | 48-line `createBooking` | Extract Method (`findBookableTrainer`, `assertBookableTime`, `assertModeOffered`, `createIfSlotFree`) |
| `cade23a` | complex `parseCsv` state machine | Extract helpers `endCell` / `endRow` |
| `182db16` | Gemini request mixed with message conversion | Extract `toGeminiContents` |
| `2515c5c` | 69-line `buildWeeklyStats` | Extract Method into `weeklyStats.js` (tests `1abd559`, `4975e8e`) |

## Remaining smells

Still long: `scanFood` (54 lines), `chat`, `getStats`, `submitCheckin` (see
`docs/quality/metrics-after.txt`). ESLint still reports complexity warnings for
`parseCsv` and `buildFollowUpPrompt`. They were not changed because they have no
characterisation tests yet.
