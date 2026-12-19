# API Documentation

Base URL: `http://localhost:4000/api/v1` (port configurable)

Interactive docs: **`GET /api/v1/docs`** (Swagger UI) · machine-readable spec: **`GET /api/v1/openapi.json`**

---

## Conventions

### Authentication

- Protected endpoints expect `Authorization: Bearer <accessToken>`.
- Obtain tokens with `POST /auth/login`. The response also sets an httpOnly `refreshToken` cookie (path `/api/v1/auth`).
- Access tokens expire quickly (15 minutes by default). Call `POST /auth/refresh` (cookie is sent automatically) to rotate both tokens.
- Admin endpoints require a staff role. The API returns `403 FORBIDDEN` for customers, regardless of UI state.

### Response envelope

```jsonc
// 2xx
{
  "success": true,
  "data": { },
  "meta": { "page": 1, "limit": 12, "total": 8, "totalPages": 1 },
  "message": "optional human message"
}

// error
{
  "success": false,
  "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": [ ... ] }
}
```

### Pagination & filtering

List endpoints accept `page`, `limit` (max 100) and endpoint-specific filters (`search`, `status`, `category`, `from`, `to`, …). Responses include `meta`.

### Rate limits

| Scope | Limit |
| --- | --- |
| Global | 120 requests / minute / IP (configurable) |
| Auth endpoints | 20 attempts / 15 minutes |
| Enquiry & testimonial submissions | 5 / 10 minutes |
| Uploads | subject to global limit |

### Common error codes

`VALIDATION_ERROR`, `UNAUTHORIZED`, `TOKEN_INVALID`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `SLUG_TAKEN`, `EMAIL_TAKEN`, `SLOT_FULL`, `DATE_FULL`, `DATE_HAS_BOOKINGS`, `SLOT_HAS_BOOKINGS`, `INVALID_STATUS_TRANSITION`, `PAYMENT_REQUIRED`, `PAYMENTS_DISABLED`, `PAYMENT_VERIFICATION_FAILED`, `ALREADY_PAID`, `NOTHING_DUE`, `WEBHOOK_SIGNATURE_INVALID`, `RATE_LIMITED`, `MEDIA_STORAGE_NOT_CONFIGURED`, `INTERNAL_ERROR`.

---

## Endpoint groups

Legend: **Public** = no auth, **Customer** = any signed-in user, **Admin** = staff role + permission.

### Auth (`/auth`)

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| POST | `/register` | Public | Create customer account; returns access token + sets refresh cookie |
| POST | `/login` | Public | Email/password; optional `scope: "admin"` restricts to staff |
| POST | `/refresh` | Public (cookie) | Rotate refresh token, issue new access token |
| POST | `/logout` | Public | Revoke refresh token and clear cookie |
| GET | `/me` | Customer | Current user (with admin permissions if staff) |
| POST | `/forgot-password` | Public | Generic response; `devToken` only in non-production without email |
| POST | `/reset-password` | Public | `{ token, password }` |
| PATCH | `/change-password` | Customer | Revokes refresh token |

### Pujas

| Method | Path | Access | Permission |
| --- | --- | --- | --- |
| GET | `/pujas` | Public | Published only; `search`, `category`, `featured`, `sort`, pagination |
| GET | `/pujas/:slug` | Public | Published puja |
| GET | `/pujas/admin/all` | Admin | `pujas:read` |
| GET | `/pujas/admin/:id` | Admin | `pujas:read` |
| POST | `/pujas` | Admin | `pujas:write` |
| PATCH | `/pujas/:id` | Admin | `pujas:write` |
| DELETE | `/pujas/:id` | Admin | `pujas:write` (archive; blocked by upcoming bookings) |
| GET | `/puja-categories` | Public | Active categories |
| GET | `/puja-categories/admin/all` | Admin | `pujas:read` |
| POST/PATCH/DELETE | `/puja-categories[/:id]` | Admin | `pujas:write` |

