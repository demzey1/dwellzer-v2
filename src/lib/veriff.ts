// DWELLZER — Veriff KYC SDK Wrapper
// All Veriff API calls go through here. Never call Veriff directly elsewhere.
//
// Veriff session lifecycle:
//   1. POST /v1/sessions      → get { id, url, sessionToken }
//   2. Redirect user to url   → Veriff collects docs + selfie
//   3. Veriff POSTs webhook   → we verify HMAC + call processKYCDecision
//
// Webhook signature: HMAC-SHA256 of raw JSON body with VERIFF_API_KEY
// Header: x-hmac-signature (lowercase hex)

const VERIFF_API_KEY  = process.env.VERIFF_API_KEY!;
const VERIFF_BASE_URL = process.env.VERIFF_BASE_URL ?? "https://stationapi.veriff.com";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface VeriffSession {
  id:           string;  // Veriff session UUID — stored as veriffSessionId
  url:          string;  // Hosted verification URL to redirect the user to
  sessionToken: string;
  baseUrl:      string;
}

export type VeriffDocumentType =
  | "PASSPORT"
  | "ID_CARD"
  | "DRIVERS_LICENSE"
  | "RESIDENCE_PERMIT";

/** Veriff's decision status values (from webhook payload). */
export type VeriffDecisionStatus =
  | "approved"
  | "declined"
  | "resubmission_requested"
  | "abandoned"
  | "expired";

// ─────────────────────────────────────────────────────────────────────────────
// CREATE SESSION
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Create a Veriff verification session.
 * Returns the session URL to redirect the user to and the session ID to store.
 *
 * Veriff API docs: POST /v1/sessions
 */
export async function createVeriffSession(params: {
  userId:       string;
  firstName:    string;
  lastName:     string;
  documentType: VeriffDocumentType;
  country:      string;       // ISO 3166-1 alpha-2, e.g. "NG", "GB"
  callbackUrl:  string;       // Where Veriff redirects user after completion
}): Promise<VeriffSession> {
  const body = {
    verification: {
      callback:   params.callbackUrl,
      vendorData: params.userId,          // Echoed back in webhook — used to find user
      timestamp:  new Date().toISOString(),
      person: {
        firstName: params.firstName,
        lastName:  params.lastName,
      },
      document: {
        type:    params.documentType,
        country: params.country.toUpperCase(),
      },
    },
  };

  const res = await fetch(`${VERIFF_BASE_URL}/v1/sessions`, {
    method:  "POST",
    headers: {
      Authorization:  `Bearer ${VERIFF_API_KEY}`,
      "Content-Type": "application/json",
      "X-AUTH-CLIENT": VERIFF_API_KEY,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Veriff session creation failed (${res.status}): ${text}`);
  }

  const json = await res.json();

  if (json.status !== "success" || !json.verification?.id) {
    throw new Error(`Veriff returned unexpected response: ${JSON.stringify(json)}`);
  }

  return {
    id:           json.verification.id,
    url:          json.verification.url,
    sessionToken: json.verification.sessionToken ?? "",
    baseUrl:      json.verification.baseUrl ?? "https://alchemy.veriff.com",
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// WEBHOOK SIGNATURE VERIFICATION
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Verify a Veriff webhook signature.
 * Veriff signs the raw JSON body with HMAC-SHA256 using the API key.
 * The signature is in the x-hmac-signature header (lowercase hex).
 */
export async function verifyVeriffSignature(
  rawBody: string,
  signature: string
): Promise<boolean> {
  const encoder = new TextEncoder();
  const key     = await crypto.subtle.importKey(
    "raw",
    encoder.encode(VERIFF_API_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(rawBody));
  const hex = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return hex === signature.toLowerCase();
}

// ─────────────────────────────────────────────────────────────────────────────
// STATUS MAPPING
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Map a Veriff webhook decision to our internal processKYCDecision input.
 * Returns null if the status is not a final decision (e.g. "started").
 */
export function mapVeriffDecision(
  veriffStatus: string
): "approved" | "rejected" | "needs_more_info" | null {
  switch (veriffStatus) {
    case "approved":                return "approved";
    case "declined":                return "rejected";
    case "resubmission_requested":  return "needs_more_info";
    // abandoned / expired — not a reviewable decision; we ignore these
    default:                        return null;
  }
}
