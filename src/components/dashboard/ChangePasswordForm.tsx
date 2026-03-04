"use client";
// DWELLZER — ChangePasswordForm
// Client component: current password + new password + confirm.
// Calls POST /api/v1/auth/change-password
import { useState } from "react";
import { Eye, EyeOff, KeyRound, Check, Loader2 } from "lucide-react";

type State = "idle" | "loading" | "success" | "error";

export function ChangePasswordForm() {
  const [current,   setCurrent]   = useState("");
  const [next,      setNext]      = useState("");
  const [confirm,   setConfirm]   = useState("");
  const [showCur,   setShowCur]   = useState(false);
  const [showNew,   setShowNew]   = useState(false);
  const [state,     setState]     = useState<State>("idle");
  const [message,   setMessage]   = useState("");

  // Client-side strength indicators
  const checks = {
    length:    next.length >= 8,
    uppercase: /[A-Z]/.test(next),
    number:    /[0-9]/.test(next),
    symbol:    /[^A-Za-z0-9]/.test(next),
    match:     next.length > 0 && next === confirm,
  };
  const allGood = Object.values(checks).every(Boolean);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!allGood) return;

    setState("loading");
    setMessage("");

    try {
      const res  = await fetch("/api/v1/auth/change-password", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const json = await res.json();

      if (!res.ok) {
        setState("error");
        setMessage(json.error ?? "Failed to update password.");
        return;
      }

      setState("success");
      setMessage("Password updated. Your next login will use the new password.");
      setCurrent(""); setNext(""); setConfirm("");

      // Reset success state after 5 seconds
      setTimeout(() => setState("idle"), 5000);
    } catch {
      setState("error");
      setMessage("Network error. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">

      {/* Current password */}
      <div>
        <label className="text-sm font-medium text-white block mb-1.5">
          Current Password
        </label>
        <div className="relative">
          <input
            type={showCur ? "text" : "password"}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            required
            autoComplete="current-password"
            className="dwelzer-input w-full pr-10"
            placeholder="Your current password"
          />
          <button
            type="button"
            onClick={() => setShowCur(!showCur)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors"
            tabIndex={-1}
          >
            {showCur ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* New password */}
      <div>
        <label className="text-sm font-medium text-white block mb-1.5">
          New Password
        </label>
        <div className="relative">
          <input
            type={showNew ? "text" : "password"}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            required
            autoComplete="new-password"
            className="dwelzer-input w-full pr-10"
            placeholder="Min 8 chars, uppercase, number, symbol"
          />
          <button
            type="button"
            onClick={() => setShowNew(!showNew)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors"
            tabIndex={-1}
          >
            {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {/* Strength checklist — only shown when user starts typing */}
        {next.length > 0 && (
          <div className="mt-2 grid grid-cols-2 gap-1">
            {(
              [
                [checks.length,    "8+ characters"],
                [checks.uppercase, "Uppercase letter"],
                [checks.number,    "Number"],
                [checks.symbol,    "Symbol (!@#…)"],
              ] as [boolean, string][]
            ).map(([ok, label]) => (
              <div
                key={label}
                className={`flex items-center gap-1.5 text-xs transition-colors ${
                  ok ? "text-green-400" : "text-muted-foreground"
                }`}
              >
                <div className={`h-3.5 w-3.5 rounded-full flex items-center justify-center border transition-colors ${
                  ok ? "border-green-400 bg-green-400/20" : "border-border"
                }`}>
                  {ok && <Check className="h-2 w-2" />}
                </div>
                {label}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirm */}
      <div>
        <label className="text-sm font-medium text-white block mb-1.5">
          Confirm New Password
        </label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          autoComplete="new-password"
          className={`dwelzer-input w-full transition-colors ${
            confirm.length > 0 && !checks.match ? "border-red-500/50" : ""
          }`}
          placeholder="Repeat new password"
        />
        {confirm.length > 0 && !checks.match && (
          <p className="text-xs text-red-400 mt-1">Passwords do not match</p>
        )}
      </div>

      {/* Result messages */}
      {state === "error" && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-3 text-sm text-red-400">
          {message}
        </div>
      )}
      {state === "success" && (
        <div className="rounded-lg bg-green-500/10 border border-green-500/30 p-3 text-sm text-green-400 flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0" />
          {message}
        </div>
      )}

      <button
        type="submit"
        disabled={state === "loading" || !allGood}
        className="btn-gold w-full flex items-center justify-center gap-2 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {state === "loading" ? (
          <><Loader2 className="h-4 w-4 animate-spin" /> Updating…</>
        ) : (
          <><KeyRound className="h-4 w-4" /> Update Password</>
        )}
      </button>
    </form>
  );
}
