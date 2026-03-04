// DWELLZER — Premium Landing Page
import Link from "next/link";
import { Building2, Hotel, ShoppingBag, Scale, MapPin, Shield, Zap, ArrowRight, CheckCircle, Star, Mail, Twitter, Instagram, Facebook } from "lucide-react";
import { prisma } from "@/lib/prisma";

async function getSiteConfig(): Promise<Record<string, string>> {
  try {
    const rows = await prisma.siteConfig.findMany({ select: { key: true, value: true } });
    const cfg: Record<string, string> = {};
    for (const r of rows) cfg[r.key] = r.value;
    return cfg;
  } catch { return {}; }
}

async function getStats() {
  try {
    const [listings, hotels, items, users] = await Promise.all([
      prisma.realEstateListing.count({ where: { status: "LISTED" } }),
      prisma.hotel.count({ where: { status: "LISTED" } }),
      prisma.marketplaceItem.count({ where: { status: "PUBLISHED" } }),
      prisma.user.count(),
    ]);
    return { listings, hotels, items, users };
  } catch { return { listings: 0, hotels: 0, items: 0, users: 0 }; }
}

const portals = [
  {
    href: "/real-estate", icon: Building2, label: "Real Estate",
    desc: "Buy, rent or sell premium properties across Nigeria with full escrow protection.",
    color: "from-blue-500/10 to-blue-700/5", border: "border-blue-700/30", iconBg: "bg-blue-500/10",
    actions: ["Buy Property", "Rent Space", "List Property"],
  },
  {
    href: "/hotels", icon: Hotel, label: "Hotels",
    desc: "Book 3–5 star hotels from Lagos to Abuja. Instant confirmation, instant escrow.",
    color: "from-emerald-500/10 to-emerald-700/5", border: "border-emerald-700/30", iconBg: "bg-emerald-500/10",
    actions: ["Search Hotels", "View Rooms", "Book Now"],
  },
  {
    href: "/shortlets", icon: MapPin, label: "Shortlets",
    desc: "Short-stay apartments and holiday lets. Perfect for work trips and getaways.",
    color: "from-purple-500/10 to-purple-700/5", border: "border-purple-700/30", iconBg: "bg-purple-500/10",
    actions: ["Browse Stays", "Check Dates", "Instant Book"],
  },
  {
    href: "/marketplace", icon: ShoppingBag, label: "Marketplace",
    desc: "Buy, sell & auction premium items. Live auctions with real-time bidding.",
    color: "from-orange-500/10 to-orange-700/5", border: "border-orange-700/30", iconBg: "bg-orange-500/10",
    actions: ["Shop Now", "Live Auctions", "Sell Items"],
  },
  {
    href: "/legal", icon: Scale, label: "Legal Portal",
    desc: "Find verified lawyers and trusted legal guidance for property matters.",
    color: "from-rose-500/10 to-rose-700/5", border: "border-rose-700/30", iconBg: "bg-rose-500/10",
    actions: ["Find Lawyers", "Legal Articles", "Book Consult"],
  },
];

const trustPoints = [
  { icon: Shield, label: "Escrow Protection", desc: "Every transaction is held in secure escrow until delivery conditions are fully met." },
  { icon: Zap, label: "KYC Verified", desc: "All sellers and agents pass Veriff identity verification before listing." },
  { icon: Star, label: "Tier System", desc: "Five-tier platform from free browsing to full enterprise control." },
];

