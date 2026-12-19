# Deployment Guide

This guide prepares a production deployment. Every integration stays disabled until real credentials are supplied and verified.

## 1. Pre-launch checklist

- [ ] Real business name, address, phone, WhatsApp, email and social links entered in **Admin → Settings**.
- [ ] Pandit Ji's verified profile, qualifications and photographs supplied.
- [ ] Puja catalogue reviewed; prices and advance amounts set by the owner.
- [ ] Verified Muhurat dates and time slots entered (never generated).
- [ ] Legal pages (privacy, terms, cancellation, refund) reviewed by the owner/legal counsel.
- [ ] Hindi UI copy reviewed by a native speaker.
- [ ] Razorpay live/test credentials and webhook secret configured.
- [ ] Email sender domain verified (SPF/DKIM) with Resend or SMTP.
- [ ] WhatsApp templates approved by Meta.
- [ ] Cloudinary credentials configured.
- [ ] Database backups scheduled.
- [ ] Admin passwords rotated from the seed value.

## 2. Production environment variables

**Backend** (`backend/.env` or host secret manager):

```bash
NODE_ENV=production
PORT=4000
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster/...   # Atlas recommended
FRONTEND_URL=https://your-domain.example
JWT_ACCESS_SECRET=<64 random hex chars>
JWT_REFRESH_SECRET=<different 64 random hex chars>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
CORS_ORIGINS=https://your-domain.example
LOG_LEVEL=info
RAZORPAY_KEY_ID=...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
RESEND_API_KEY=...            # or SMTP_HOST/PORT/USER/PASS
EMAIL_FROM="Pandit Ji Puja Services <no-reply@your-domain.example>"
WHATSAPP_ACCESS_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
WHATSAPP_VERIFY_TOKEN=...
WHATSAPP_API_VERSION=v21.0
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

**Frontend:**

```bash
NEXT_PUBLIC_API_URL=https://api.your-domain.example/api/v1
NEXT_PUBLIC_SITE_URL=https://your-domain.example
```

Never commit these files. Rotate any secret that was ever exposed.

## 3. Build

```bash
npm ci
npm run build:shared
npm run build -w @pandit/backend
npm run build -w @pandit/frontend
```

Stop any dev server before building the frontend (they share `.next`).

## 4. Database

- Use MongoDB Atlas (or a managed MongoDB with authentication and TLS).
- Restrict network access to the backend's egress IPs.
- Enable daily backups / point-in-time recovery.
- Indexes are created by Mongoose on boot (`autoIndex` disabled in tests only). For large data sets, review indexes with `db.collection.getIndexes()`.

### Backup & restore

Atlas: use the provider snapshot/PITR features.

Self-hosted:

```bash
# backup
mongodump --uri="$MONGODB_URI" --archive=/secure/path/pandit-$(date +%F).archive --gzip
# restore (careful: overwrites collections)
mongorestore --uri="$MONGODB_URI" --archive=/secure/path/pandit-YYYY-MM-DD.archive --gzip --drop
```

Store backups encrypted and off-host. Test restores periodically.

## 5. Deploy the backend

Any Node host works (Render, Railway, Fly.io, AWS, a VPS with PM2/Docker). Requirements:

1. Run `node dist/server.js` with the production env.
2. Set `CORS_ORIGINS` to the exact frontend origin(s).
3. Put HTTPS in front (reverse proxy/load balancer).
4. Persist the working directory only if you use local media storage - in production **Cloudinary must be configured** (the API returns 503 otherwise).
5. Keep one instance for the in-process reminder job, or move reminders to an external cron hitting a dedicated endpoint in a future iteration.

Example PM2:

```bash
pm2 start dist/server.js --name pandit-api
pm2 save && pm2 startup
```

## 6. Deploy the frontend

Vercel (or any Node host supporting Next.js):

- Root directory: `frontend`
- Build command: `npm run build:shared && npm run build -w @pandit/frontend` (run from the repo root), or a monorepo-aware preset
- Output: Next.js
- Set the `NEXT_PUBLIC_*` variables for the production environment.

Alternatively self-host with `next start -p 3000` behind a reverse proxy.

## 7. Cookies and CORS

- The refresh cookie is `httpOnly`, `sameSite=lax`, `secure` in production, path `/api/v1/auth`.
- **Recommended topology:** serve the site and API from the same registrable domain (e.g. `www.example.com` + `api.example.com`) over HTTPS. If they are truly cross-site, cookie settings in `auth.controller.ts` must be adjusted (`sameSite: 'none'`, `secure: true`) and CORS must list the exact origin with credentials.
- Test sign-in, refresh and logout in a private window after deployment.

## 8. Payment gateway

1. Create a Razorpay account and obtain test keys first.
2. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`.
3. Configure the webhook in the Razorpay dashboard:
   - URL: `https://api.your-domain.example/api/v1/payments/webhook`
   - Secret: same value as `RAZORPAY_WEBHOOK_SECRET`
   - Events: `payment.captured`, `payment.failed`, `refund.processed`
4. Do a test payment with Razorpay test cards/UPI, verify the booking updates and the webhook ledger row appears (`webhookevents` collection).
5. Switch to live keys only after the test flow passes and business KYC is complete.

The site never trusts the browser's payment callback: the signature is always verified server-side.

## 9. Email

- Resend: verify your domain, set `RESEND_API_KEY`, `EMAIL_FROM`.
- SMTP alternative: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`.
- Trigger a booking to confirm delivery; check **Admin → Notifications** - `sent` means the provider accepted the message.

## 10. WhatsApp

1. Register a Meta WhatsApp Business account and phone number.
2. Create and get approval for message templates matching the names used by the platform (`booking_received`, `booking_confirmed`, `payment_success`, …).
3. Set `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`.
4. Without credentials notifications are marked `skipped`, never `sent`.

## 11. Media

Create a Cloudinary account and set the three credentials. Upload a test image in **Admin → Media Library** and confirm the returned URL is `https://res.cloudinary.com/...`.

## 12. SEO & analytics

- Enter the GA4 measurement ID (`G-…`) and Search Console verification value in **Admin → Settings → Analytics**.
- Submit `https://your-domain.example/sitemap` (future) / verify the domain in Search Console.
- Confirm canonical and hreflang tags in the deployed HTML.
- Google Maps: paste the Google Maps place URL in Settings so contact/footer buttons open the correct location.

## 13. Post-deployment verification

```bash
curl https://api.your-domain.example/health
curl https://api.your-domain.example/api/v1/pujas
curl https://api.your-domain.example/api/v1/settings/public
```

Then in the browser:

1. Home, Hindi switch, dark mode.
2. Puja list → detail.
3. Calendar with a published date.
4. Booking → payment (test) → admin confirmation → customer account.
5. Admin login, RBAC (try a lower-privilege account), audit log entry.
6. 404 page, legal pages, contact form.
7. Lighthouse/Core Web Vitals spot check.

## 14. Operations

- Rotate JWT secrets only with a planned sign-out of all users (refresh tokens become invalid).
- Monitor API logs and the `notifications` / `webhookevents` collections.
- Keep dependencies patched (`npm audit`, `npm update`).
- Do not expose MongoDB publicly.
- Use least-privilege staff roles and review the audit log.
