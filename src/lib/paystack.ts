// DWELLZER — Paystack SDK Wrapper
// All Paystack API calls go through here. Never call Paystack directly elsewhere.

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY!;
const BASE_URL = "https://api.paystack.co";

interface PaystackResponse<T> {
  status:  boolean;
  message: string;
  data:    T;
}

interface InitializeData {
  authorization_url: string;
  access_code:       string;
  reference:         string;
}

interface VerifyData {
  status:     string; // "success" | "failed" | "abandoned"
  reference:  string;
  amount:     number; // in kobo
  currency:   string;
  paid_at:    string;
  metadata:   Record<string, unknown>;
  customer: {
    email: string;
  };
}

async function paystackRequest<T>(
  method: "GET" | "POST",
  path: string,
  body?: Record<string, unknown>
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      Authorization:  `Bearer ${PAYSTACK_SECRET}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const json: PaystackResponse<T> = await res.json();

  if (!json.status) {
    throw new Error(json.message ?? "Paystack request failed");
  }

  return json.data;
}

/**
 * Initialize a Paystack transaction.
 * amount must be in the smallest currency unit (kobo for NGN, cents for USD).
 * Returns the authorization_url to redirect the user to, plus the reference.
 */
export async function paystackInitialize(params: {
  email:       string;
  amountKobo:  number;
  currency:    string;
  reference:   string;
  callbackUrl: string;
  metadata?:   Record<string, unknown>;
}): Promise<InitializeData> {
  return paystackRequest<InitializeData>("POST", "/transaction/initialize", {
    email:        params.email,
    amount:       params.amountKobo,
    currency:     params.currency,
    reference:    params.reference,
    callback_url: params.callbackUrl,
    metadata:     params.metadata ?? {},
  });
}

/**
 * Verify a transaction by reference.
 * Always call this server-side — NEVER trust the client's callback alone.
 */
export async function paystackVerify(reference: string): Promise<VerifyData> {
  return paystackRequest<VerifyData>("GET", `/transaction/verify/${reference}`);
}

/**
 * Convert a Decimal/number price to kobo (or smallest unit).
 * NGN: multiply by 100 (kobo)
 * USD: multiply by 100 (cents)
 * GBP: multiply by 100 (pence)
 */
export function toSmallestUnit(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Verify a Paystack webhook signature.
 * Returns true if the X-Paystack-Signature header matches the HMAC-SHA512
 * of the raw body with the secret key.
 */
export async function verifyWebhookSignature(
  rawBody: string,
  signature: string
): Promise<boolean> {
  const encoder = new TextEncoder();
  const key     = await crypto.subtle.importKey(
    "raw",
    encoder.encode(PAYSTACK_SECRET),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"]
  );
  const mac     = await crypto.subtle.sign("HMAC", key, encoder.encode(rawBody));
  const hex     = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return hex === signature;
}
