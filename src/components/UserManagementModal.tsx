"use client";

import React, { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  Crown,
  ShieldCheck,
  Trash2,
  Ban,
  CheckCircle2,
  KeyRound,
  X,
  Loader2,
} from "lucide-react";

interface ManagedUserRow {
  id: string;
  email: string;
  name: string;
  teamName?: string;
  role: "SUPER_ADMIN" | "USER";
  status: "ACTIVE" | "DISABLED";
  createdAt: string;
  campaignCount?: number;
  reportCount?: number;
}

interface UserManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUsersChanged?: () => void;
}

export default function UserManagementModal({
  isOpen,
  onClose,
  onUsersChanged,
}: UserManagementModalProps) {
  const [users, setUsers] = useState<ManagedUserRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Create form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [teamName, setTeamName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"USER" | "SUPER_ADMIN">("USER");
  const [creating, setCreating] = useState(false);

  // Inline password reset
  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load users.");
      } else {
        setUsers(data.users || []);
      }
    } catch {
      setError("Network error loading user accounts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadUsers();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setCreating(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, teamName, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create user.");
      } else {
        setUsers((prev) => [...prev, data.user]);
        setSuccessMsg(`Created ${role === "SUPER_ADMIN" ? "Super User" : "Normal User"} account for ${data.user.email}.`);
        setName("");
        setEmail("");
        setTeamName("");
        setPassword("");
        setRole("USER");
        onUsersChanged?.();
      }
    } catch {
      setError("Failed creating user.");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateUser = async (id: string, patch: Record<string, any>, msg?: string) => {
    setError("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Update failed.");
      } else {
        setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...data.user } : u)));
        if (msg) setSuccessMsg(msg);
        onUsersChanged?.();
      }
    } catch {
      setError("Network error updating user.");
    }
  };

  const handleDeleteUser = async (u: ManagedUserRow) => {
    if (!confirm(`Delete user ${u.name} (${u.email})? Their historical reports stay archived for Super Admin.`)) {
      return;
    }
    setError("");
    setSuccessMsg("");
    try {
      const res = await fetch(`/api/admin/users?id=${encodeURIComponent(u.id)}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Delete failed.");
      } else {
        setUsers((prev) => prev.filter((item) => item.id !== u.id));
        setSuccessMsg(`Removed ${u.email}.`);
        onUsersChanged?.();
      }
    } catch {
      setError("Failed removing user.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="w-full max-w-4xl glass-panel border border-amber-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto bg-[#0b1120]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Super User — Team &amp; Account Management</h2>
              <p className="text-xs text-slate-400">
                Create Normal Users (isolated screens, team sharing, personal AI keys) or promote Super Users with full access.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200">
            {successMsg}
          </div>
        )}

        {/* Create New User Form */}
        <form onSubmit={handleCreateUser} className="p-4 sm:p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
            <UserPlus className="w-4 h-4" />
            <span>Create New User Account</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name (e.g., Priya Nair)"
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (priya@company.com)"
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Team / Dept (e.g., Growth)"
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "USER" | "SUPER_ADMIN")}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="USER">Normal User (Own Screens &amp; Tokens)</option>
              <option value="SUPER_ADMIN">Super User (Full Access)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">
              Normal Users can log in with Email + Password, save their own AI provider tokens, create screens, and share with their team.
            </span>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
            >
              {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
              <span>{creating ? "Creating..." : "Create User Account"}</span>
            </button>
          </div>
        </form>

        {/* Users List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-cyan-400" />
              <span>Managed Accounts ({users.length})</span>
            </span>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-slate-400">Loading accounts...</div>
          ) : users.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-950/50 border border-slate-800 text-center text-xs text-slate-400">
              No custom user accounts created yet. Create a Normal User above so team members can log in independently and store their own AI model tokens.
            </div>
          ) : (
            <div className="space-y-2.5">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-white">{u.name}</span>
                      <span className="text-xs font-mono text-slate-400">{u.email}</span>
                      {u.teamName && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                          {u.teamName}
                        </span>
                      )}
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                          u.role === "SUPER_ADMIN"
                            ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                            : "bg-cyan-500/15 text-cyan-300 border-cyan-500/30"
                        }`}
                      >
                        {u.role === "SUPER_ADMIN" ? "SUPER USER" : "NORMAL USER"}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                          u.status === "ACTIVE"
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                            : "bg-rose-500/15 text-rose-300 border-rose-500/30"
                        }`}
                      >
                        {u.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Campaigns: <strong className="text-slate-200">{u.campaignCount ?? 0}</strong> • Reports:{" "}
                      <strong className="text-slate-200">{u.reportCount ?? 0}</strong> • Created{" "}
                      {new Date(u.createdAt).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateUser(
                          u.id,
                          { role: u.role === "USER" ? "SUPER_ADMIN" : "USER" },
                          `Updated role for ${u.email}.`
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-[11px] font-semibold flex items-center gap-1"
                    >
                      {u.role === "USER" ? <Crown className="w-3 h-3 text-amber-400" /> : <ShieldCheck className="w-3 h-3 text-cyan-400" />}
                      <span>{u.role === "USER" ? "Make Super User" : "Set Normal User"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateUser(
                          u.id,
                          { status: u.status === "ACTIVE" ? "DISABLED" : "ACTIVE" },
                          `${u.email} is now ${u.status === "ACTIVE" ? "DISABLED" : "ACTIVE"}.`
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 ${
                        u.status === "ACTIVE"
                          ? "bg-amber-950/30 hover:bg-amber-950/50 text-amber-300 border-amber-500/30"
                          : "bg-emerald-950/30 hover:bg-emerald-950/50 text-emerald-300 border-emerald-500/30"
                      }`}
                    >
                      {u.status === "ACTIVE" ? <Ban className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                      <span>{u.status === "ACTIVE" ? "Disable" : "Activate"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setResetUserId(resetUserId === u.id ? null : u.id);
                        setNewPassword("");
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-[11px] font-semibold flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3 text-indigo-400" />
                      <span>Reset Password</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteUser(u)}
                      className="p-1.5 rounded-lg bg-rose-950/30 hover:bg-rose-950/60 text-rose-300 border border-rose-500/30"
                      title="Delete user"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {resetUserId === u.id && (
                    <div className="w-full flex items-center gap-2 pt-2 border-t border-slate-800/80">
                      <input
                        type="password"
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password (min 6 chars)..."
                        className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                      <button
                        type="button"
                        disabled={newPassword.length < 6}
                        onClick={async () => {
                          await handleUpdateUser(u.id, { password: newPassword }, `Password updated for ${u.email}.`);
                          setResetUserId(null);
                          setNewPassword("");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold"
                      >
                        Save Password
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
