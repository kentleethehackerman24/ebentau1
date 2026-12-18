# e-benTAU — 50% Milestone Deliverables

Scope for 50%: the **core marketplace transaction loop must work end-to-end and persist in PostgreSQL**. Advanced modules (refund/dispute, wallet, Safe Map, messaging, tutoring, events, AI assistant) are extras here, not requirements.

## 1. What must be working

| # | Capability | Route |
|---|------------|-------|
| 1 | Register, login, logout | `/register`, `/login` |
| 2 | Pending-approval gate for new accounts | `/pending-approval` |
| 3 | Admin verifies/approves a student account | `/admin/verification` |
| 4 | Marketplace shows real listings + categories | `/marketplace` |
| 5 | Search and category/condition filters | `/marketplace?q=...&category=...` |
| 6 | Listing detail with seller info | `/marketplace/[id]` |
| 7 | Seller creates a product listing with image upload | `/sell/new` |
| 8 | New listing is persisted and visible to admin | `/sell`, `/admin/listings` |
| 9 | Cart / checkout computes subtotal, fee, total | `/cart`, `/checkout` |
| 10 | PayMongo test-mode payment succeeds and returns | PayMongo checkout → `/orders/[id]/success` |
| 11 | Buyer sees order with number and status | `/orders`, `/orders/[id]` |
| 12 | Seller sees the same order and updates status | `/orders` (seller side) |
| 13 | Admin sees the order/payment record and moderates listings | `/admin`, `/admin/orders`, `/admin/listings` |

Persistence check: refresh the page, log out and back in, and confirm the same records still appear.

## 2. Screenshot set (12 shots, one continuous story)

Save into this folder as `01-login.png` … `12-admin-order.png`. Capture the URL bar where possible.

| # | File | Route | Caption |
|---|------|-------|---------|
| 1 | `01-login.png` | `/login` | Authentication entry point |
| 2 | `02-register.png` | `/register` | Student registration with school ID upload |
| 3 | `03-pending.png` | `/pending-approval` | New account blocked until admin approval |
| 4 | `04-admin-verify.png` | `/admin/verification` | Admin approving the new student |
| 5 | `05-marketplace.png` | `/marketplace` | Populated listings and categories from the database |
| 6 | `06-search.png` | `/marketplace` filtered | Search + category filter results |
| 7 | `07-listing.png` | `/marketplace/[id]` | Listing detail with price, stock, seller card |
| 8 | `08-sell-new.png` | `/sell/new` | Seller create-listing form with image preview |
| 9 | `09-admin-listing.png` | `/admin/listings` | New listing visible in admin moderation |
| 10 | `10-checkout.png` | `/checkout` | Order summary with subtotal, fee, total |
| 11 | `11-payment.png` | PayMongo test checkout / `/orders/[id]/success` | Payment succeeds and returns to the system |
| 12 | `12-admin-order.png` | `/admin/orders` or `/orders/[id]` | Same order number visible on buyer, seller, admin |

Optional strong extras: student blocked from `/admin`, form validation error, `npm test` / `npm run build` success, 2–3 minute screen recording of the same flow.

## 3. Technical artifacts already in the repo

Attach or reference these; no new work needed:

- `docs/erd-thesis-combined-gv.pdf` — print-ready ERD
- `docs/erd-thesis-core-gv.png` — core marketplace/payment ERD
- `docs/ebentau-database.sql` — schema + sanitized demo data
- `docs/architecture-thesis.png` — system architecture
- `docs/usecase-thesis-full.png` — use case diagram
- `docs/activity-thesis-full.png` — checkout/payment/meetup activity diagram
- `docs/demo-script.md` — step-by-step flow to follow while capturing

## 4. Capture rules

- Use seeded demo data (`npm run db:seed` on a local database) so no page is empty.
- One account per role: admin, seller, buyer.
- Same order number across buyer, seller, and admin screenshots.
- Hide `.env` values, database URLs, PayMongo keys, and real student data.
- Capture header/sidebar plus content, not cropped fragments.
- Prefer a stable local run over the deployment so no upload/payment error appears.

## 5. Completion table for the report

| Module | Status at 50% | Evidence |
|---|---|---|
| Authentication, roles, verification | Working | Shots 1–4 |
| Marketplace, listings, search | Working | Shots 5–9 |
| Checkout, payment, orders | Working | Shots 10–12 |
| Admin moderation | Working | Shots 4, 9, 12 |
| Database and design docs | Complete | ERD, SQL export, architecture, use case |

Suggested statement:

> At the 50% milestone, e-benTAU implements the core marketplace workflow end-to-end: account registration and admin verification, listing creation and browsing, checkout with computed fees, PayMongo test-mode payment, order tracking, seller order processing, and admin moderation — all persisted in PostgreSQL through Prisma. Design artifacts (ERD, architecture, use case, activity diagrams, SQL export) are complete. Advanced modules are scheduled for the final phase.
