# Admin User Guide

The admin console lives at **`/admin`** (English interface) and is available on desktop, tablet and mobile.

## 1. Signing in

1. Open `/admin` - you are redirected to `/admin/login`.
2. Enter your staff email and password (use the eye icon to reveal it).
3. Staff accounts are created by a super admin under **Admin Users**. Customer accounts cannot access the admin area.

Sessions use a short-lived access token plus a rotating refresh cookie. Signing out revokes the refresh token.

The **EN / हिन्दी** switcher in the header (and on the sign-in screen) changes the admin interface language. The choice is stored in a cookie shared with the public website; content fields stay bilingual regardless of the interface language.

### Roles

| Role | Can do |
| --- | --- |
| Super admin | Everything, including staff and settings |
| Booking manager | Bookings, customers, reports |
| Content manager | Pujas, blogs, pages, gallery, testimonials, FAQs, menus |
| Calendar manager | Muhurat dates, time slots, availability |
| Finance manager | Payments, refunds, revenue reports |

Permissions are enforced by the server. A hidden menu item is not security.

## 2. Dashboard

The dashboard shows total/today/pending/confirmed/completed/cancelled bookings, collected revenue, pending payments, upcoming published dates, recent bookings, customers and audit activity, plus monthly booking/revenue charts, puja distribution and status distribution.

If "upcoming puja dates" is 0, no dates are published - add them under **Muhurat Calendar**.

## 3. Bookings

### Statuses

| Status | Meaning |
| --- | --- |
| `new` | Just created by an admin/system |
| `pending_verification` | Awaiting staff review (no online payment due or gateway disabled) |
| `pending_payment` | Waiting for the devotee's online payment |
| `confirmed` | Reviewed and accepted |
| `completed` | Puja performed |
| `rejected` | Declined |
| `cancelled` | Cancelled by customer or staff |
| `reschedule_requested` | Customer asked for a new date/time |
| `refund_pending` | Refund being handled |
| `refunded` | Refund completed |

### Reviewing a booking

1. **Bookings → open a booking.**
2. Check the devotee details, puja, date, slot and amount.
3. Contact the devotee if needed (phone/email are shown).
4. Use **Update status** to confirm, reject or cancel. A note is stored in the history.
5. Confirmation rules:
   - When the payment gateway is configured, the required advance must be paid before the booking can be confirmed.
   - When the gateway is disabled, staff can confirm manually after collecting payment (record it in the notes).
6. Add private remarks under **Internal notes** (never shown to customers).
7. Reschedule requests: load available slots, choose one and approve - or reject with a note. Approving reserves the new slot before releasing the old one.

A booking is **not confirmed** just because a request exists or a payment is pending. Never tell a devotee it is confirmed before the status says `confirmed`.

Use the filters and search (booking ID, name, phone, email) to find bookings; export the current page to CSV when needed.

Receipts: open a payment in the booking detail (or Payments) and choose **Receipt** - it opens a printable HTML receipt.

## 4. Puja services

**Puja Services → New**
- Enter English and Hindi names, descriptions, significance, preparation.
- Choose a category, duration and price. Set an advance or leave 0 to use the global percentage.
- "Price on request" hides the price and defers to a discussion.
- Publish only when the content is verified.
- Archiving is blocked while future bookings exist - unpublish instead.

**Puja Categories** group services in the public filters.

## 5. Muhurat calendar & time slots

**Muhurat Calendar → New**
- Date, daily capacity, status (available/special/fully booked/unavailable), Muhurat start/end.
- Tithi, Nakshatra and festival text are **entered manually from a verified source**. Never guess.
- Supported pujas: leave empty to allow all pujas.
- Blocked dates are hidden from booking.
- Publish when ready.

**Time Slots** attach bookable times to a Muhurat date (e.g. 08:00–10:00, capacity 2). A date without at least one active slot is not bookable.

Bulk import accepts a JSON list of dates in the API (`POST /muhurat/bulk-import`); preview fields before publishing.

## 6. Content

| Module | What you can do |
| --- | --- |
| Blog / Blog categories | Write bilingual articles (Markdown), set publish date, featured flag |
| Gallery | Add image or YouTube video entries (upload in Media Library first) |
| Testimonials | Approve/feature real devotee reviews; "verified" is only set automatically for matching bookings |
| FAQs | Bilingual questions/answers by category |
| Page CMS | Legal pages, temple information and other static content |
| Navigation | Edit header/footer/legal menus, reorder links |
| Coupons | Percentage/fixed discounts with caps, limits and expiry |
| Enquiries | Read contact messages, set status and internal notes |

Content appears on the public site only when published and (for testimonials) approved.

## 7. Media Library

Upload JPEG/PNG/WebP/AVIF images or MP4/WebM videos (max 8 MB). Copy the returned URL and use it in gallery/puja image fields. Production requires Cloudinary; local development stores files under `backend/uploads`.

## 8. Payments & refunds

- **Payments** lists recorded payment entries; open a receipt from a row.
- **Refunds**: customers or staff create a request. Review → Approve or Reject. No online gateway is integrated, so approved refunds are settled outside the platform and the external reference is recorded by your team. Rejected requests require a reason.
- Reconcile refunds with your bank/UPI records - the platform records decisions, not money movement.

## 9. Reports

Choose a date range to see collected amounts, bookings in refund status and revenue by puja. Figures come from recorded payments, not estimates.

## 10. Admin users & roles

Super admins can create staff, change roles/status, and reset passwords. The last active super admin cannot be disabled or demoted, and you cannot lock yourself out. **Roles & Permissions** shows the permission matrix (read-only in the UI).

## 11. Audit logs

Every sensitive action (create/update/delete, status changes, refunds, settings, password resets) is recorded with the actor, resource, IP and redacted snapshots. Use it to investigate changes.

## 12. Settings

- **Business identity:** name, tagline, phone, WhatsApp, email, address, Google Maps URL, working hours, social links.
- **Announcement bar:** toggle and bilingual text/link.
- **Booking rules:** advance percentage, guest checkout, approval requirement, maximum devotees, cancellation policy text.
- **Analytics:** GA4 measurement ID and Search Console verification.
- **Integration status:** shows which providers are configured (never the secret values).

Only real, client-approved information should be entered. Empty fields are hidden on the public site.

## 13. Common tasks

**A devotee paid the advance but the booking is pending:** open the booking, check the payments list for a `paid` payment, then set the status to `confirmed`.

**A date is no longer available:** block it under Muhurat Calendar (or set status unavailable). Existing bookings are not affected.

**A customer wants a different date:** they submit a reschedule request from their account; approve it from the booking detail.

**A refund is requested:** Refunds → Approve → Process after verifying the payment. Keep the gateway reference.

## 14. Good practice

- Never mark a booking confirmed before the required payment or manual collection is recorded.
- Never publish Panchang details you have not verified.
- Do not approve a testimonial you cannot attribute to a real devotee.
- Use the internal notes for anything the customer should not see.
- Sign out on shared devices.
