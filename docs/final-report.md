---
title: "FitHub – Final Project Report"
subtitle: "SE 321 Software Construction and Development, Fall 2026, Air University Islamabad"
author: "Muhammad Bilal Khalid, Muhammad Hasnain Baloch, Muhammad Hissan Malik (BSSE-V-A; 243408, 242259, 233119)"
date: "December 2026"
---

# 1. Introduction

FitHub is a fitness marketplace. Members buy one membership that works at every partner gym, book certified personal trainers, and shop for supplements and equipment from verified sellers. Admins approve payments, trainers and sellers; sellers manage their products; trainers manage bookings. An AI fitness coach (diet and workout plans, food scanning, check-ins, weekly reports) is available to members.

The project is a MERN application: MongoDB, Express 5 and Node.js 22 on the server, React 19 with Vite, TanStack Query and Tailwind on the client. The instructor allowed the team to use any language, so we used JavaScript instead of the Java suggested in the project manual. Every Java-specific requirement therefore has a JavaScript counterpart (see the table below). The repository is public: `github.com/muhammadbilalkhalidmbk/fit-hub`.

| Manual (Java) | What we used |
|---|---|
| Swing GUI with MVC | React client; Express routes/controllers/models on the server |
| JUnit 4, JaCoCo | Node built-in test runner (`node:test`), Node coverage with an HTML report |
| Checkstyle, PMD, SpotBugs | ESLint and our own metrics script (`tools/metrics.mjs`) |
| `java.util.logging` | Levelled logger (`server/src/utils/logger.js`) |
| Javadoc | JSDoc comments in the source |
| Maven/Gradle, executable JAR | npm scripts; release package `fithub-1.0.0.tar.gz` |

# 2. Design and construction (Phase A)

**Requirements.** The must-have user stories were built first (table below); should-have stories followed.

| Priority | Story |
|---|---|
| Must | A visitor browses gyms, trainers, the shop and plans |
| Must | A member registers, logs in and buys a membership by uploading a payment receipt |
| Must | An admin approves or rejects membership payments |
| Must | A member with an active membership books a trainer session without overlaps |
| Must | A member orders products with stock checks, a coupon and cash on delivery |
| Should | Sellers manage products and ship their own order items; trainers confirm and complete sessions |
| Should | The AI coach: profile, diet and workout plans, food scan, check-ins, weekly reports |
| Could | Admin CSV export of orders, dashboard KPIs |

**Architecture.** Requests go through routes, validation middleware (Zod), controllers, services and Mongoose models. One global error handler turns every error into a JSON response. Business rules that matter (pricing, stock, bookings) live in services and models so that they can be tested without HTTP or a database.

![Layers of the server and where the patterns sit.](fig/architecture.png){width=4.2in}

**Security.** Passwords are hashed with bcrypt; login uses a JWT in an HTTP-only, same-site cookie; `helmet` sets security headers; login and AI endpoints are rate limited; uploads accept only JPG, PNG and WEBP up to 5 MB under random file names; payment receipts are served only to their owner and admins.

**Patterns** (`docs/patterns.md`). *Factory Method*: `ApiError.notFound(...)`, `ApiError.conflict(...)` create errors with the right status. *Facade*: `placeOrder()` hides price calculation, stock reservation, coupon handling and rollback behind one call. *State*: the allowed status changes of order items and bookings are tables (`ORDER_ITEM_TRANSITIONS`, `ALLOWED`), not chains of `if`. The code also contains an *Adapter* (one `call()` contract for the Gemini, Groq and OpenRouter AI providers), *Observer* (Mongoose `pre('save')` and `post('save')` hooks recompute order status and trainer ratings) and *Singleton* (ES modules such as the database connection and the lock table are loaded once).

**Contracts** (`docs/specifications.md`). `requires`, `ensures` and `invariant` throw dedicated errors when a rule is broken. They guard `calculateOrderTotals` (at least one line, quantity at least 1, price not negative; discount between 0 and the subtotal; `total = subtotal − discount`), `Coupon.calculateDiscount`, `membershipEnd` (months is an integer at least 1; the end is after the start) and the order invariant after cancellations.

A contract in code (`server/src/services/pricing.js`):

