// DWELLZER — Register Page (3-step: Details → OTP → Done)
"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Building2, Check, Mail, ArrowRight, Eye, EyeOff } from "lucide-react";

type Step = "details" | "verify" | "done";

export default function RegisterPage() {
  const [step, setStep]         = useState<Step>("details");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", password: "" });
  const [otp, setOtp]           = useState("");
  const [devCode, setDevCode]   = useState("");
  const router = useRouter();

  // Step 1 — Register
  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res  = await fetch("/api/v1/auth/register", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(formData),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      if (json.devCode) setDevCode(json.devCode);
      setStep("verify");
    } catch (err: any) {
      setError(err.message ?? "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  // Step 2 — Verify OTP
  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res  = await fetch("/api/v1/auth/otp", {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email: formData.email, code: otp, type: "VERIFY_EMAIL" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      // Auto sign-in after email verified
      await signIn("credentials", { email: formData.email, password: formData.password, redirect: false });
      setStep("done");
      setTimeout(() => router.push("/dashboard/overview"), 1500);
    } catch (err: any) {
      setError(err.message ?? "Verification failed");
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    setError("");
    await fetch("/api/v1/auth/otp", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ email: formData.email, type: "VERIFY_EMAIL" }),
    });
  }

  const stepLabels = ["Account Details", "Verify Email", "Done"];
  const stepIdx    = step === "details" ? 0 : step === "verify" ? 1 : 2;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <img src="/logo.png" alt="Dwelzer" className="h-12 w-auto" />
          </Link>
          <h1 className="text-xl font-bold text-white">Create your account</h1>
          <p className="text-muted-foreground text-sm mt-1">Join DWELLZER — free forever for buyers</p>
        </div>

        {/* Step bar */}
        <div className="flex items-center justify-between mb-8 px-4">
          {stepLabels.map((label, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5 flex-1">
              <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                i < stepIdx ? "bg-gold text-navy" : i === stepIdx ? "bg-gold/20 border-2 border-gold text-gold" : "bg-navy-800 border border-border text-muted-foreground"
              }`}>
                {i < stepIdx ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span className={`text-xs font-medium hidden sm:block ${i === stepIdx ? "text-gold" : "text-muted-foreground"}`}>{label}</span>
              {i < stepLabels.length - 1 && (
                <div className="absolute" style={{ display: "none" }} />
              )}
            </div>
          ))}
        </div>

        <div className="dwelzer-card p-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4 text-sm text-red-400">{error}</div>
          )}

          {/* ── Step 1: Details ── */}
          {step === "details" && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-white block mb-1.5">Full Name</label>
                <input
                  required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="dwelzer-input w-full" placeholder="Adebayo Okafor"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-white block mb-1.5">Email Address</label>
                <input
                  type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="dwelzer-input w-full" placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-white block mb-1.5">Phone Number</label>
                <input
                  value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="dwelzer-input w-full" placeholder="+234 800 000 0000"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-white block mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"} required minLength={8}
                    value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="dwelzer-input w-full pr-10" placeholder="Min 8 chars, 1 uppercase, 1 number"
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading} className="btn-gold w-full flex items-center justify-center gap-2 py-3 mt-2">
                {loading ? "Creating Account…" : <><span>Continue</span><ArrowRight className="h-4 w-4" /></>}
              </button>
              <p className="text-xs text-muted-foreground text-center">
                Already have an account? <Link href="/login" className="text-gold hover:underline">Sign in</Link>
              </p>
            </form>
          )}

          {/* ── Step 2: Verify Email ── */}
          {step === "verify" && (
            <form onSubmit={handleVerify} className="space-y-5">
              <div className="text-center py-2">
                <div className="h-14 w-14 rounded-2xl bg-gold/10 border border-gold/20 flex items-center justify-center mx-auto mb-3">
                  <Mail className="h-7 w-7 text-gold" />
                </div>
                <h2 className="font-semibold text-white mb-1">Check your inbox</h2>
                <p className="text-sm text-muted-foreground">We sent a 6-digit code to<br /><span className="text-white font-medium">{formData.email}</span></p>
                {devCode && (
                  <div className="mt-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-2">
                    <p className="text-xs text-yellow-400">Dev mode — your code: <span className="font-mono font-bold text-yellow-300">{devCode}</span></p>
                  </div>
                )}
              </div>
              <div>
                <label className="text-sm font-medium text-white block mb-1.5">Verification Code</label>
                <input
                  required maxLength={6} minLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  className="dwelzer-input w-full text-center text-2xl font-mono tracking-[0.4em]"
                  placeholder="000000"
                />
              </div>
              <button type="submit" disabled={loading || otp.length !== 6} className="btn-gold w-full flex items-center justify-center gap-2 py-3">
                {loading ? "Verifying…" : <><span>Verify Email</span><Check className="h-4 w-4" /></>}
              </button>
              <p className="text-xs text-muted-foreground text-center">
                Didn't get it?{" "}
                <button type="button" onClick={resendOtp} className="text-gold hover:underline">Resend code</button>
              </p>
            </form>
          )}

          {/* ── Step 3: Done ── */}
          {step === "done" && (
            <div className="text-center py-4">
              <div className="h-16 w-16 rounded-full bg-green-500/15 border-2 border-green-500/40 flex items-center justify-center mx-auto mb-4">
                <Check className="h-8 w-8 text-green-400" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">You're in!</h2>
              <p className="text-sm text-muted-foreground">Email verified. Redirecting to your dashboard…</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