export default async function HomePage() {
  const [stats, cfg] = await Promise.all([getStats(), getSiteConfig()]);

  return (
    <div className="min-h-screen">

      {/* HERO */}
      <section className="relative overflow-hidden py-28 px-4 md:py-40">
        <div className="absolute inset-0" style={{ background: "linear-gradient(160deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)" }} />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full opacity-20"
          style={{ background: "radial-gradient(ellipse, rgba(212,175,55,0.3) 0%, transparent 70%)" }} />

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2.5 border border-gold/30 bg-gold/5 rounded-full px-5 py-2 text-sm mb-8">
            <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
            <span className="text-gold font-medium">Discover · Connect · Stay · Own Worldwide</span>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl md:text-7xl font-bold text-white leading-tight tracking-tight mb-6">
            Your World.<br />
            <span className="gold-text">One Platform.</span>
          </h1>

          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            Real Estate · Hotels · Shortlets · Marketplace & Auctions · Legal Services —
            all secured by escrow, powered by KYC.
          </p>

          <div className="flex flex-wrap gap-4 justify-center">
            <Link href="/real-estate" className="btn-gold text-base px-8 py-3.5 flex items-center gap-2">
              Explore Properties <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/register" className="btn-outline text-base px-8 py-3.5">
              Create Free Account
            </Link>
          </div>

          <div className="flex flex-wrap justify-center gap-8 mt-16">
            {[
              { value: `${stats.listings}+`, label: "Properties" },
              { value: `${stats.hotels}+`, label: "Hotels" },
              { value: `${stats.items}+`, label: "Market Items" },
              { value: `${stats.users}+`, label: "Members" },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-3xl font-bold gold-text">{s.value}</div>
                <div className="text-muted-foreground text-sm mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PORTALS */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mb-4">Choose Your Portal</h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">One account. Five portals. Everything connected.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {portals.map((portal) => {
              const Icon = portal.icon;
              return (
                <Link key={portal.href} href={portal.href}
                  className={`group dwelzer-card p-6 bg-gradient-to-br ${portal.color} ${portal.border} hover:border-gold/50 hover:-translate-y-1 transition-all duration-200`}>
                  <div className={`p-3 rounded-xl ${portal.iconBg} border border-gold/10 w-fit mb-4 group-hover:border-gold/30 transition-colors`}>
                    <Icon className="h-6 w-6 text-gold" />
                  </div>
                  <h3 className="font-display font-bold text-white text-xl mb-2 group-hover:text-gold transition-colors">{portal.label}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed mb-4">{portal.desc}</p>
                  <div className="flex flex-wrap gap-2">
                    {portal.actions.map((a) => (
                      <span key={a} className="text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-muted-foreground">{a}</span>
                    ))}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* TRUST */}
      <section className="py-24 px-4 border-t border-border">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-display text-3xl font-bold text-center text-white mb-14">Built on Trust</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {trustPoints.map((t) => {
              const Icon = t.icon;
              return (
                <div key={t.label} className="text-center dwelzer-card p-8 hover:border-gold/30 transition-colors">
                  <div className="flex justify-center mb-5">
                    <div className="p-4 rounded-2xl bg-gold/10 border border-gold/20">
                      <Icon className="h-8 w-8 text-gold" />
                    </div>
                  </div>
                  <h3 className="font-bold text-white text-lg mb-3">{t.label}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{t.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* TIERS */}
      <section className="py-24 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="font-display text-3xl font-bold text-white mb-4">Start Free. Scale Up.</h2>
          <p className="text-muted-foreground mb-12">Five tiers designed for every user — from buyer to platform lord.</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { tier: "Dealing", price: "Free", desc: "Browse & Book" },
              { tier: "Realtor", price: "$29/mo", desc: "List Properties" },
              { tier: "Executive", price: "$99/mo", desc: "Full Access" },
              { tier: "Director", price: "$249/mo", desc: "Admin Tools" },
              { tier: "Lord", price: "Enterprise", desc: "Full Control" },
            ].map((t, i) => (
              <div key={t.tier} className={`dwelzer-card p-4 ${i === 4 ? "border-gold/40 bg-gold/5" : ""} text-center`}>
                <div className={`text-xs font-bold mb-2 ${i === 4 ? "gold-text" : "text-muted-foreground"}`}>{t.tier.toUpperCase()}</div>
                <div className={`font-bold text-sm ${i === 4 ? "gold-text" : "text-white"}`}>{t.price}</div>
                <div className="text-xs text-muted-foreground mt-1">{t.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4 text-center">
        <div className="max-w-2xl mx-auto dwelzer-card border-gold/30 bg-gold/5 p-14">
          <div className="flex justify-center mb-5">
            <div className="p-3 rounded-xl bg-gold/20 border border-gold/30">
              <Building2 className="h-8 w-8 text-gold" />
            </div>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mb-4">Ready to get started?</h2>
          <p className="text-muted-foreground mb-8 leading-relaxed">Create your free DEALING account in under 2 minutes. No credit card required.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register" className="btn-gold text-base px-10 py-3.5">Get Started Free</Link>
            <Link href="/real-estate" className="btn-outline text-base px-10 py-3.5">Browse Properties</Link>
          </div>
          <div className="flex justify-center gap-6 mt-8">
            {["No credit card", "Free forever", "KYC protected"].map((f) => (
              <div key={f} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle className="h-3.5 w-3.5 text-gold" /> {f}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="py-24 px-4 border-t border-border">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 border border-gold/30 bg-gold/5 rounded-full px-4 py-1.5 text-xs text-gold mb-6">
            About Dwellzer
          </div>
          <h2 className="font-display text-3xl font-bold text-white mb-6">Built for Nigeria. Built for the Future.</h2>
          <p className="text-muted-foreground leading-relaxed text-base">
            {cfg.about_text || "Dwellzer is Nigeria's premier platform connecting buyers, renters, sellers, and legal professionals across real estate, travel, and marketplace transactions. Every deal is escrow-protected and every user identity-verified — so you can transact with complete confidence."}
          </p>
          {cfg.founded_year && <p className="text-xs text-muted-foreground mt-4">Founded {cfg.founded_year} · Registered in Nigeria</p>}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border py-10 px-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <img src="/logo.png" alt="Dwelzer" className="h-8 w-auto" />
          <div className="flex flex-wrap justify-center gap-5 text-xs text-muted-foreground">
            <Link href="/real-estate" className="hover:text-white transition-colors">Real Estate</Link>
            <Link href="/hotels" className="hover:text-white transition-colors">Hotels</Link>
            <Link href="/shortlets" className="hover:text-white transition-colors">Shortlets</Link>
            <Link href="/marketplace" className="hover:text-white transition-colors">Marketplace</Link>
            <Link href="/legal" className="hover:text-white transition-colors">Legal</Link>
            <a href={`mailto:${cfg.contact_email || "support@dwellzer.com"}`} className="hover:text-white transition-colors flex items-center gap-1">
              <Mail className="h-3 w-3" />{cfg.contact_email || "support@dwellzer.com"}
            </a>
          </div>
          <div className="flex items-center gap-3">
            {cfg.twitter_url && <a href={cfg.twitter_url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-white transition-colors"><Twitter className="h-4 w-4" /></a>}
            {cfg.instagram_url && <a href={cfg.instagram_url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-white transition-colors"><Instagram className="h-4 w-4" /></a>}
            {cfg.facebook_url && <a href={cfg.facebook_url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-white transition-colors"><Facebook className="h-4 w-4" /></a>}
          </div>
        </div>
        <div className="max-w-5xl mx-auto mt-6 pt-6 border-t border-border text-center text-xs text-muted-foreground">
          © {cfg.founded_year || "2024"}–{new Date().getFullYear()} Dwellzer. All rights reserved. All transactions are escrow-protected.
        </div>
      </footer>
    </div>
  );
}
