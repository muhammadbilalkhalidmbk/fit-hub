# FitHub — Fitness Marketplace (MERN)

[![CI](https://github.com/muhammadbilalkhalidmbk/fit-hub/actions/workflows/build.yml/badge.svg)](https://github.com/muhammadbilalkhalidmbk/fit-hub/actions/workflows/build.yml)

FitHub is a fitness marketplace where members buy **one membership for every partner gym**, **book certified personal trainers**, and **shop supplements and equipment** from verified sellers.

Built with **MongoDB, Express, React and Node.js**.

## Team

| Member | Role in the project |
| --- | --- |
| Muhammad Bilal Khalid | _fill in_ |
| Muhammad Hasnain Baloch | _fill in_ |
| Muhammad Hissan Malik | _fill in_ |

Course: SE 321 – Software Construction and Development, Air University Islamabad.
Who wrote what is visible in the commit history and the pull requests.

## Features

| Role | What they can do |
| --- | --- |
| **Visitor** | Browse gyms (search, filter by city), trainers (search, filter by gym / session type, sort by rating or price), the shop (search, categories, sorting, pagination) and membership plans |
| **Member** (customer) | Buy a membership by uploading a payment receipt · book trainer sessions (online or in person) · cancel sessions · review trainers after completed sessions · cart with live stock and price checks · coupons · cash-on-delivery checkout · track and cancel orders |
| **Trainer** | Apply with a profile and photo · confirm, decline, complete or cancel bookings · see earnings and rating · edit their public profile |
| **Seller** | Apply with business details · add, edit, hide and delete products with images · see low-stock alerts · ship, deliver or cancel only *their* items in each order · view revenue |
| **Admin** | Dashboard with KPIs and a 6-month revenue chart · approve or reject membership payments (with receipt viewer) · approve or revoke trainers and sellers · manage gyms, plans, coupons, products and orders · view customer histories · deactivate accounts |

## Tech stack

- **Backend:** Node.js, Express 5, MongoDB with Mongoose, JWT stored in an httpOnly cookie, Zod validation, Multer uploads, Helmet, rate limiting
- **Frontend:** React 19, Vite, React Router, TanStack Query, Tailwind CSS v4, Lucide icons, Sonner toasts

## Project structure

```
├── package.json             # npm workspaces + scripts that run both apps
├── server/
│   ├── .env.example
│   └── src/
│       ├── index.js         # starts the server
│       ├── app.js           # Express app (middleware, routes, static files)
│       ├── config/          # env, database, shared constants
│       ├── models/          # Mongoose schemas (User, Gym, Trainer, Seller, Product,
│       │                    #   Plan, Subscription, Order, Booking, Review, Coupon)
│       ├── validators/      # Zod request schemas
│       ├── middleware/      # auth, validation, uploads, error handling
│       ├── controllers/     # request handlers, one file per resource
│       ├── services/        # checkout logic (stock reservation, coupons)
│       ├── routes/          # Express routers, mounted under /api
│       ├── utils/           # ApiError, tokens, file helpers
│       └── seed/            # demo data + images
└── client/
    └── src/
        ├── main.jsx         # providers (query client, auth, cart, confirm dialog)
        ├── routes.jsx       # all pages and route guards
        ├── lib/             # api client, formatters, constants
        ├── services/        # one file per API resource
        ├── context/         # Auth, Cart, Confirm
        ├── hooks/           # useForm, useApiMutation, useCartDetails, …
        ├── components/
        │   ├── ui/          # Button, Input, Modal, Card, Table, Badge, …
        │   ├── layout/      # Navbar, Footer, dashboard layout, route guards
        │   └── …            # gyms, trainers, products, orders, bookings, plans, coupons, admin
        └── pages/           # public pages + account / trainer / seller / admin dashboards
```

## Getting started

**Requirements:** Node.js 20.19 or newer, and MongoDB (local, or a MongoDB Atlas connection string).

```bash
# 1. Install all dependencies (server + client)
npm install

# 2. Configure the API (optional for local development; defaults work)
cp server/.env.example server/.env

# 3. Load demo data. This clears and refills FitHub's own collections only.
npm run seed

# 4. Start the API (http://localhost:5000) and the React app (http://localhost:5173)
npm run dev
```

Then open **http://localhost:5173**.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@fithub.com | admin123 |
| Member | customer@fithub.com | customer123 |
| Trainer | ahmad@fithub.com | trainer123 |
| Seller | seller@fitstore.com | seller123 |

In development, the login page has one-click buttons for these accounts. Demo coupons: `WELCOME10`, `SAVE20`, `FITCLUB25`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run the API and the client together with hot reload |
| `npm run seed` | Reset the demo data |
| `npm run build` | Build the client for production (`client/dist`) |
| `npm start` | Start the API. With `NODE_ENV=production` it also serves `client/dist` |
| `npm test` | Run the automated server tests (Node's built-in test runner) |
| `npm run test:coverage` | Run the tests, write `server/coverage/lcov.info` and fail below 70% line coverage |
| `npm run coverage:html -w server` | Turn the lcov file into an HTML report at `server/coverage/index.html` |
| `npm run lint` | Run ESLint on the server code (style and bug-prone checks) |
| `npm run metrics` | Print code-quality metrics (long functions, magic numbers, duplicated code, ...) |

## Environment variables (`server/.env`)

| Name | Default | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/fithub` | Database connection |
| `JWT_SECRET` | dev-only value | **Required in production.** Signs login tokens |
| `JWT_EXPIRES_IN` | `7d` | Session length |
| `PORT` | `5000` | API port |
| `APP_TIMEZONE` | `Asia/Karachi` | Decides when a new day starts (check-ins, food logs, daily limits) |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin in development |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn`, `error` or `silent` |

## How key flows work

- **Memberships:** the member sends money by JazzCash, Easypaisa or bank transfer, then uploads the receipt and transaction ID. An admin reviews it. Approval activates the membership; if the member renews early, the new period starts when the current one ends. Receipts are private and served only to the owner and admins. *Set your real payment accounts in `client/src/lib/constants.js` (`PAYMENT_METHODS`).*
- **Orders:** prices and stock always come from the database. Stock is reserved atomically and rolled back if anything fails, so it can never go negative. Each item has its own status, so multi-seller orders are fulfilled independently. Cancelled items go back into stock.
- **Bookings:** a booking requires an active membership. The session must start at least 1 hour and at most 90 days ahead, and it can't overlap the trainer's other sessions. The session type must match what the trainer offers. Members can review a trainer once per completed session, and trainer ratings are computed from these real reviews.

## AI Fitness Coach

| Who | What they get |
| --- | --- |
| Everyone (`/coach`) | BMI, BMR, TDEE and calorie/macro calculator (pure maths, no AI) |
| Logged-in non-members | General fitness Q&A chat (15 AI requests/day) |
| Active members (`/account/coach`) | Personal coach chat with saved conversations, fitness profile, 7-day diet planner, workout planner with completion tracking, food photo scanner (USDA-matched), calorie/macro/water tracker, private progress photos with AI observations, daily check-ins and weekly reports (100 AI requests/day) |

- **Membership is checked on the server** for every premium request (`Subscription.findCurrent`); the UI only mirrors it.
- **Providers:** Gemini → Groq → OpenRouter, with per-model fallback, Gemini key rotation (`GEMINI_API_KEY` can list several keys; a key that hits its limit rests for the time Google asks for, and the next key is used), timeouts, retries, a circuit breaker and usage logging (`AIUsageLog`). Image requests only go to vision models. OpenRouter only uses `:free` models unless `OPENROUTER_ALLOW_PAID=true`, and has a daily cap. Admins see provider health at `/admin/ai`.
- **Safety:** fitness-only topic guard, prompt-injection filtering, user data passed to the model as data (never instructions), no diagnoses or medication advice, no body-fat estimates from photos.
- **Nutrition data:** USDA FoodData Central (search and photo matching) and Open Food Facts (barcodes). Photo-based values are always labelled as estimates.
- **Privacy:** food photos are analysed in memory and never stored; progress photos are private (owner-only endpoint) and deleted with their record. Every AI record is scoped to the logged-in user.
- A background job creates one daily check-in per active member (no duplicates).

Set the AI keys in `server/.env` (see `.env.example`). Without them the rest of the app works normally and AI features report that the coach is unavailable.

## API overview

All endpoints live under `/api`. Errors are returned as `{ message, errors? }`, where `errors` maps field names to messages.

| Resource | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `/auth/register/trainer`, `/auth/register/seller`, `/auth/login`, `/auth/logout` · `GET/PATCH /auth/me` · `PATCH /auth/password` |
| Gyms | `GET /gyms`, `/gyms/cities`, `/gyms/:id` · admin: `POST`, `PATCH /:id`, `DELETE /:id` |
| Trainers | `GET /trainers`, `/trainers/:id` · trainer: `PATCH /trainers/me` · admin: `PATCH /:id/approval`, `DELETE /:id` |
| Products | `GET /products`, `/products/:id` · seller: `GET /products/mine`, `POST` · seller/admin: `PATCH /:id`, `DELETE /:id` |
| Sellers | seller: `GET /sellers/me/stats`, `PATCH /sellers/me` · admin: `GET /sellers`, `PATCH /:id/approval` |
| Plans | `GET /plans`, `/plans/:id` · admin: `POST`, `PATCH /:id`, `DELETE /:id` |
| Subscriptions | member: `POST /subscriptions`, `GET /subscriptions/mine` · `GET /:id/receipt` · admin: `GET /subscriptions`, `PATCH /:id/approve`, `PATCH /:id/reject` |
| Orders | member: `POST /orders`, `GET /orders/mine`, `PATCH /:id/cancel` · seller: `GET /orders/seller` · admin: `GET /orders` · seller/admin: `PATCH /:id/status` |
| Bookings | member: `POST /bookings`, `GET /bookings/mine`, `POST /:id/review` · trainer: `GET /bookings/trainer` · `PATCH /:id/status` |
| Coupons | member: `POST /coupons/validate` · admin: `GET`, `POST`, `PATCH /:id`, `DELETE /:id` |
| Admin | `GET /admin/stats`, `/admin/customers`, `/admin/customers/:id`, `/admin/export/orders` (CSV download) · `PATCH /admin/users/:id/status` |

## Testing, quality and releases

- **Tests:** `server/test/` mirrors `server/src/`. They cover validation boundaries, business rules (orders, bookings, memberships, coupons), middleware, the AI provider fallback and the order CSV export. Database calls are replaced by test doubles, so no MongoDB is needed.
- **Design by contract:** `server/src/utils/contracts.js` provides `requires`, `ensures` and `invariant`; they guard order totals, coupon discounts and membership dates.
- **Logging:** `server/src/utils/logger.js` (levels debug/info/warn/error). Application code does not call `console.*` directly.
- **CI:** `.github/workflows/build.yml` installs, tests (with the coverage gate), measures code metrics and builds the client on every push and pull request.
- **Releases:** pushing a tag such as `v1.0.0` builds `fithub-1.0.0.tar.gz` and publishes it as a GitHub Release (notes live in `docs/releases/`). Fixes only go into `release/1.0.0`.
- **Evidence for the assignment:** `docs/quality/` (before/after metrics) and `docs/evidence/` (red/green test runs).

## Data and persistence

Application data is stored in **MongoDB** (collections for users, gyms, trainers, plans,
subscriptions, products, orders, bookings, reviews, coupons and the AI coach data), so it
survives a restart. Uploaded images and payment receipts are stored as files under
`server/uploads/` (receipts are private). The admin can export all orders as a **CSV**
file (`GET /api/admin/export/orders`): one header line, one line per order, RFC 4180
quoting, UTF-8. Seed data comes from `server/src/seed/seed.js`.

## Documentation

| Topic | File |
| --- | --- |
| Design patterns | `docs/patterns.md` |
| Pre/postconditions and invariants | `docs/specifications.md` |
| Errors and logging | `docs/error-handling.md` |
| Concurrency | `docs/concurrency.md` |
| Test plan, coverage | `docs/test-plan.md`, `docs/coverage/` |
| Defect log | `docs/defects.md` |
| Static analysis and refactoring | `docs/quality/`, `docs/refactoring-report.md` |
| User guide | `docs/user-guide.md` |
| Release notes and changes | `docs/releases/v1.0.0.md`, `CHANGELOG.md` |
| Final report | `docs/final-report.pdf` |

## License

MIT, see [LICENSE](LICENSE).
