# Database Schema

MongoDB with Mongoose. All collections use timestamps (`createdAt`, `updatedAt`) unless noted.

**Conventions**
- References are `ObjectId` with `ref` relationships (no embedding of large entities).
- Bilingual strings are `{ en: string, hi: string }` (`hi` may be empty until reviewed).
- Prices are integers in **INR rupees**; Razorpay conversion to paise happens at the gateway boundary.
- Soft deletion (`isDeleted`, `deletedAt`) is used for content and business records where history matters.
- Unique indexes that must tolerate soft-deleted records use partial filter expressions.

---

## Identity & access

### `users`
| Field | Type | Notes |
| --- | --- | --- |
| name | string | required |
| email | string | required, unique, lowercase |
| phone | string | optional |
| passwordHash | string | bcrypt, `select: false` |
| role | enum | `super_admin`, `booking_manager`, `content_manager`, `calendar_manager`, `finance_manager`, `customer` |
| status | enum | `active`, `disabled`, `pending` |
| refreshTokenHash | string | SHA-256 of the current refresh token |
| passwordResetTokenHash / passwordResetExpiresAt | string / date | one-hour reset token |
| lastLoginAt | date | |
| isDeleted / deletedAt | boolean / date | soft delete |

Indexes: unique `email`; `{isDeleted, role, status}`.

### `roles`
Staff role definitions: `name` (unique, enum of staff roles), bilingual `label` and `description`, `permissions: string[]`, `isSystem`.

### `permissions`
Permission catalogue: `key` (unique, e.g. `bookings:write`), bilingual `label`, `group`.

---

## Calendar & booking

### `muhuratdates`
| Field | Type | Notes |
| --- | --- | --- |
| date | date | one document per calendar day (UTC midnight) |
| tithi / nakshatra / festival / instructions | bilingual | manually entered, verified data |
| muhuratStart / muhuratEnd | `HH:mm` | |
| status | enum | `available`, `fully_booked`, `unavailable`, `special` |
| isSpecial / isBlocked / isPublished | boolean | |
| capacity / bookedCount | number | day-level capacity counters |
| supportedPujas | ObjectId[] | empty = all pujas |
| adminNotes | string | internal |

Indexes: partial unique `date` where `isDeleted: false`; `{isPublished, date}`.

### `timeslots`
`muhuratDate` (ref, required), `startTime`/`endTime` (`HH:mm`, regex validated), bilingual `label`, `capacity`, `bookedCount`, `isActive`. Unique `{muhuratDate, startTime}`.

### `customers`
`userId` (optional ref), `name`, `email`, `phone` (**unique**), `country`, `state`, `city`, `gotra`, `notes`, `totalBookings`, `lastBookingAt`, soft delete. Text index on name/email/phone.

### `bookings`
| Field | Type | Notes |
| --- | --- | --- |
| bookingId | string | unique, `PJ-YYYY-XXXXXX` |
| customer / user | refs | user optional (guest checkout) |
| puja / muhuratDate / timeSlot | refs | required |
| pujaDate, slotStartTime, slotEndTime | date / string | denormalized for queries and display |
| devotee | embedded | name, email, phone, address, gotra, numberOfDevotees, requirements, instructions, locale |
| amount | embedded | pujaPrice, couponDiscount, totalAmount, advanceAmount, paidAmount, balanceAmount, paymentMode, currency |
| coupon | ref | optional |
| status | enum | 10 statuses (see architecture doc) |
| paymentStatus | enum | `unpaid`, `advance_paid`, `paid`, `failed`, `refund_pending`, `refunded` |
| adminNotes | string | internal only |
| cancelReason | bilingual | |
| rescheduleRequest | embedded | requestedDate, requestedTimeSlot, reason, requestedAt, status |
| capacityReleased | boolean | idempotent capacity release |
| source | enum | `website`, `admin`, `phone` |

Indexes: unique `bookingId`; `{status, createdAt}`; `{pujaDate, status}`; `{devotee.phone, bookingId}`; `{devotee.email}`.

### `bookinghistories`
Immutable timeline per booking: `booking` (ref), `action`, `fromStatus`, `toStatus`, `note`, `actor` (ref User, optional), `actorLabel`, `metadata`. Index `{booking, createdAt}`.

---

## Payments

