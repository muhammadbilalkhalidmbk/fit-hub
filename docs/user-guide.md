# FitHub – user guide (one page)

**Open the app:** http://localhost:5173 in development, or http://localhost:5000 when the
release package runs with `NODE_ENV=production`. Demo accounts (after `npm run seed`):
admin `admin@fithub.com` / `admin123`, member `customer@fithub.com` / `customer123`,
trainer `ahmad@fithub.com` / `trainer123`, seller `seller@fitstore.com` / `seller123`.

## Everyone (no login)
Browse **Gyms** (search, filter by city), **Trainers** (filter by gym or session type, sort by rating or price), the **Shop** and the **Membership** plans.

## Member
1. **Register / log in** from the top bar.
2. **Buy a membership:** Membership → choose a plan → pay by JazzCash, Easypaisa or bank transfer → upload the receipt and transaction ID. An admin approves it; you see the status under *My account → Membership*.
3. **Book a trainer** (needs an active membership): Trainers → pick a trainer → choose date, time and mode (online or in person). Sessions must start at least 1 hour and at most 90 days ahead and cannot overlap the trainer's other sessions. Cancel from *My account → Bookings*; after a completed session, leave a review.
4. **Shop:** add products to the cart, enter a coupon (for example `WELCOME10`), enter the shipping address and place the order (cash on delivery). Track or cancel it under *My account → Orders* until an item has shipped.
5. **AI coach** (members get the full coach): set your fitness profile, then use the diet plan, workout plan, food scan, progress photos, daily check-ins, weekly reports and chat.

## Trainer
After admin approval: *Trainer → Bookings* – confirm or decline requests, mark sessions completed once they have started; edit your profile and rates.

## Seller
After admin approval: *Seller → Products* – add, edit or remove products with an image and stock; *Seller → Orders* – ship or cancel the items that belong to you.

## Admin
Dashboard with KPIs and the revenue chart; approve or reject membership receipts; approve trainers and sellers; manage gyms, plans, coupons, products and orders; view customers; **export all orders as CSV** by opening `/api/admin/export/orders` in the browser while logged in as admin (there is no button for it in the interface yet).

## Problems
- "Please log in" – your session expired; log in again.
- "just sold out" – someone bought the last items; update the cart.
- Nothing loads – check that MongoDB is running and that the API prints "API running".