```js
export function calculateOrderTotals(lines, coupon = null) {
  assertValidLines(lines);   // requires: lines.length > 0, quantity >= 1, price >= 0
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  let discount = 0;
  if (coupon) {
    coupon.assertUsable(subtotal);
    discount = coupon.calculateDiscount(subtotal);
  }
  const total = subtotal - discount;
  ensures(discount >= 0 && discount <= subtotal, 'discount must be 0..subtotal');
  ensures(total === subtotal - discount && total >= 0, 'total = subtotal - discount');
  return { subtotal, discount, total };
}
```

**Errors and logging** (`docs/error-handling.md`). `ApiError` reports user mistakes, `ProviderError` an AI provider failure, and `PreconditionError`, `PostconditionError`, `InvariantError` programming errors. Earlier code had five catch blocks that swallowed errors; each now logs. The logger has four levels (debug, info, warn, error), the counterpart of FINE, INFO, WARNING and SEVERE, selected with `LOG_LEVEL`.

**Persistence.** Data lives in MongoDB and survives a restart; admins can export all orders as CSV (`server/src/utils/csv.js`, RFC 4180 quoting, formula characters neutralised).

**Concurrency** (`docs/concurrency.md`). Node handles requests concurrently whenever code awaits the database, so a "check, then write" sequence can be interleaved. Two requests for the same trainer and hour could both see a free slot. `withLock(key, task)` keeps a promise chain per key, so booking a slot is serialised per trainer while different trainers run in parallel. Stock and coupon usage use one atomic conditional update (`{ stock: { $gte: quantity } }`), so stock cannot go negative; failed orders restock and release the coupon. Known limit: the lock is in memory and covers one server process.

The lock itself is twenty lines (`server/src/utils/lock.js`):

```js
export async function withLock(key, task) {
  const previous = queues.get(key) ?? Promise.resolve();
  const current = previous.catch((e) => log.debug('earlier task failed', e.message)).then(task);
  queues.set(key, current);
  try {
    return await current;
  } finally {
    if (queues.get(key) === current) queues.delete(key);
  }
}
```

# 3. Testing (Phase B)

**Plan** (`docs/test-plan.md`). Black-box tests use equivalence partitions and boundary values, for example a coupon minimum exactly met and one rupee short, a booking start just under and just over one hour ahead, and 31 January plus one month. White-box tests cover the error paths of services, middleware and controllers. Exceptions are checked for both type and status. Tests are independent, named by behaviour, and contain assertions. Database calls are replaced with `mock.method`, so the suite needs no MongoDB.

A boundary test and a race test from the suite:

```js
it('rejects a start time less than one hour away, but accepts one just beyond', async () => {
  stubBookingWorld();
  const soon = new Date(Date.now() + HOUR - 60_000);
  const ok = new Date(Date.now() + HOUR + 60_000);
  await assert.rejects(create({ sessionDate: soon }), /at least 1 hour/);
  await assert.doesNotReject(create({ sessionDate: ok }));
});
// lock.test.js: two identical requests race; only one may create the row
const results = await Promise.allSettled([createOnce(), createOnce()]);
assert.equal(created.length, 1);
```

| Area | Test files | What they cover |
|---|---|---|
| Services | pricing, order.service, reports, calculators, guard, weeklyStats, AI client and providers | money rules, stock and coupon rollback, AI fallback and circuit breaker |
| Models | Coupon, Order, User | validation, derived status, invariants, password hashing |
| Controllers | auth, booking, order, product, subscription, weekly report | business rules and permissions |
| Middleware, validators, utils | auth, roles, validate, error handler, lock, logger, CSV, dates, tokens | cross-cutting behaviour |
| Smoke | modules-load | every module imports without errors |

**Test-first evidence.** Three features were built red, green, refactor (table below); the failing and passing console output is in `docs/evidence/`.

| Feature | RED | GREEN | REFACTOR |
|---|---|---|---|
| Contract helpers | `5447415` | `ce4b9e5` | `c04a875` |
| `calculateOrderTotals` | `9980399` | `cdd82ec` | `7882551` |
| `addMonths`, `membershipEnd` | `839f698` | `4aadec4` | – |

**Coverage.** 431 tests in 83 suites pass. Overall line coverage is 75.29 % (branches 93.55 %, functions 64.95 %); services, models, utils, middleware, validators and config are at about 90 %. CI fails below 70 % line coverage. The HTML report is `docs/quality/coverage-report.html` and its PDF export is `docs/coverage/coverage-report.pdf`. Controllers are weaker (about 48 %) and the React client has no tests; both are recorded as open defects (D-08, D-09 in `docs/defects.md`).

