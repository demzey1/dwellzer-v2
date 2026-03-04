// DWELLZER — Legal Portal with Demo Fallback
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Scale, BookOpen, MapPin, Star, Shield, Clock, CheckCircle } from "lucide-react";

export const metadata = { title: "Legal Services — Dwellzer" };

const DEMO_LAWYERS = [
  {
    id: "demo-l1", name: "Barr. Chukwuemeka Obi", specialization: "Property Law & Conveyancing",
    city: "Lagos", experience: "14 years", rating: 4.9, consultations: 312,
    services: ["C of O Verification", "Property Transfer", "Tenancy Agreements"],
    initials: "CO", available: true,
  },
  {
    id: "demo-l2", name: "Barr. Amina Hassan", specialization: "Real Estate & Commercial Law",
    city: "Abuja", experience: "11 years", rating: 4.8, consultations: 241,
    services: ["Due Diligence", "Corporate Property", "Estate Planning"],
    initials: "AH", available: true,
  },
  {
    id: "demo-l3", name: "Barr. Tunde Adewale", specialization: "Dispute Resolution & Arbitration",
    city: "Lagos", experience: "17 years", rating: 4.7, consultations: 189,
    services: ["Property Disputes", "Mediation", "Litigation"],
    initials: "TA", available: false,
  },
  {
    id: "demo-l4", name: "Barr. Ngozi Okonkwo", specialization: "Family & Inheritance Law",
    city: "Port Harcourt", experience: "9 years", rating: 4.6, consultations: 158,
    services: ["Wills & Probate", "Inheritance Disputes", "Land Rights"],
    initials: "NO", available: true,
  },
];

const DEMO_SERVICES = [
  {
    id: "demo-s1", title: "Tenancy Agreement Drafting", category: "Document Services",
    price: "₦35,000", duration: "2–3 business days", description: "Professionally drafted tenancy agreements compliant with Lagos and Federal tenancy laws. Includes landlord protections, termination clauses, and renewal provisions.",
    emoji: "📄", features: ["Legally binding", "State-compliant", "Revision included"],
  },
  {
    id: "demo-s2", title: "Property Due Diligence", category: "Verification Services",
    price: "₦85,000", duration: "5–7 business days", description: "Comprehensive title search, land registry verification, and ownership history check. Protects you from fraudulent property transactions.",
    emoji: "🔍", features: ["Title search", "Land registry check", "Ownership history"],
  },
  {
    id: "demo-s3", title: "Dispute Mediation", category: "Dispute Resolution",
    price: "₦120,000", duration: "Scheduled session", description: "Professional mediation for landlord-tenant disputes, property boundary conflicts, and inheritance disagreements. Faster and less costly than litigation.",
    emoji: "⚖️", features: ["Neutral mediator", "Binding agreement", "Confidential"],
  },
  {
    id: "demo-s4", title: "Sale & Purchase Agreement", category: "Document Services",
    price: "₦65,000", duration: "3–4 business days", description: "Detailed sale/purchase agreements for residential and commercial properties. Escrow-ready documentation for Dwellzer transactions.",
    emoji: "🤝", features: ["Escrow-compatible", "Full terms coverage", "Stamp duty ready"],
  },
];

const DEMO_ARTICLES = [
  { id: "demo-a1", title: "How to Verify a Land Title in Nigeria (C of O vs R of O)", readTime: "8 min", date: "Feb 2024", emoji: "📚" },
  { id: "demo-a2", title: "Escrow in Nigerian Real Estate Transactions", readTime: "5 min", date: "Jan 2024", emoji: "📝" },
  { id: "demo-a3", title: "Your Rights as a Tenant Under Nigerian Law", readTime: "6 min", date: "Dec 2023", emoji: "📋" },
];

async function getLegalData() {
  const [lawyers, services, articles] = await Promise.all([
    prisma.legalEntry.findMany({
      where: { status: "PUBLISHED", type: "LAWYER" },
      include: { author: { select: { name: true, avatar: true } } },
      orderBy: { publishedAt: "desc" }, take: 8,
    }),
    prisma.legalEntry.findMany({
      where: { status: "PUBLISHED", type: "LEGAL_INFO" },
      orderBy: { publishedAt: "desc" }, take: 6,
    }),
    prisma.legalEntry.findMany({
      where: { status: "PUBLISHED", type: "LEGAL_INFO" },
      orderBy: { publishedAt: "desc" }, take: 4,
    }),
  ]);
  return {
    lawyers, services, articles,
    isEmpty: lawyers.length === 0 && services.length === 0,
  };
}

