// DWELLZER — Admin SiteConfig API
// GET  /api/admin/site-config  → returns all config keys as { key: value } object
// PATCH /api/admin/site-config → upserts provided key-value pairs (partial updates OK)
//
// Managed keys (all optional, defaults shown in admin form):
//   site_name      — display name (default: DWELLZER)
//   site_tagline   — hero tagline
//   about_text     — About modal body text
//   contact_email  — public support email
//   twitter_url    — https://twitter.com/...
//   instagram_url  — https://instagram.com/...
//   facebook_url   — https://facebook.com/...
//   founded_year   — e.g. "2024"
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const ALLOWED_KEYS = [
  "site_name",
  "site_tagline",
  "about_text",
  "contact_email",
  "twitter_url",
  "instagram_url",
  "facebook_url",
  "founded_year",
] as const;

type AllowedKey = (typeof ALLOWED_KEYS)[number];

const patchSchema = z.object(
  Object.fromEntries(ALLOWED_KEYS.map((k) => [k, z.string().max(2000).optional()]))
);

// ─── GET — read all config ────────────────────────────────────────────────────
export async function GET(_req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  const rows = await prisma.siteConfig.findMany({
    where: { key: { in: [...ALLOWED_KEYS] } },
    select: { key: true, value: true },
  });

  const config: Record<string, string> = {};
  for (const row of rows) config[row.key] = row.value;

  return NextResponse.json({ success: true, data: config });
}

// ─── PATCH — upsert provided keys ────────────────────────────────────────────
export async function PATCH(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  const body   = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Validation failed", details: parsed.error.errors },
      { status: 400 }
    );
  }

  const updates = parsed.data as Partial<Record<AllowedKey, string>>;
  const entries = Object.entries(updates).filter(
    ([, v]) => v !== undefined && v !== null
  ) as [AllowedKey, string][];

  if (entries.length === 0) {
    return NextResponse.json({ success: false, error: "No fields to update" }, { status: 400 });
  }

  // Upsert each key individually — prisma doesn't support bulk upsert with differing data
  await Promise.all(
    entries.map(([key, value]) =>
      prisma.siteConfig.upsert({
        where:  { key },
        create: { key, value },
        update: { value },
      })
    )
  );

  return NextResponse.json({ success: true, message: `${entries.length} setting(s) saved` });
}
