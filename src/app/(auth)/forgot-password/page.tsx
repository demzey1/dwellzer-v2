// DWELLZER — Forgot Password (2-step: Email → OTP → New Password)
"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, ArrowRight, Mail, Lock, Eye, EyeOff, Check } from "lucide-react";

type Step = "email" | "code" | "password" | "done";

export default function ForgotPasswordPage() {
  const [step, setStep]       = useState<Step>("email");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [email, setEmail]     = useState("");
  const [code, setCode]       = useState("");
  const [newPw, setNewPw]     = useState("");
  const [showPw, setShowPw]   = useState(false);
  const [devCode, setDevCode] = useState("");
  const router = useRouter();

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res  = await fetch("/api/v1/auth/otp", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, type: "RESET_PASSWORD" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      if (json.devCode) setDevCode(json.devCode);
      setStep("code");
    } catch (err: any) {
      setError(err.message ?? "Failed to send code");
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res  = await fetch("/api/v1/auth/otp", {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, code, type: "RESET_PASSWORD" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setStep("password");
    } catch (err: any) {
      setError(err.message ?? "Invalid code");
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res  = await fetch("/api/v1/auth/reset-password", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, code, newPassword: newPw }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setStep("done");
      setTimeout(() => router.push("/login"), 2500);
    } catch (err: any) {
      setError(err.message ?? "Failed to reset password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <div className="h-10 w-10 rounded-xl bg-gold flex items-center justify-center shadow-gold/20 shadow-lg">
              <Building2 className="h-6 w-6 text-navy" />
            </div>
            <span className="font-display font-bold text-2xl gold-text">DWELLZER</span>
          </Link>
          <h1 className="text-xl font-bold text-white">Reset your password</h1>
          <p className="text-muted-foreground text-sm mt-1">We'll send a 6-digit code to your email</p>
        </div>

        <div className="dwelzer-card p-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4 text-sm text-red-400">{error}</div>
          )}

          {step === "email" && (
            <form onSubmit={sendCode} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-white block mb-1.5">Email Address</label>
                <input
                  type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  className="dwelzer-input w-full" placeholder="you@example.com"
                />
              </div>
              <button type="submit" disabled={loading} className="btn-gold w-full flex items-center justify-center gap-2 py-3">
                {loading ? "Sending…" : <><span>Send Reset Code</span><ArrowRight className="h-4 w-4" /></>}
              </button>
              <p className="text-xs text-center text-muted-foreground">
                <Link href="/login" className="text-gold hover:underline">← Back to sign in</Link>
              </p>
            </form>
          )}

          {step === "code" && (
            <form onSubmit={verifyCode} className="space-y-5">
              <div className="text-center py-2">
                <div className="h-14 w-14 rounded-2xl bg-gold/10 border border-gold/20 flex items-center justify-center mx-auto mb-3">
                  <Mail className="h-7 w-7 text-gold" />
                </div>
                <p className="text-sm text-muted-foreground">Code sent to <span className="text-white font-medium">{email}</span></p>
                {devCode && (
                  <div className="mt-2 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-2">
                    <p className="text-xs text-yellow-400">Dev mode — code: <span className="font-mono font-bold text-yellow-300">{devCode}</span></p>
                  </div>
                )}
              </div>
              <div>
                <label className="text-sm font-medium text-white block mb-1.5">6-Digit Code</label>
                <input
                  required maxLength={6} minLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  className="dwelzer-input w-full text-center text-2xl font-mono tracking-[0.4em]" placeholder="000000"
                />
              </div>
              <button type="submit" disabled={loading || code.length !== 6} className="btn-gold w-full py-3">
                {loading ? "Verifying…" : "Verify Code"}
              </button>
            </form>
          )}

          {step === "password" && (
            <form onSubmit={resetPassword} className="space-y-4">
              <div className="text-center pb-2">
                <div className="h-14 w-14 rounded-2xl bg-gold/10 border border-gold/20 flex items-center justify-center mx-auto mb-3">
                  <Lock className="h-7 w-7 text-gold" />
                </div>
                <p className="text-sm text-muted-foreground">Choose a new password</p>
              </div>
              <div>
                <label className="text-sm font-medium text-white block mb-1.5">New Password</label>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"} required minLength={8}
                    value={newPw} onChange={(e) => setNewPw(e.target.value)}
                    className="dwelzer-input w-full pr-10" placeholder="Min 8 chars, 1 uppercase, 1 number"
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading} className="btn-gold w-full flex items-center justify-center gap-2 py-3">
                {loading ? "Updating…" : <><span>Set New Password</span><Check className="h-4 w-4" /></>}
              </button>
            </form>
          )}

          {step === "done" && (
            <div className="text-center py-4">
              <div className="h-16 w-16 rounded-full bg-green-500/15 border-2 border-green-500/40 flex items-center justify-center mx-auto mb-4">
                <Check className="h-8 w-8 text-green-400" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Password Updated!</h2>
              <p className="text-sm text-muted-foreground">Redirecting to sign in…</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
