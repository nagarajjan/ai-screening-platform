"use client";

import React, { useState } from "react";
import {
  Mail,
  MessageCircle,
  MessageSquare,
  Copy,
  Check,
  Send,
  UserPlus,
  X,
  Link2,
} from "lucide-react";

export interface ShareScreeningProps {
  campaignTitle: string;
  campaignSlug: string;
  domainCategory?: string;
  shareBaseUrl: string;
  existingSessionId?: string;
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
  inline?: boolean;
  onClose?: () => void;
  onInviteCreated?: (session: any) => void;
}

export default function ShareScreeningWorkflow({
  campaignTitle,
  campaignSlug,
  domainCategory = "Assessment",
  shareBaseUrl,
  existingSessionId,
  defaultName = "",
  defaultEmail = "",
  defaultPhone = "",
  inline = false,
  onClose,
  onInviteCreated,
}: ShareScreeningProps) {
  const [recipientName, setRecipientName] = useState(defaultName);
  const [recipientEmail, setRecipientEmail] = useState(defaultEmail);
  const [recipientPhone, setRecipientPhone] = useState(defaultPhone);
  const [inviteMode, setInviteMode] = useState<"default" | "voice" | "text">("voice");
  const [trackedSid, setTrackedSid] = useState<string>(existingSessionId || "");
  const [statusFeedback, setStatusFeedback] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSms, setCopiedSms] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const buildInviteUrl = (sid: string) => {
    const params: string[] = [];
    if (inviteMode !== "default") params.push(`mode=${inviteMode}`);
    if (sid) params.push(`sid=${encodeURIComponent(sid)}`);
    if (recipientName.trim()) params.push(`name=${encodeURIComponent(recipientName.trim())}`);
    if (recipientEmail.trim()) params.push(`email=${encodeURIComponent(recipientEmail.trim())}`);
    if (params.length === 0) return shareBaseUrl;
    const sep = shareBaseUrl.includes("?") ? "&" : "?";
    return `${shareBaseUrl}${sep}${params.join("&")}`;
  };

  const ensureTrackedInvite = async (): Promise<string> => {
    if (trackedSid) return trackedSid;
    setSubmitting(true);
    const newSid = `INTV-${Date.now().toString().slice(-6)}`;
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: newSid,
          campaignSlug,
          participantName: recipientName.trim() || recipientEmail.trim() || "Invited Participant",
          participantEmail: recipientEmail.trim(),
          participantPhone: recipientPhone.trim(),
          modality: inviteMode === "text" ? "text" : "voice",
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTrackedSid(newSid);
        onInviteCreated?.(data.session);
        return newSid;
      }
    } catch (e) {
      console.warn("Could not log tracked invite:", e);
    } finally {
      setSubmitting(false);
    }
    return newSid;
  };

  const buildInvitationText = (url: string) => {
    const greeting = recipientName.trim() ? `Hi ${recipientName.trim()},` : "Hello,";
    return `${greeting}\n\nYou have been invited to complete the "${campaignTitle}" (${domainCategory}) screening.\n\nPlease open the secure link below to submit your responses and comments:\n${url}\n\nThank you!`;
  };

  const handleSendEmail = async () => {
    const sid = await ensureTrackedInvite();
    const url = buildInviteUrl(sid);
    const subject = encodeURIComponent(`Invitation: ${campaignTitle} Screening`);
    const body = encodeURIComponent(buildInvitationText(url));
    const to = recipientEmail.trim() ? encodeURIComponent(recipientEmail.trim()) : "";
    setStatusFeedback(`Tracked invite (${sid}) ready — opening Email client.`);
    window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
  };

  const handleSendWhatsApp = async () => {
    const sid = await ensureTrackedInvite();
    const url = buildInviteUrl(sid);
    const text = encodeURIComponent(buildInvitationText(url));
    const phoneDigits = recipientPhone.replace(/[^\d]/g, "");
    const waUrl = phoneDigits ? `https://wa.me/${phoneDigits}?text=${text}` : `https://wa.me/?text=${text}`;
    setStatusFeedback(`Tracked invite (${sid}) logged as Not Started — opening WhatsApp.`);
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const handleSendSms = async () => {
    const sid = await ensureTrackedInvite();
    const url = buildInviteUrl(sid);
    const smsText = `Hi${recipientName.trim() ? ` ${recipientName.trim()}` : ""}, please complete your "${campaignTitle}" screening here: ${url}`;
    try {
      await navigator.clipboard.writeText(smsText);
      setCopiedSms(true);
      setTimeout(() => setCopiedSms(false), 2500);
    } catch (_) {}
    const phoneDigits = recipientPhone.replace(/[^\d+]/g, "");
    const smsUri = `sms:${phoneDigits}?&body=${encodeURIComponent(smsText)}`;
    setStatusFeedback(`Tracked invite (${sid}) logged as Not Started — SMS text copied & SMS app triggered.`);
    window.location.href = smsUri;
  };

  const handleTrackAndCopy = async () => {
    const sid = await ensureTrackedInvite();
    const url = buildInviteUrl(sid);
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setStatusFeedback(`Tracked invite (${sid}) saved with status "NOT STARTED" & link copied!`);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const previewUrl = buildInviteUrl(trackedSid || "TRACKED_ON_SEND");

  const bodyContent = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">
            Share Screening Link via Email / Text (SMS) / WhatsApp
          </h3>
        </div>
        {!inline && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <p className="text-[11px] text-slate-400">
        Sending an invite automatically creates a tracked session with status{" "}
        <span className="text-cyan-300 font-semibold">NOT STARTED</span> so you can follow completion in the Admin Dashboard.
      </p>

      {/* Recipient Metadata */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-300 block">
            Client / Candidate Name
          </label>
          <input
            type="text"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            placeholder="e.g., Sarah Connor"
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-300 block">
            Email Address
          </label>
          <input
            type="email"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="client@company.com"
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-300 block">
            Phone / WhatsApp Number
          </label>
          <input
            type="tel"
            value={recipientPhone}
            onChange={(e) => setRecipientPhone(e.target.value)}
            placeholder="+1 555 123 4567"
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Invite Modality Selector */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-400 font-medium">Link Modality:</span>
        {[
          { id: "voice" as const, label: "Voice Interview (?mode=voice)" },
          { id: "text" as const, label: "Text Chat (?mode=text)" },
          { id: "default" as const, label: "Let Recipient Choose" },
        ].map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setInviteMode(opt.id)}
            className={`px-3 py-1 rounded-lg border text-[11px] font-semibold transition-all ${
              inviteMode === opt.id
                ? "bg-indigo-600/30 border-indigo-400 text-indigo-200"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Preview Link Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-[220px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-indigo-300 truncate flex items-center gap-1.5">
          <Link2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="truncate">{previewUrl}</span>
        </div>
        <button
          type="button"
          disabled={submitting}
          onClick={handleTrackAndCopy}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1.5 border border-slate-700"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedLink ? "Tracked & Copied!" : "Track & Copy Link"}</span>
        </button>
      </div>

      {/* Multi-Channel Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
        <button
          type="button"
          disabled={submitting}
          onClick={handleSendEmail}
          className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 transition-all"
        >
          <Mail className="w-4 h-4" />
          <span>Share via Email</span>
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={handleSendWhatsApp}
          className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Share via WhatsApp</span>
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={handleSendSms}
          className="py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-md shadow-cyan-600/20 transition-all"
        >
          <MessageSquare className="w-4 h-4" />
          <span>{copiedSms ? "SMS Copied & Opened!" : "Share via Text / SMS"}</span>
        </button>
      </div>

      {statusFeedback && (
        <div className="text-[11px] text-emerald-300 bg-emerald-950/30 border border-emerald-500/30 rounded-lg px-3 py-2 flex items-center gap-2">
          <Send className="w-3.5 h-3.5 shrink-0" />
          <span>{statusFeedback}</span>
        </div>
      )}
    </div>
  );

  if (inline) {
    return (
      <div className="p-4 rounded-2xl bg-slate-900/70 border border-emerald-500/30">
        {bodyContent}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="max-w-2xl w-full glass-panel p-6 rounded-3xl border border-emerald-500/40 bg-[#0b1120] shadow-2xl">
        {bodyContent}
      </div>
    </div>
  );
}
