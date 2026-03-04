# DWELLZER — Production Deployment Guide

## Architecture

| Service | Platform | Purpose |
|---------|----------|---------|
| Next.js App | **Vercel** or **Railway** | Frontend + API routes |
| PostgreSQL | **Railway** | Production database |
| Socket.io | **Railway** (separate service) | Real-time chat |
| File Storage | **Cloudflare R2** / S3 | Images + documents |

---

## Option A — Vercel (Frontend) + Railway (DB + Socket)

### Step 1 — Railway: Provision Database

1. Go to [railway.app](https://railway.app) → **New Project**
2. Add a **PostgreSQL** service → Railway auto-generates DATABASE_URL
3. Copy DATABASE_URL from the PostgreSQL service variables

### Step 2 — Vercel: Deploy Next.js

1. Push repository to GitHub
2. Go to [vercel.com](https://vercel.com) → **Import Git Repository**
3. Select the repo → Vercel auto-detects Next.js
4. Set **Environment Variables** (see full list below)
5. Vercel runs: npm install (triggers postinstall → prisma generate) → npm run build

**Vercel Build Settings** (auto-detected, no changes needed):
- Build Command: `npm run build`
- Output Directory: `.next`
- Install Command: `npm install`

### Step 3 — Railway: Run Migrations After First Deploy

Using Railway CLI or Railway shell:

    npx prisma migrate deploy
    npm run db:seed   # First time only

Or set Railway start command to:

    npm run start:prod

Which runs: prisma migrate deploy && next start

### Step 4 — Railway: Socket.io Service (Optional)

1. Add a new **Empty Service** in Railway
2. Connect same repo, set start command: `node server.js`
3. Set NEXT_PUBLIC_SOCKET_URL in Vercel env vars to the Railway service URL

---

## Option B — Railway Only (Full Stack)

1. Railway → New Project → Deploy from GitHub
2. Add a PostgreSQL database service
3. Set all environment variables (see list below)
4. Set custom start command: `npm run start:prod`

---

## Required Environment Variables

### Core

    DATABASE_URL=postgresql://user:password@host:5432/dbname
    AUTH_SECRET=<openssl rand -base64 32>
    AUTH_URL=https://yourdomain.vercel.app
    NEXT_PUBLIC_APP_URL=https://yourdomain.vercel.app
    NODE_ENV=production

### Payments

    PAYSTACK_SECRET_KEY=sk_live_...
    PAYSTACK_PUBLIC_KEY=pk_live_...

### KYC (Veriff)

    VERIFF_API_KEY=your-veriff-api-key
    VERIFF_BASE_URL=https://stationapi.veriff.com
    VERIFF_WEBHOOK_SECRET=your-veriff-webhook-secret

### Email (Gmail OAuth2 — preferred)

    GMAIL_USER=your@gmail.com
    AUTH_GMAIL_CLIENT_ID=your-client-id.apps.googleusercontent.com
    AUTH_GMAIL_CLIENT_SECRET=your-client-secret
    AUTH_GMAIL_REFRESH_TOKEN=your-refresh-token

### Email (Gmail App Password — simpler fallback)

    GMAIL_USER=your@gmail.com
    GMAIL_APP_PASSWORD=your-app-password

### Google OAuth Login (optional)

    AUTH_GOOGLE_ID=your-google-client-id.apps.googleusercontent.com
    AUTH_GOOGLE_SECRET=your-google-client-secret

### File Storage (Cloudflare R2 / AWS S3 — optional)

    STORAGE_ENDPOINT=https://your-account.r2.cloudflarestorage.com
    STORAGE_ACCESS_KEY=your-access-key
    STORAGE_SECRET_KEY=your-secret-key
    STORAGE_BUCKET=dwellzer-media
    STORAGE_PUBLIC_URL=https://images.yourdomain.com

### Real-time chat (optional)

    NEXT_PUBLIC_SOCKET_URL=https://your-socket-service.railway.app

---

## Railway Variable Checklist

Add these to your Railway service variables:

    DATABASE_URL
    AUTH_SECRET
    AUTH_URL
    NEXT_PUBLIC_APP_URL
    NODE_ENV=production
    PAYSTACK_SECRET_KEY
    PAYSTACK_PUBLIC_KEY
    VERIFF_API_KEY
    VERIFF_BASE_URL
    VERIFF_WEBHOOK_SECRET
    GMAIL_USER
    AUTH_GMAIL_CLIENT_ID
    AUTH_GMAIL_CLIENT_SECRET
    AUTH_GMAIL_REFRESH_TOKEN
    AUTH_GOOGLE_ID
    AUTH_GOOGLE_SECRET
    NEXT_PUBLIC_SOCKET_URL

---

## First Deployment Checklist

- [ ] DATABASE_URL set and database is reachable
- [ ] AUTH_SECRET set (min 32 chars, never reuse across environments)
- [ ] AUTH_URL matches your exact deployment URL
- [ ] PAYSTACK_SECRET_KEY is a live key (sk_live_...) for production
- [ ] VERIFF_API_KEY and VERIFF_WEBHOOK_SECRET are set
- [ ] Email credentials configured
- [ ] prisma migrate deploy has been run
- [ ] Admin account seeded (npm run db:seed) — run once only
- [ ] Paystack webhook: https://yourdomain.com/api/webhooks/paystack
- [ ] Veriff webhook: https://yourdomain.com/api/webhooks/veriff

---

## Admin Accounts (After Seed)

| Role | Email | Password |
|------|-------|----------|
| Platform Admin | nmypillar@gmail.com | Gang1234@ |
| Test Buyer | buyer1@dwelzer.com | Password123! |

Change the admin password immediately after first login via /dashboard/settings.

---

## Post-Deploy Flow Test

1. Visit / — landing page loads
2. Register at /register — new user account created
3. Login at /login — redirected to /dashboard/overview
4. Admin login (nmypillar@gmail.com) — redirected to /admin/overview
5. KYC: /dashboard/kyc — shows Not Submitted state with Start Verification CTA
6. Settings: /dashboard/settings — change password form functional
7. Logout — session cleared, redirected to /

---

## VPS Deployment (Alternative)

For Ubuntu 22.04 + PM2, see ecosystem.config.js in the project root.
Requires: Node.js 20, PostgreSQL 16, PM2, Nginx + SSL (Certbot).

---

## Rollback

    # Roll back last migration
    npx prisma migrate resolve --rolled-back <migration_name>

    # Or revert code + redeploy
    git revert HEAD && git push