### Calendar & Muhurat

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET | `/calendar?year=&month=&puja=` | Public | Published days with statuses, slots, remaining capacity |
| GET | `/muhurat/:id` | Public | Published day detail |
| GET | `/muhurat/admin/all` | Admin (`calendar:read`) | All days, filters |
| GET | `/muhurat/admin/:id` | Admin (`calendar:read`) | Day + slots |
| POST | `/muhurat` | Admin (`calendar:write`) | Create date |
| PATCH/DELETE | `/muhurat/:id` | Admin (`calendar:write`) | Update / delete (blocked if booked) |
| POST | `/muhurat/bulk-import` | Admin (`calendar:write`) | `{ items: [...], publish }` |
| GET | `/time-slots?muhuratDate=` | Admin (`calendar:read`) | List slots |
| POST/PATCH/DELETE | `/time-slots[/:id]` | Admin (`calendar:write`) | Manage slots |

> Panchang fields (tithi, nakshatra, muhurat times) are always manually supplied by a verified admin. The API never generates them.

### Bookings

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| POST | `/bookings` | Public (optional auth) | Create booking; atomically reserves capacity |
| POST | `/bookings/lookup` | Public | `{ bookingId, phone }` → sanitized booking |
| GET | `/bookings/my` | Customer | Own bookings |
| GET | `/bookings/my/:id` | Customer | Own booking + paid payment summaries |
| POST | `/bookings/:id/cancel-request` | Public | `{ phone, reason }` |
| POST | `/bookings/:id/reschedule-request` | Public | `{ phone, reason, requestedDate?, requestedTimeSlot? }` |
| GET | `/bookings/admin/all` | Admin (`bookings:read`) | Filters: search, status, paymentStatus, puja, from, to |
| GET | `/bookings/admin/:id` | Admin (`bookings:read`) | Booking + history + payments |
| PATCH | `/bookings/admin/:id/status` | Admin (`bookings:write`) | `{ status, note? }` - transitions validated |
| PATCH | `/bookings/admin/:id/notes` | Admin (`bookings:write`) | Internal notes |
| POST | `/bookings/admin/:id/reschedule/approve` | Admin (`bookings:write`) | `{ timeSlotId, note? }` |
| POST | `/bookings/admin/:id/reschedule/reject` | Admin (`bookings:write`) | `{ note? }` |

#### Create booking example

```http
POST /api/v1/bookings
Content-Type: application/json

{
  "pujaId": "66a1…",
  "muhuratDateId": "66a2…",
  "timeSlotId": "66a3…",
  "paymentMode": "advance",
  "couponCode": "PUJA10",
  "termsAccepted": true,
  "devotee": {
    "name": "Ramesh Sharma",
    "email": "ramesh@example.com",
    "phone": "+919876543210",
    "country": "India",
    "state": "Maharashtra",
    "city": "Nashik",
    "gotra": "Kashyap",
    "numberOfDevotees": 2,
    "requirements": "",
    "specialInstructions": "",
    "locale": "en"
  }
}
```

`201` returns the created booking with `status: "pending_verification"` (or `pending_payment` when the gateway is enabled) - never `confirmed`. A `409 SLOT_FULL`/`DATE_FULL` means capacity was taken by a concurrent request.

### Payments & refunds

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| POST | `/payments/create-order` | Public (booking owner) | `{ bookingId, mode, phone? }`; requires Razorpay config |
| POST | `/payments/verify` | Public | `{ razorpayOrderId, razorpayPaymentId, razorpaySignature }`; HMAC verified server-side |
| POST | `/payments/webhook` | Razorpay | Raw body, `x-razorpay-signature`; idempotent |
| GET | `/payments/:id/receipt` | Admin / owner / `?phone=` | Printable HTML receipt |
| POST | `/payments/refunds/request` | Public | `{ bookingId, phone, amount, reason }` |
| GET | `/payments/admin/all` | Admin (`payments:read`) | Payment list |
| GET | `/payments/refunds/admin/all` | Admin (`payments:read`) | Refund list |
| POST | `/payments/refunds/admin` | Admin (`payments:write`) | Create refund record |
| POST | `/payments/refunds/admin/:id/approve` | Admin (`payments:write`) | Approve |
| POST | `/payments/refunds/admin/:id/reject` | Admin (`payments:write`) | `{ reason }` |
| POST | `/payments/refunds/admin/:id/process` | Admin (`payments:write`) | Submit to Razorpay (503 if not configured) |

