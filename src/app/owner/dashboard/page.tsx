'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  LayoutDashboard, 
  Users, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  FileText, 
  ExternalLink, 
  PlusCircle, 
  Copy, 
  Check, 
  Sparkles, 
  Search,
  Filter,
  Mic,
  MessageSquare,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { Campaign, Session, ScreeningReport } from '@/types';
import AdminModelSettingsModal from '@/components/AdminModelSettingsModal';
import AdminAuthGate from '@/components/AdminAuthGate';
import { Settings, Cpu } from 'lucide-react';

function OwnerDashboardContent() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [reports, setReports] = useState<ScreeningReport[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [isModelModalOpen, setIsModelModalOpen] = useState(false);
  const [storageStatus, setStorageStatus] = useState<{ mode: string; persistedToCloud: boolean; label: string } | null>(null);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const res = await fetch('/api/sessions');
        const data = await res.json();
        let serverCampaigns: Campaign[] = data.success ? data.campaigns || [] : [];
        let serverSessions: Session[] = data.success ? data.sessions || [] : [];
        let serverReports: ScreeningReport[] = data.success ? data.reports || [] : [];
        if (data.storage) {
          setStorageStatus(data.storage);
        }

        // Merge with browser localStorage cache so newly completed sessions/reports always appear on this browser even in ephemeral serverless mode
        if (typeof window !== 'undefined') {
          try {
            const localSessions: Session[] = JSON.parse(localStorage.getItem('ai_screening_local_sessions') || '[]');
            const localReports: ScreeningReport[] = JSON.parse(localStorage.getItem('ai_screening_local_reports') || '[]');
            const localCampaigns: Campaign[] = JSON.parse(localStorage.getItem('ai_screening_local_campaigns') || '[]');

            for (const lc of localCampaigns) {
              if (!serverCampaigns.some(sc => sc.slug.toLowerCase() === lc.slug.toLowerCase())) {
                serverCampaigns = [lc, ...serverCampaigns];
              }
            }
            for (const ls of localSessions) {
              if (!serverSessions.some(ss => ss.id === ls.id)) {
                serverSessions = [ls, ...serverSessions];
              }
            }
            for (const lr of localReports) {
              if (!serverReports.some(sr => sr.sessionId === lr.sessionId)) {
                serverReports = [lr, ...serverReports];
              }
            }
          } catch (localErr) {
            console.warn('Could not merge local dashboard cache:', localErr);
          }
        }

        setCampaigns(serverCampaigns);
        setSessions(serverSessions);
        setReports(serverReports);
      } catch (e) {
        console.error('Failed loading dashboard data', e);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  const handleCopyLink = async (slug: string) => {
    let url = `${window.location.origin}/screen/${slug}`;
    if (!storageStatus?.persistedToCloud && typeof window !== 'undefined') {
      const localRaw = localStorage.getItem(`campaign_${slug}`);
      if (localRaw) {
        try {
          const { encodePortableCampaign } = await import('@/lib/portable-campaign');
          const encoded = encodePortableCampaign(JSON.parse(localRaw));
          if (encoded) url = `${url}?cfg=${encoded}`;
        } catch (_) {}
      }
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 2500);
    }
  };

  // Metrics calculations
  const totalSessions = sessions.length;
  const completedSessions = sessions.filter(s => s.status === 'COMPLETED').length;
  const disqualifiedSessions = sessions.filter(s => s.status === 'DISQUALIFIED').length;
  
  const highRiskReports = reports.filter(r => r.overallStatus === 'HIGH RISK / ESCALATE').length;
  const qualifiedReports = reports.filter(r => r.overallStatus === 'QUALIFIED / LOW RISK').length;

  const filteredSessions = sessions.filter(s => {
    if (selectedFilter === 'ALL') return true;
    if (selectedFilter === 'COMPLETED') return s.status === 'COMPLETED';
    if (selectedFilter === 'DISQUALIFIED') return s.status === 'DISQUALIFIED';
    if (selectedFilter === 'IN_PROGRESS') return s.status === 'IN_PROGRESS';
    return true;
  });

  return (
    <div className="space-y-8 py-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-2">
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Executive Command Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Owner Screening Dashboard</h1>
          <p className="text-sm text-slate-400 mt-1">
            Track active campaign links, monitor real-time participant throughput, and review deep-dive diagnostic reports.
          </p>
          {storageStatus && (
            <div className={`mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-lg text-[11px] font-medium border ${
              storageStatus.persistedToCloud
                ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-950/30 border-amber-500/30 text-amber-300'
            }`}>
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Storage: {storageStatus.label}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsModelModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-purple-950/50 hover:bg-purple-900/60 text-purple-300 border border-purple-500/40 text-xs font-semibold transition-all shadow-sm"
            title="Configure OpenAI, Gemini, Llama, Anthropic and API Keys"
          >
            <Cpu className="w-4 h-4 text-purple-400" />
            <span>AI Models & API Keys</span>
          </button>
          <Link
            href="/owner"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/20 transition-all w-fit"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Screening Campaign</span>
          </Link>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Sessions</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{totalSessions}</div>
          <div className="text-[11px] text-slate-400">Across {campaigns.length} campaigns</div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Qualified Candidates / Patients</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400">{qualifiedReports}</div>
          <div className="text-[11px] text-slate-400">Passed all criteria & gatekeepers</div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>High Risk / Escalations</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-extrabold text-rose-400">{highRiskReports}</div>
          <div className="text-[11px] text-slate-400">Requiring immediate human review</div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Stage 1 Disqualified</span>
            <XCircle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-amber-400">{disqualifiedSessions}</div>
          <div className="text-[11px] text-slate-400">Pre-screen hard-stop exclusions</div>
        </div>
      </div>

      {/* Active Campaigns Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <span>Active Campaign Links ({campaigns.length})</span>
          </h2>
          <span className="text-xs text-slate-400">Shareable audience endpoints</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {campaigns.map((camp) => {
            const campaignSessions = sessions.filter(s => s.campaignSlug === camp.slug);
            return (
              <div
                key={camp.slug}
                className="glass-card rounded-2xl p-5 flex flex-col justify-between border border-slate-800 space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-medium">
                      {camp.domainCategory}
                    </span>
                    <span className="text-slate-400">{campaignSessions.length} sessions</span>
                  </div>

                  <h3 className="font-bold text-white text-sm line-clamp-1">{camp.title}</h3>
                  <p className="text-xs text-slate-400 line-clamp-2">
                    {camp.screeningObjective}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={`/screen/${camp.slug}`}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-slate-300 font-mono"
                    />
                    <button
                      onClick={() => handleCopyLink(camp.slug)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
                      title="Copy Shareable Link"
                    >
                      {copiedSlug === camp.slug ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <Link
                      href={`/screen/${camp.slug}`}
                      target="_blank"
                      className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs transition-colors"
                      title="Open Screening Link"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sessions & Reports Feed */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white">Screening Sessions & Reports</h2>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5">
            {['ALL', 'COMPLETED', 'DISQUALIFIED', 'IN_PROGRESS'].map((f) => (
              <button
                key={f}
                onClick={() => setSelectedFilter(f)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  selectedFilter === f
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-slate-400">No screening sessions found matching this filter.</p>
            <p className="text-xs text-slate-500">
              Open an active campaign link or click "Test Live Participant Screening" to generate your first session.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredSessions.map((sess) => {
              const report = reports.find(r => r.sessionId === sess.id);
              const campaignObj = campaigns.find(c => c.slug.toLowerCase() === sess.campaignSlug.toLowerCase());
              return (
                <div
                  key={sess.id}
                  className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-slate-800/80 hover:border-slate-700 transition-all shadow-sm"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold">
                        {sess.id}
                      </span>
                      <span className="font-semibold text-sm text-white">
                        {sess.participantName !== 'Participant' ? sess.participantName : (report?.candidateName || 'Candidate')}
                      </span>
                      <span className="text-slate-500 text-xs">•</span>
                      <span className="text-xs text-slate-300 font-medium">
                        {campaignObj?.title || sess.campaignSlug}
                      </span>
                      <span className="text-slate-500 text-xs">•</span>
                      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                        {sess.modality === 'voice' ? <Mic className="w-3 h-3 text-cyan-400" /> : <MessageSquare className="w-3 h-3 text-purple-400" />}
                        <span className="capitalize">{sess.modality}</span>
                      </span>
                    </div>

                    <div className="text-xs text-slate-400 flex flex-wrap items-center gap-3">
                      <span>Started: {new Date(sess.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}, {new Date(sess.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      {sess.completedAt && (
                        <span>Completed: {new Date(sess.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      )}
                    </div>

                    {sess.disqualificationReason && (
                      <div className="text-xs text-amber-300/90 bg-amber-950/20 border border-amber-900/30 px-2.5 py-1 rounded-md mt-1">
                        Hard-Stop: {sess.disqualificationReason}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Status Badge */}
                    {sess.status === 'DISQUALIFIED' ? (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        DISQUALIFIED
                      </span>
                    ) : report?.overallStatus ? (
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${
                          report.overallStatus === 'QUALIFIED / LOW RISK'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : report.overallStatus === 'CONDITIONAL / MODERATE RISK'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                        }`}
                      >
                        {report.overallStatus} ({report.overallScore}/100)
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                        IN PROGRESS
                      </span>
                    )}

                    {/* Report CTA */}
                    {report ? (
                      <Link
                        href={`/report/${sess.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md shadow-indigo-600/20 transition-all"
                      >
                        <span>View Report</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <span className="text-xs text-slate-500 italic">No report yet</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Admin AI Models & API Key Settings Modal */}
      <AdminModelSettingsModal
        isOpen={isModelModalOpen}
        onClose={() => setIsModelModalOpen(false)}
      />
    </div>
  );
}

export default function OwnerDashboardPage() {
  return (
    <AdminAuthGate>
      <OwnerDashboardContent />
    </AdminAuthGate>
  );
}
