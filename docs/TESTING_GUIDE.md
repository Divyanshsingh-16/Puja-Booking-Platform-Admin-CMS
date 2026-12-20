# Testing Guide

## Commands

```bash
npm run typecheck        # all workspaces
npm run lint             # backend + frontend ESLint
npm test                 # backend (Vitest) + frontend (Vitest/RTL)
npm run test:e2e         # Playwright (frontend workspace)
npm run build            # production builds
```

Individual suites:

```bash
npm test -w @pandit/backend
npm test -w @pandit/frontend
cd frontend && npx playwright test
```

## Current results (verified)

| Suite | Files | Tests | Result |
| --- | --- | --- | --- |
| Backend unit + API (Vitest/Supertest) | 13 | 96 | ✅ passing |
| Frontend unit (Vitest + React Testing Library) | 4 | 13 | ✅ passing |
| End-to-end (Playwright, Chromium) | 3 | 12 | ✅ passing |
| Backend typecheck / lint / build | - | - | ✅ |
| Frontend typecheck / lint / production build | - | - | ✅ |

The numbers reflect the latest run in this development environment.

## Backend tests

Prerequisites: a running MongoDB (the suite uses `mongodb://127.0.0.1:27017/pandit_platform_test`, overridable via `MONGODB_URI`). The test database is dropped before and after the suite - never point it at production.

`backend/tests/setup.ts` sets `NODE_ENV=test`, connects Mongoose, disables auto-indexing, drops the DB, syncs indexes and clears collections between tests. Rate limiters are skipped in tests; external providers are never called.

Covered areas:

- **Pricing** - advance/full calculations, coupon caps and minimums, negative input guards, rupee→paise.
- **Localization** - fallback and completeness helpers.
- **Auth API** - registration, weak password rejection, duplicate email, login, wrong password, admin scope, `/me` protection, refresh rotation + revocation, password reset (dev token), generic unknown-email response.
- **Puja API** - published-only public listing, search/category filters, slug detail, draft 404, admin CRUD + archive, invalid category, RBAC rejection, anonymous rejection.
- **Muhurat calendar** - create date/slot → public calendar, duplicate date conflict, unpublished hidden, blocked date unavailable, bulk import, permission checks, query validation.
- **Booking engine** - reservation counters, coupon usage, unsupported puja, unavailable/past dates, slot-full, **concurrent double-booking prevention**, guest lookup isolation, cancellation request history, status transition rules and capacity release, validation errors.
- **Permissions matrix** - shared role map plus API enforcement for booking/content/finance roles and super admin.
- **Uploads & IDs** - magic-byte validation (real PNG/JPEG/WebM accepted, disguised scripts rejected), oversized/unsupported uploads return a clear 400, booking ID format and 500-sample uniqueness.
- **Security hardening** - production refuses default/short/equal JWT secrets; known-answer HMAC tests for Razorpay payment and webhook signatures; CORS does not reflect unknown origins; Helmet headers present and `x-powered-by` hidden; tokens for soft-deleted accounts are rejected.
- **CMS safety** - `javascript:` URLs rejected for menus, announcements, map/social links and media; admins cannot set the `isVerified` flag on testimonials; public testimonials never expose booking/admin references; coupon and testimonial edit/delete regression coverage.
- **Payments & refunds** - receipt HTML is escaped, receipt access is limited to admins/owners, payment-order ownership is checked by phone, unknown orders 404, invalid signatures 400, refund approval/processing guards.
- **Webhook idempotency** - captured-payment webhooks apply exactly once (duplicate event IDs are acknowledged without re-applying), and a processed refund webhook releases booking capacity exactly once.

## Frontend tests

- **Markdown renderer** - headings/list anchors, raw HTML never rendered, inline formatting/links.
- **MonthCalendar** - month/weekday rendering, day selection, fully-booked accessible label, month navigation.
- **FAQAccordion** - empty rendering, expand/collapse behavior.
- **Booking utilities** - translated status labels with fallback, badge variants.

## End-to-end tests (Playwright)

The config in `frontend/playwright.config.ts` starts the API and frontend if needed (or reuses running servers).

```bash
# with the API (4100 in this dev machine) and frontend (3000) already running:
cd frontend
E2E_NO_SERVERS=1 \
E2E_ADMIN_EMAIL=<seeded-admin-email> \
E2E_ADMIN_PASSWORD=<seeded-admin-password> \
npx playwright test
```

Specs:

1. **public.spec.ts** - home hero/nav/footer, Hindi language switch, dark-theme toggle, puja listing → detail, Muhurat page, localized 404.
2. **admin.spec.ts** - anonymous `/admin` redirect to sign-in, anonymous API 401, invalid credentials error, client-side validation, and switching the admin interface between English and Hindi.
3. **booking.spec.ts** - the full journey: creates an isolated puja + Muhurat date + slot through the admin API, drives the five-step wizard (select puja → date/slot → devotee form → terms → submit), asserts a `PJ-YYYY-XXXXXX` booking ID, verifies the guest lookup, then cancels the booking as cleanup. It is skipped unless `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` are set.

> E2E runs against the development database and creates records. Use a dedicated database (separate `MONGODB_URI` + API port) for CI. The dev servers must be started with that DB and the admin seeded there.

## Type & lint checks

```bash
npm run typecheck
npm run lint
```

## What still requires real credentials or manual verification

These are deliberately **not claimed as tested**:

| Area | Why | How to verify |
| --- | --- | --- |
| Razorpay live checkout | Needs real/test API keys and a browser | Configure test keys, book, pay with Razorpay test cards/UPI, confirm `payment.captured` + booking status |
| Razorpay webhooks | Needs a public URL and webhook secret | Use `razorpay-cli` or the dashboard test events; confirm the `webhookevents` ledger marks duplicates |
| Refund processing | Needs a captured test payment | Approve + process a refund in admin and verify the Razorpay refund ID |
| Email delivery | Needs Resend/SMTP credentials | Trigger a booking; check the recipient and the Notifications outbox shows `sent` |
| WhatsApp delivery | Needs Meta business account + approved templates | Trigger a booking and inspect the provider response |
| Cloudinary uploads | Needs credentials | Upload from Media Library and verify the returned URL |
| Google Analytics / Search Console | Needs owner accounts | Set IDs in Settings and check the deployed page |
| Hindi copy quality | Human judgment | Native-speaker review |
| Accessibility / responsive visual QA | Manual | Keyboard-only pass, axe/Lighthouse, 360/768/1024/1440 widths |
| Payment failure/cancel UX | Partly covered by API validation | Cancel Razorpay checkout; confirm retry panel and pending booking |

## Manual QA checklist

- [ ] Both locales render every public page; missing Hindi content falls back to English.
- [ ] Light/dark/system themes with no flash; preference persists.
- [ ] Mobile 360px: no horizontal scroll, hamburger nav, sticky booking CTA.
- [ ] Booking wizard validation at each step; capacity error is understandable.
- [ ] Admin redirects unauthenticated users; lower roles cannot see or call forbidden APIs.
- [ ] Status transitions blocked where invalid; cancelled bookings free capacity.
- [ ] Notifications show `skipped` without credentials, `sent` with them.
- [ ] Receipt prints cleanly.
- [ ] 404, empty and error states render in both languages.

## CI suggestion

```yaml
# pseudo pipeline
npm ci
npm run build:shared
npm run typecheck && npm run lint
npm test
npm run build
# start API + web on a test database, then: npx playwright test
```