Webhook events handled: `payment.captured`, `payment.failed`, `refund.processed`. Duplicate event IDs are acknowledged without reprocessing.

### Content

| Group | Public | Admin (permission) |
| --- | --- | --- |
| `/blogs` | `GET /`, `GET /:slug` | `GET /admin/all`, `GET /admin/:id`, `POST /`, `PATCH /:id`, `DELETE /:id` (`content:read/write`) |
| `/blog-categories` | `GET /` | `GET /admin/all`, `POST`, `PATCH`, `DELETE` |
| `/gallery` | `GET /` (filters type/category) | CRUD under `/admin/all` + `/` |
| `/faqs` | `GET /` (category filter) | CRUD |
| `/pages` | `GET /:slug` | CRUD |
| `/menus` | `GET /:location` | `PUT /:location` |
| `/testimonials` | `GET /`, `POST /` | `GET /admin/all`, `PATCH /admin/:id/moderate`, `PATCH/DELETE /admin/:id` |
| `/coupons` | `POST /validate` | CRUD |
| `/enquiries` | `POST /` | `GET /admin/all`, `PATCH/DELETE /admin/:id` |
| `/notifications` | - | `GET /` (`content:read`) |
| `/uploads` | - | `POST /` multipart `file` (`content:write`) |

### Admin & system

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| GET/POST | `/admin-users` | Admin (`admins:manage`) | Staff accounts |
| PATCH | `/admin-users/:id` | Admin (`admins:manage`) | Role, status, name, phone |
| POST | `/admin-users/:id/reset-password` | Admin (`admins:manage`) | Force new password |
| GET | `/roles`, `/permissions` | Admin (`admins:manage`) | Role/permission catalogue |
| GET | `/audit-logs` | Admin (`audit:read`) | Searchable audit trail |
| GET | `/settings/public` | Public | Safe business/booking/integration flags |
| GET/PUT | `/settings` | Admin (`settings:read/write`) | Website settings |
| GET | `/settings/integrations` | Admin (`settings:read`) | Configured/not-configured flags (no secrets) |
| GET | `/reports/dashboard` | Admin (`reports:read`) | Summary, recent items, chart series |
| GET | `/reports/revenue?from=&to=` | Admin (`reports:read`) | Payment/refund/puja revenue breakdown |
| GET | `/customers` | Admin (`customers:read`) | Searchable customer list |
| GET/PATCH | `/customers/:id` | Admin (`customers:read/write`) | Detail with bookings / editable notes |
| GET | `/health` | Public | Liveness |
| GET | `/openapi.json`, `/docs` | Public | API spec + Swagger UI |

---

## Role permission matrix

| Permission | Super admin | Booking mgr | Content mgr | Calendar mgr | Finance mgr |
| --- | :-: | :-: | :-: | :-: | :-: |
| bookings:read / write | ✓ | ✓ | | read | read |
| customers:read / write | ✓ | ✓ | | | read |
| pujas:read / write | ✓ | read | ✓ | read | |
| calendar:read / write | ✓ | read | | ✓ | |
| content:read / write | ✓ | | ✓ | | |
| payments:read / write | ✓ | | | | ✓ |
| reports:read | ✓ | ✓ | | | ✓ |
| settings:read / write | ✓ | | | | |
| admins:manage | ✓ | | | | |
| audit:read | ✓ | | | | |

The matrix lives in `shared/src/index.ts` and is enforced by backend middleware.

## Privacy notes

- Public endpoints never expose customer emails/phones except through the booking-owner lookup (booking ID **and** phone required).
- Admin notes, payment signatures and internal history are never returned by public APIs.
- Receipts are accessible to admins, booking owners, or a caller who knows the booking phone number.
