# Development Progress

**Last updated:** 2026-12-20
**Overall status:** core platform implemented, tested and building. Production launch is blocked on client content, credentials and policy review - not on code.

## Completed

### Phase 1 - Foundation
- npm-workspaces monorepo (`frontend`, `backend`, `shared`), TypeScript strict everywhere, ESLint configs, Vitest configs, Playwright config, environment template, shared types/constants/permission matrix.

### Phase 2 - Design system
- Semantic light/dark CSS variables matching the client palette, `next-themes` with no-flash, Cormorant Garamond / Inter / Tiro Devanagari Hindi / Noto Sans Devanagari, ornamental utilities (mandala, temple frame, gold rules).
- shadcn-style Radix primitives: button, input, textarea, label, card, badge, dialog, alert-dialog, dropdown, select, tabs, accordion, checkbox, radio, switch, separator, skeleton, table.

### Phase 3 - Public website
- Bilingual layout with announcement bar, header/mobile nav, theme + language switchers, CMS-driven menus, footer.
- Home (hero, featured pujas, about, why us, process, upcoming Muhurat, gallery, testimonials, blogs, FAQs, CTA).
- About, Puja listing + detail, Puja dates (calendar), five-step booking wizard, booking tracking, Gallery + lightbox, Testimonials + submission, Blog list + detail (safe Markdown, TOC, share, JSON-LD), FAQs explorer, Temple guide, Contact form, four legal pages, localized 404.
- Auth pages (login/register/forgot/reset) and customer account (overview, bookings, booking detail with receipts/requests, profile/password).
- Admin interface available in English and Hindi: shared `NEXT_LOCALE` cookie, switcher in the admin header and sign-in screen, separate admin message bundles, translated shell/navigation/tables/dashboard/bookings/settings with English fallback for untranslated copy.
- SEO metadata, hreflang alternates, canonical URLs, Open Graph/Twitter, JSON-LD breadcrumbs/articles, `sitemap.xml`, `robots.txt`, configurable GA4 + Search Console verification.

### Phase 4/5 - Backend & admin
- Express bootstrap with middleware order, raw-body webhook, centralized errors, response envelope, rate limiting.
- 25 Mongoose models with indexes, soft deletion, bilingual fields.
- JWT auth with refresh rotation, bcrypt hashing, password reset, RBAC (5 staff roles).
- Full REST surface: auth, pujas/categories, calendar/Muhurat/time slots, bookings, blogs, gallery, FAQs, pages, menus, testimonials, enquiries, notifications, settings, reports, customers, admin users, roles/permissions, audit logs, uploads.
- OpenAPI spec + Swagger UI (`/api/v1/docs`).
- Admin console: guarded shell, dashboard charts, booking list/detail with workflow, generic CRUD screens for the CMS resources, customers, blogs, gallery, testimonials moderation, pages, menus editor, media upload, notifications, booking reports, audit logs, admin users, roles, settings with integration status.

### Phase 6 - Booking engine
- Four-step wizard with puja/date/slot preselect, devotee form (RHF + Zod), review/terms and booking submission.
- Atomic slot/day reservation (concurrency tested), capacity release on terminal statuses, reschedule move, unique booking IDs.

### Phase 7 - Contact & notifications
- Direct-contact booking model: no payment processing, ledger or refunds. Devotees arrange payment with Pandit Ji via WhatsApp/phone.
- Bilingual notification templates and outbox for email/WhatsApp; provider-absent messages are `skipped`, never simulated. Reminder job included.

### Phase 8 - Quality
- 91 backend tests, 13 frontend tests, 12 Playwright E2E tests (including the full booking journey and admin language switching), typecheck, ESLint and production builds all passing.

### Phase 9 - Documentation
- README, architecture, database schema, API docs, environment setup, deployment, admin guide, testing guide, this progress log.

## Verified results

| Check | Result |
| --- | --- |
| `npm run typecheck` (all workspaces) | ✅ |
| `npm run lint` (backend + frontend) | ✅ |
| Backend tests | ✅ 74/74 |
| Frontend tests | ✅ 16/16 |
| Playwright E2E | ✅ 14/14 |
| `npm run build` (shared + backend + frontend) | ✅ |

## Production-readiness audit (2026-12-20)

A full audit of auth, RBAC, booking capacity, validation, uploads, i18n, admin/customer workflows, database consistency and deployment configuration was performed. Genuine issues found and fixed (each with regression tests where meaningful):

### Security
1. **Production JWT secrets** - the API could boot in production with the known development secrets. It now refuses to start unless access/refresh secrets are unique, ≥32 characters and different from each other (`assertSecureProductionEnv`).
2. **Soft-deleted accounts** - the auth middleware looked users up by ID only; a soft-deleted account's token still worked. It now requires `isDeleted: false`.
3. **Staff password policy** - admin accounts accepted 8-character passwords while customers needed upper/lower/number. One strong policy is now shared by both.
4. **Receipt XSS** - the printable receipt interpolated devotee-controlled values into HTML. All values are now escaped.
5. **Unsafe CMS URLs** - menu links, announcement links, map/social links and media URLs accepted `javascript:` schemes. They now accept only relative paths or http(s) URLs.
6. **Testimonial integrity** - the admin update route accepted arbitrary fields (`isVerified`, booking linkage). It is whitelisted, and public testimonial responses no longer expose booking/admin references.
7. **Missing puja validation** - puja and puja-category write routes were not wired to their existing Zod schemas (mass assignment / unvalidated media URLs). Both are now validated.
8. **Seed guard** - seeding refuses a production database with a default admin password.

