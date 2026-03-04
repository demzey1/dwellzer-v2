# 🏛️ DWELZER — Premium Multi-Portal SaaS Platform

> Nigeria's #1 platform for Real Estate · Hotels · Shortlets · Marketplace · Legal Services

## Tech Stack
- **Framework**: Next.js 14 App Router (TypeScript Strict)
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: Auth.js v5 (Credentials + Google OAuth)
- **Real-time**: Socket.io (auction bidding + chat)
- **Payments/Escrow**: Custom escrow state machine
- **KYC**: Veriff integration
- **Styling**: Tailwind CSS (Royal Trust design system)
- **Animations**: Framer Motion

## Quick Start (Local Dev)

```bash
# 1. Install dependencies
npm install

# 2. Copy and fill environment variables
cp .env.example .env.local

# 3. Push schema to PostgreSQL
npx prisma db push

# 4. Seed with demo data (8 users, 70+ records)
npm run db:seed

# 5. Start dev server
npm run dev
```

## Test Accounts (after seed)

| Email | Password | Tier |
|-------|----------|------|
| lord@dwelzer.com | Password123! | LORD (Full Admin) |
| director@dwelzer.com | Password123! | DIRECTOR |
| executive@dwelzer.com | Password123! | EXECUTIVE |
| realtor@dwelzer.com | Password123! | REALTOR |
| buyer1@dwelzer.com | Password123! | DEALING |
| lawyer@dwelzer.com | Password123! | EXECUTIVE |

## RBAC Tiers

| Tier | Capabilities |
|------|-------------|
| DEALING | Browse, Book Hotels/Shortlets, Buy Marketplace |
| REALTOR | + List Real Estate, Shortlets, Sell Items |
| EXECUTIVE | + Hotel Management, Auction Hosting, Legal Posts |
| DIRECTOR | + Moderation, Admin Panel (limited) |
| LORD | Full platform control |

## Portals
- `/real-estate` — Buy · Rent · List with FAB popup
- `/hotels` — Direct navigation + booking
- `/shortlets` — Direct navigation + booking  
- `/marketplace` — Buy Now + Auction with FAB popup
- `/legal` — Lawyers + Legal Info with FAB popup
- `/dashboard` — User dashboard (stats, escrow, bookings)
- `/admin` — DIRECTOR+ admin panel

## Key Features
- ✅ Full Prisma schema with 15 models
- ✅ Auth.js v5 (Credentials + Google OAuth + JWT)
- ✅ Middleware RBAC enforcement
- ✅ Escrow state machine (7 states, atomic transitions)
- ✅ Auction engine with anti-sniping (3 max resets)
- ✅ Booking availability engine
- ✅ Socket.io real-time (chat + live auction bids)
- ✅ Veriff KYC integration
- ✅ Multi-step listing form
- ✅ Portal-specific FAB with context menus
- ✅ Glassmorphic navbar with portal switcher
- ✅ Responsive mobile-first design
- ✅ Immutable transaction audit log
