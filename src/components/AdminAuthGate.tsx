"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Lock, ShieldCheck, KeyRound, Loader2, LogOut, UserCircle2, Crown, Mail } from "lucide-react";

export interface AuthUserSession {
  id: string;
  email: string;
  name: string;
  teamName?: string;
  role: "SUPER_ADMIN" | "USER";
  isSuperAdmin: boolean;
}

const AuthUserContext = createContext<AuthUserSession | null>(null);

export function useAuthUser(): AuthUserSession | null {
  return useContext(AuthUserContext);
}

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
  const [authUser, setAuthUser] = useState<AuthUserSession | null>(null);
  const [usingDefault, setUsingDefault] = useState(false);
  const [loginMode, setLoginMode] = useState<"user" | "passcode">("user");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/admin/auth", { cache: "no-store" });
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setAuthUser(data.user || null);
      setUsingDefault(Boolean(data.usingDefaultPasscode));
    } catch {
      setAuthenticated(false);
      setAuthUser(null);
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
      const payload =
        loginMode === "user"
          ? { email: email.trim(), password }
          : { passcode: passcode.trim() };

      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.authenticated) {
        setAuthenticated(true);
        setAuthUser(data.user || null);
        setPasscode("");
        setPassword("");
      } else {
        setError(data.error || "Invalid credentials.");
      }
    } catch {
      setError("Network error verifying workspace access.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setAuthUser(null);
  };

  // Read-only stakeholder link passes straight through to the server-verified report endpoint
  if (allowShareToken) {
    return <AuthUserContext.Provider value={null}>{children}</AuthUserContext.Provider>;
  }

  if (checking) {
    return (
      <div className="max-w-md mx-auto py-24 text-center text-slate-400 text-sm flex flex-col items-center gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
        <span>Verifying Workspace Access...</span>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto my-14 glass-panel p-8 rounded-3xl border border-indigo-500/30 shadow-2xl space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>

        <div className="text-center space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
            DiagnosticOS Access Gate
          </span>
          <h1 className="text-xl font-extrabold text-white">
            Sign In to Workspace
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Sign in with your team account (Normal User) or unlock full environment control as Super User.
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => {
              setLoginMode("user");
              setError("");
            }}
            className={`py-2 px-3 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-all ${
              loginMode === "user"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <UserCircle2 className="w-3.5 h-3.5" />
            <span>Team User Login</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginMode("passcode");
              setError("");
            }}
            className={`py-2 px-3 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-all ${
              loginMode === "passcode"
                ? "bg-amber-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Super Admin Key</span>
          </button>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {loginMode === "user" ? (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-indigo-400" />
                  <span>User Email (or superadmin)</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@company.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Password</span>
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>Super Administrator Passcode</span>
              </label>
              <input
                type="password"
                required
                autoFocus
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter administrator passcode..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          )}

          {error && (
            <div className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/40 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          {loginMode === "passcode" && usingDefault && (
            <div className="text-[11px] text-slate-400 bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-2">
              Default Super Admin passcode: <code className="text-indigo-300 font-mono">admin2026</code> (Set <code className="text-slate-300 font-mono">ADMIN_PASSCODE</code> in Vercel Environment Variables to customize).
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition-all"
          >
            {submitting
              ? "Verifying..."
              : loginMode === "user"
              ? "Sign In to My Workspace"
              : "Unlock Super Admin Environment"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <AuthUserContext.Provider value={authUser}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-end gap-2 print:hidden">
          {authUser?.isSuperAdmin ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-300 bg-amber-950/35 border border-amber-500/35 px-3 py-1 rounded-full font-semibold">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>Super User • {authUser.name}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-cyan-300 bg-cyan-950/35 border border-cyan-500/35 px-3 py-1 rounded-full font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              <span>
                {authUser?.name || "Team User"}
                {authUser?.teamName ? ` • ${authUser.teamName}` : ""}
              </span>
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-3 h-3" />
            <span>Sign Out</span>
          </button>
        </div>
        {children}
      </div>
    </AuthUserContext.Provider>
  );
}