**Defects.** `docs/defects.md` lists ten entries with severity and status. Six are fixed, for example swallowed errors (D-01), the missing order-total invariant (D-02) and wrong test count in the release notes (D-05). Four are open and also listed as known issues.

![First two pages of the coverage report (`docs/coverage/coverage-report.pdf`): 75.29 % of 5136 lines.](fig/coverage-1.png){width=3.4in}

# 4. Refactoring and quality (Phase C)

Before refactoring the tests had to pass; where a function had no tests, characterisation tests were written first. Each refactoring is a separate commit (`docs/refactoring-report.md` has before/after code).

| Measure | Before | After |
|---|---|---|
| Functions longer than 30 lines | 19 | 16 |
| Longest function | 80 lines (`placeOrder`) | 54 lines |
| Empty catch handlers | 5 | 0 |
| `console.*` calls | 11 | 0 |
| Duplicated regions | 8 | 7 |
| ESLint warnings | 52 | 38 |

The main refactorings: *Extract Method* on `placeOrder` (80 lines to small tested steps), `createBooking` and `buildWeeklyStats`; *Extract Method* to remove duplicated cancellation code (`settleCancellation`); *Replace conditional with lookup table* for BMI categories; *Replace magic numbers with named constants* in the calorie formulas. Some long functions remain (`scanFood`, `chat`, `getStats`); they have no characterisation tests yet and were left alone.

# 5. Continuous integration and release (Phase D)

`.github/workflows/build.yml` runs on every push and pull request: install, tests with the 70 % coverage gate, HTML coverage report, code metrics and the client build. Run #1 on `main` passed, and the README shows the status badge. Bug-fix-only work goes on `release/1.0.0`, which has a GitHub ruleset that blocks deletion and force pushes and requires a pull request and the status check "Build, test and measure". Pushing the tag `v1.0.0` ran the release job, which built `fithub-1.0.0.tar.gz` and published the GitHub Release with the notes from `docs/releases/v1.0.0.md` (features, fixes, known issues, run instructions). `CHANGELOG.md` records the version history.

![GitHub Actions: the first workflow run on `main` (run #1, green).](fig/ci-run.png){width=5.4in}

![GitHub Actions: the workflow run for the tag `v1.0.0`; both jobs, "Build, test and measure" and "Publish GitHub Release", passed.](fig/release-run.png){width=5.4in}

**Run on another computer.** The release package was downloaded and run on a second computer (Windows, Node 24, npm 11): `npm install --omit=dev` installed 122 packages with no vulnerabilities, the server printed "MongoDB connected" and "API running on http://localhost:5000 (production)", and the home page and member dashboard loaded. This tarball plays the role of the executable JAR in the manual.

![Second computer: `npm install --omit=dev` in the unpacked release (122 packages, 0 vulnerabilities).](fig/second-pc-install.jpg){width=4.6in}

![Second computer: the application served from the release package at `localhost:5000`.](fig/second-pc-home.jpg){width=5.0in}

# 6. Documentation and demo (Phase E)

The README (description, features, setup, scripts, environment, team, data format, badge), the one-page user guide (`docs/user-guide.md`), the design documents in `docs/` and this report make up the documentation. JSDoc comments describe the public functions. The demo (10 to 12 minutes) follows one member's path: register, buy a membership (admin approves), book a trainer, order products with a coupon, then the admin dashboard, the CI run and the release.

# 7. Team work and Git process

The team has three members. The first part of the history (project import, tests, refactorings, CI and release preparation) was committed from one local session, so many early commits share one author name, and the first pushes went directly to `main`. From the documentation phase on, each member works on a feature branch under their own account and opens a pull request that another member reviews before it is merged; the pull-request history on GitHub shows who did what. [Update this paragraph before submission so it matches what actually happened.]

| Member | Work |
|---|---|
| Muhammad Bilal Khalid | _fill in (branches, PRs, reviews)_ |
| Muhammad Hasnain Baloch | _fill in_ |
| Muhammad Hissan Malik | _fill in_ |

# 8. Lessons and limitations

Writing the tests first showed how much easier code is to change when the rules are small and pure. Contracts made bugs fail close to their cause. The biggest limits are: in-memory locking (one process), thin controller tests, no client tests, image files stored on disk, and no CSV button in the interface. Next steps are a database-level unique constraint for bookings, controller and component tests, and removing the remaining long functions.