### Functional / data consistency
9. **Double capacity release** - concurrent cancellations could decrement the slot/day counters twice. The release is now claimed atomically.
10. **Soft-deleted Muhurat dates** - they blocked recreating the same date and were silently updated by bulk import. Duplicate checks now ignore deleted entries.
11. **Generic CRUD soft-delete** - testimonial and enquiry admin edit/delete were broken (they have no `isDeleted` field). These resources now use hard-delete semantics in the generic controller.
12. **Upload errors** - Multer errors (file too large) returned 500; they now return 400 with a clear message.
13. **ICU message crashes** - the booking wizard and Muhurat calendar called `t()` on strings containing `{count}`/`{bookingId}` instead of raw strings. Fixed.

### Verified during the audit
- Translation key parity: **0 missing keys** between EN/HI for both public and admin bundles.
- No duplicate Mongo indexes or Mongoose index warnings across 25 models.
- No tracked secrets; no backend secret values appear in the production frontend bundles.
- Every public route returns 200 in both locales (trailing-slash redirects excepted) with no missing-message errors.
- All 25 admin routes render in Hindi without console/runtime errors.

## Complete payment functionality removal (2026-12-22)

At the client's request the platform now operates on a booking-enquiry and direct-contact model. All online payment and money-tracking functionality was removed:

- **Removed:** the payment gateway dependency and integration, order/verification APIs, webhook endpoint, payment and refund models, payment ledger, refund request/approval/processing, coupon engine, payment/coupon admin pages, revenue dashboard cards and charts, payment columns/filters/statuses, printable receipts, payment and refund notification templates, payment/refund environment variables, and all payment-related tests and documentation.
- **Booking workflow preserved:** devotees select a puja, Muhurat date and slot, enter their details and submit. Bookings start as `pending_verification`; staff view, update, approve, reject and reschedule them. Capacity reservation and release are unchanged (concurrency-tested).
- **Contact options preserved:** WhatsApp and phone links remain on the website so devotees can discuss payment and arrangements with Pandit Ji.
- **No destructive migration was run.** The development database contained 0 payment/refund/webhook documents. Existing booking and devotee records are untouched; any legacy gateway documents in another MongoDB environment keep their raw fields and are simply no longer read by the application.
- No replacement payment gateway was introduced.

## Definition of done

| Requirement | Status |
| --- | --- |
| Required public pages | ✅ implemented |
| Hindi + English | ✅ UI localized; content falls back to English; Hindi copy needs native review |
| Light/dark/system themes | ✅ |
| Responsive layouts | ✅ implemented; manual device QA pending |
| Puja CMS | ✅ |
| Dynamic Muhurat calendar | ✅ (manual verified data only) |
| Booking workflow | ✅ |
| Capacity validation | ✅ concurrency-tested |
| Customer dashboard | ✅ |
| Admin dashboard | ✅ |
| Roles & permissions | ✅ backend-enforced |
| Online payment / money tracking | ➖ removed at the client's request; direct-contact booking model |
| Email integration configurable | 🟡 configurable; real delivery untested without credentials |
| WhatsApp integration configurable | 🟡 configurable; templates need Meta approval |
| CMS / gallery / blog | ✅ |
| SEO implementation | ✅ (sitemap, robots, metadata, hreflang, JSON-LD, GA hooks) |
| Automated tests | ✅ |
| Frontend production build | ✅ |
| Backend starts / DB connects | ✅ |
| Documentation | ✅ |

Legend: ✅ done · 🟡 done but needs external credentials or human review · ➖ intentionally not applicable

## Known limitations & pending tasks

1. **Client content/identity** - Pandit Ji's real profile, contact details, prices, images, temple information and legal policies are placeholders. Supply and verify before launch.
2. **Muhurat data** - none are seeded; a verified authority must enter dates, Tithi, Nakshatra and times.
3. **Email / WhatsApp** - configure providers and approved templates; verify the outbox records `sent`.
4. **Cloudinary** - required for production media; uploads fall back to local disk only in development.
5. **Hindi review** - UI translations should be reviewed by a native speaker.
6. **Two-factor authentication** - optional per spec, not implemented.
7. **Panchang integration** - manual admin entry only; the model is ready for a future verified provider.
8. **Google Maps** - place links open correctly when configured; an embedded map is not implemented.
9. **Customer detail screen** - admin customers are list/search only (API supports detail).
10. **Multi-Pandit / multi-location** - architecture keeps references extensible; no tenant scoping yet.
11. **Payment handling** - arranged directly between devotee and Pandit Ji (cash/UPI); the platform processes and records nothing, so external records must be kept.
12. **Session hardening** - access token in `localStorage` and one refresh session per user; revisit for multi-device support and stricter XSS controls (CSP).
13. **Rate limiter** - in-memory store; use a shared store when running multiple API instances.

## Next implementation steps

1. Import real business settings, puja content, images and verified Muhurat dates via the admin panel.
2. Define the direct payment procedure with Pandit Ji and train staff to keep external records.
3. Configure Resend + WhatsApp templates and confirm delivery states.
4. Configure Cloudinary and re-test media uploads.
5. Native Hindi copy review and legal policy review.
6. Deployment following `docs/DEPLOYMENT_GUIDE.md`, then Lighthouse/accessibility pass.
