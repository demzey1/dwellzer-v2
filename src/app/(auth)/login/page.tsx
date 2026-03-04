// DWELLZER — Login Page
"use client";
import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Building2, Eye, EyeOff } from "lucide-react";

function LoginInner() {
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [showPw, setShowPw]   = useState(false);
  const router         = useRouter();
  const searchParams   = useSearchParams();
  const callbackUrl    = searchParams.get("callbackUrl") ?? "/dashboard/overview";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true); setError("");
    const form   = new FormData(e.currentTarget);
    const result = await signIn("credentials", {
      email:    form.get("email"),
      password: form.get("password"),
      redirect: false,
    });
    if (result?.error) {
      setError("Invalid email or password. Please try again.");
      setLoading(false);
      return;
    }
    // Fetch fresh session to determine role-based redirect
    try {
      const sessionRes = await fetch("/api/auth/session");
      const session    = await sessionRes.json();
      const role       = session?.user?.role;
      router.push(role === "ADMIN" ? "/admin/overview" : callbackUrl);
    } catch {
      router.push(callbackUrl);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <img src="/logo.png" alt="Dwelzer" className="h-12 w-auto" />
          </Link>
          <h1 className="text-xl font-bold text-white">Welcome back</h1>
          <p className="text-muted-foreground text-sm mt-1">Sign in to your account</p>
        </div>

        <div className="dwelzer-card p-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4 text-sm text-red-400">{error}</div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-white block mb-1.5">Email Address</label>
              <input name="email" type="email" required className="dwelzer-input w-full" placeholder="you@example.com" />
            </div>
            <div>
              <label className="text-sm font-medium text-white flex items-center justify-between mb-1.5">
                <span>Password</span>
                <Link href="/forgot-password" className="text-xs text-gold hover:underline font-normal">Forgot password?</Link>
              </label>
              <div className="relative">
                <input name="password" type={showPw ? "text" : "password"} required className="dwelzer-input w-full pr-10" placeholder="••••••••" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-gold w-full py-3 flex items-center justify-center">
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>
          <p className="text-sm text-center text-muted-foreground mt-4">
            Don't have an account?{" "}
            <Link href="/register" className="text-gold hover:underline">Create one free</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<div className="min-h-screen" />}><LoginInner /></Suspense>;
}