export default async function LegalPage({ searchParams }: { searchParams: Record<string, string> }) {
  const tab = searchParams.tab ?? "lawyers";
  const { lawyers, services, articles, isEmpty } = await getLegalData();

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="font-display text-4xl font-bold text-white mb-2">Legal Services</h1>
        <p className="text-muted-foreground">Verified lawyers and trusted legal guidance for property matters</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-3 mb-8 flex-wrap">
        {[["lawyers", "Find Lawyers", Scale], ["services", "Legal Services", Shield], ["articles", "Legal Articles", BookOpen]].map(([val, label, Icon]) => (
          <Link key={val} href={`/legal?tab=${val}`}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === val ? "bg-gold text-navy-900" : "border border-border text-muted-foreground hover:text-white"
            }`}>
            {/*@ts-ignore*/}
            <Icon className="h-4 w-4" /> {label}
          </Link>
        ))}
      </div>

      {isEmpty && (
        <div className="flex items-center gap-2 bg-gold/5 border border-gold/20 rounded-xl px-4 py-3 mb-6">
          <span className="text-xs font-semibold text-gold px-2 py-0.5 bg-gold/10 rounded-full border border-gold/30">DEMO</span>
          <p className="text-xs text-muted-foreground">Sample legal services — real listings reviewed by admin before going live.</p>
        </div>
      )}

      {/* Lawyers tab */}
      {tab === "lawyers" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(isEmpty ? DEMO_LAWYERS : lawyers.map((l) => ({
            id: l.id, name: l.title, specialization: l.content.slice(0, 60) + "…",
            city: "Nigeria", experience: "Verified", rating: 4.8, consultations: 100,
            services: [], initials: l.title[0], available: true,
          }))).map((lawyer) => (
            <div key={lawyer.id} className="dwelzer-card p-5 hover:border-gold/40 transition-colors">
              <div className="flex items-start gap-4">
                <div className="h-12 w-12 rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center text-gold font-bold text-lg shrink-0">
                  {lawyer.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-semibold text-white text-sm">{lawyer.name}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${lawyer.available ? "bg-green-900/30 text-green-400 border border-green-700/30" : "bg-gray-800 text-gray-400"}`}>
                      {lawyer.available ? "Available" : "Busy"}
                    </span>
                  </div>
                  <p className="text-xs text-gold mb-1">{lawyer.specialization}</p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{lawyer.city}</span>
                    <span className="flex items-center gap-1"><Star className="h-3 w-3 text-gold fill-gold" />{lawyer.rating}</span>
                    <span>{lawyer.experience}</span>
                  </div>
                  {(lawyer.services as string[]).length > 0 && (
                    <div className="flex gap-1.5 flex-wrap mb-3">
                      {(lawyer.services as string[]).map((s) => (
                        <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-navy-800 text-muted-foreground border border-border">{s}</span>
                      ))}
                    </div>
                  )}
                  <button className="btn-gold text-xs px-4 py-1.5 w-full">Book Consultation</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Services tab */}
      {tab === "services" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(isEmpty ? DEMO_SERVICES : []).map((svc) => (
            <div key={svc.id} className="dwelzer-card p-5 hover:border-gold/40 transition-colors">
              <div className="flex items-start gap-4">
                <div className="h-12 w-12 rounded-xl bg-gold/10 border border-gold/20 flex items-center justify-center text-2xl shrink-0">{svc.emoji}</div>
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-1 gap-2">
                    <h3 className="font-semibold text-white text-sm">{svc.title}</h3>
                    <span className="text-base font-bold gold-text shrink-0">{svc.price}</span>
                  </div>
                  <p className="text-xs text-gold mb-2">{svc.category}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed mb-3">{svc.description}</p>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {svc.features.map((f) => (
                      <span key={f} className="flex items-center gap-1 text-xs text-green-400">
                        <CheckCircle className="h-3 w-3" /> {f}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{svc.duration}</span>
                    <button className="btn-gold text-xs px-4 py-1.5">Get Started</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {!isEmpty && services.map((svc) => (
            <div key={svc.id} className="dwelzer-card p-5 hover:border-gold/40 transition-colors">
              <h3 className="font-semibold text-white mb-2">{svc.title}</h3>
              <p className="text-xs text-muted-foreground line-clamp-3">{svc.content}</p>
            </div>
          ))}
        </div>
      )}

      {/* Articles tab */}
      {tab === "articles" && (
        <div className="space-y-4">
          {(isEmpty ? DEMO_ARTICLES : articles.map((a) => ({
            id: a.id, title: a.title, readTime: "5 min", date: "2024", emoji: "📚",
          }))).map((art) => (
            <div key={art.id} className="dwelzer-card p-5 flex items-center gap-4 hover:border-gold/40 transition-colors cursor-pointer">
              <div className="h-12 w-12 rounded-xl bg-gold/10 border border-gold/20 flex items-center justify-center text-2xl shrink-0">{art.emoji}</div>
              <div className="flex-1">
                <h3 className="font-semibold text-white text-sm mb-1">{art.title}</h3>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{art.readTime} read</span>
                  <span>{art.date}</span>
                </div>
              </div>
              <BookOpen className="h-4 w-4 text-gold shrink-0" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
