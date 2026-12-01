"use client";

import React, { useEffect, useState } from "react";
import { Lock, ShieldCheck, KeyRound, Loader2, LogOut } from "lucide-react";

interface AdminAuthGateProps {
  children: React.ReactNode;
  allowShareToken?: string | null;
  sessionId?: string;
}

export default function AdminAuthGate({
  children,
  allowShareToken,
}: AdminAuthGateProps) {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [usingDefault, setUsingDefault] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/admin/auth", { cache: "no-store" });
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setUsingDefault(Boolean(data.usingDefaultPasscode));
    } catch {
      setAuthenticated(false);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (allowShareToken) {
      setChecking(false);
      return;
    }
    checkAuth();
  }, [allowShareToken]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (res.ok && data.authenticated) {
        setAuthenticated(true);
        setPasscode("");
      } else {
        setError(data.error || "Invalid passcode.");
      }
    } catch {
      setError("Network error verifying administrator access.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
  };

  // Read-only stakeholder link passes straight through to the server-verified report endpoint
  if (allowShareToken) {
    return <>{children}</>;
  }

  if (checking) {
    return (
      <div className="max-w-md mx-auto py-24 text-center text-slate-400 text-sm flex flex-col items-center gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
        <span>Verifying Administrator Access...</span>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto my-16 glass-panel p-8 rounded-3xl border border-indigo-500/30 shadow-2xl space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>

        <div className="text-center space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
            Restricted Area
          </span>
          <h1 className="text-xl font-extrabold text-white">
            Administrator Verification Required
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Screening campaigns, link sharing, and confidential diagnostic reports can only be verified and accessed by an authorized Administrator.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
              <span>Administrator Passcode</span>
            </label>
            <input
              type="password"
              required
              autoFocus
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter administrator passcode..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {error && (
            <div className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/40 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          {usingDefault && (
            <div className="text-[11px] text-slate-400 bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-2">
              Default passcode: <code className="text-indigo-300 font-mono">admin2026</code> (Set <code className="text-slate-300 font-mono">ADMIN_PASSCODE</code> in Vercel Environment Variables to customize).
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition-all"
          >
            {submitting ? "Verifying..." : "Unlock Administrator Workspace"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2 print:hidden">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300 bg-emerald-950/30 border border-emerald-500/30 px-2.5 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Administrator Verified</span>
        </span>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full transition-colors"
          title="Lock Administrator Session"
        >
          <LogOut className="w-3 h-3" />
          <span>Sign Out</span>
        </button>
      </div>
      {children}
    </div>
  );
}