### `payments`
`booking`/`customer` refs, `amount`, `currency`, `mode` (`advance`/`full`), `provider`, `razorpayOrderId`, `razorpayPaymentId`, `razorpaySignature` (`select: false`), `receipt`, `status`, `method`, `failureReason`, `refundedAmount`, `paidAt`.
Partial unique indexes on `razorpayOrderId` and `razorpayPaymentId` when they are strings.

### `refunds`
`payment`/`booking` refs, `amount`, `reason`, status (`requested`, `approved`, `rejected`, `processing`, `processed`, `failed`), `razorpayRefundId`, `processedBy`, `processedAt`, `failureReason`, `requestedByCustomer`.

### `webhookevents`
Idempotency ledger: `provider`, `eventId`, `eventType`, `payloadHash`, status (`processing`, `processed`, `failed`, `ignored`), `error`, `processedAt`. Unique `{provider, eventId}`.

### `coupons`
`code` (unique uppercase), bilingual `description`, `discountType` (`percent`/`fixed`), `value`, `maxDiscount`, `minAmount`, `usageLimit`, `usedCount`, `perUserLimit`, `validFrom`, `validTo`, `isActive`.

---

## CMS & communication

### `pujacategories`
Bilingual `name`/`description`, unique `slug`, `image`, `sortOrder`, `isActive`, soft delete.

### `pujas`
Bilingual `name`, `shortDescription`, `description`, `significance`, `preparation`, arrays of `benefits`, `vidhi`, `samagri`, FAQs; unique `slug`; `category` ref; `durationMinutes`; `price`, `advanceAmount`, `priceOnRequest`; `featuredImage`, `gallery`; `seo`; `isFeatured`, `isPublished`, `sortOrder`; soft delete. Text index on English/Hindi names and short descriptions.

### `blogcategories` / `blogs`
Blog categories: bilingual name, unique slug, description, `isActive`, soft delete. Blogs: bilingual title/excerpt/content, unique slug, category ref, author name/ref, tags, SEO, publish flags, `publishedAt`, reading minutes, soft delete.

### `galleries`
Bilingual title, `type` (`image`/`video`), `category` (`puja`, `temple`, `pandit`, `videos`, `other`), `media {url, publicId, alt, width, height}`, `thumbnail`, `youtubeId`, `sortOrder`, `isPublished`, soft delete.

### `testimonials`
Devotee `name`, `location`, `rating` 1-5, bilingual `message`, `locale`, optional `booking` ref, `isVerified` (only with a real matching booking), `isApproved`, `isFeatured`, `approvedBy`, `approvedAt`.

### `faqs`
Bilingual `question`/`answer`, `category`, `sortOrder`, `isPublished`, soft delete.

### `pages`
Unique `slug`, bilingual `title`/`content` (Markdown), SEO, `isPublished`, `isSystem`, soft delete.

### `menus`
One document per `location` (`header`, `footer`, `footer_legal`), embedded items: bilingual label, url, external flag, sort order, active flag.

### `enquiries`
Contact submissions: `name`, `email`, `phone`, `subject`, `message`, `locale`, `status`, `adminNotes`, `ip`.

### `notifications`
Outbox: `channel` (`email`/`whatsapp`/`in_app`), `event`, `recipient`, customer/booking/user refs, `locale`, bilingual subject/body, `status` (`queued`/`sent`/`failed`/`skipped`), `providerMessageId`, `error`, timestamps.

### `websitesettings`
Singleton (`key: 'site'`): business identity and social links, announcement bar, booking rules (advance %, guest checkout, approval, max devotees, cancellation policy), analytics IDs. All business values are placeholders until supplied.

### `auditlogs`
`actorId`/`actorEmail`, `action`, `resource`, `resourceId`, redacted `before`/`after`, `ip`, `userAgent`, `createdAt`. No `updatedAt` (append-only).

---

## Relationship overview

```
User 1─n Customer 1─n Booking n─1 Puja n─1 PujaCategory
                     │           ├─1 MuhuratDate 1─n TimeSlot
                     │           ├─1 Coupon
                     │           ├─n BookingHistory
                     │           ├─n Payment 1─n Refund
                     │           └─n Notification
Blog n─1 BlogCategory      Page      Menu      FAQ      Gallery
AuditLog ─► User (actor)   WebhookEvent (ledger)
```

## Development data

The seed script creates roles, permissions, one admin, puja categories, sample price-on-request pujas, menus and placeholder legal pages. It intentionally creates **no** Muhurat dates, testimonials, gallery items or payments - those require real, verified input.
