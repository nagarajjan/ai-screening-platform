'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Users,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  FileText,
  ExternalLink,
  PlusCircle,
  Copy,
  Check,
  Sparkles,
  Search,
  Mic,
  MessageSquare,
  ShieldCheck,
  ChevronRight,
  Cpu,
  Share2,
  Download,
  Mail,
  MessageCircle,
  Calendar,
  FolderKanban,
  Send,
  BadgeCheck,
  X,
  Crown,
  BarChart3,
  CheckSquare,
  Square,
  Trash2,
} from 'lucide-react';
import { Campaign, Session, ScreeningReport } from '@/types';
import { coerceDisplayText } from '@/lib/insight-factors';
import AdminModelSettingsModal from '@/components/AdminModelSettingsModal';
import AdminAuthGate, { useAuthUser } from '@/components/AdminAuthGate';
import ShareScreeningWorkflow from '@/components/ShareScreeningModal';
import UserManagementModal from '@/components/UserManagementModal';

function OwnerDashboardContent() {
  const authUser = useAuthUser();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [reports, setReports] = useState<ScreeningReport[]>([]);
  const [shareTokens, setShareTokens] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [storageStatus, setStorageStatus] = useState<{ mode: string; persistedToCloud: boolean; label: string } | null>(null);

  // Filters & Grouping
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedOwnerFilter, setSelectedOwnerFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | '7D' | '30D' | 'CUSTOM'>('ALL');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'CATEGORY' | 'STATUS'>('NEWEST');
  const [groupByCategory, setGroupByCategory] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Consolidated Report Selection State
  const [selectedCompletedIds, setSelectedCompletedIds] = useState<string[]>([]);
  const [consolidatedScope, setConsolidatedScope] = useState<'all' | 'selected'>('all');

  // UI Modals
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [isModelModalOpen, setIsModelModalOpen] = useState(false);
  const [isUsersModalOpen, setIsUsersModalOpen] = useState(false);
  const [inviteModalCampaign, setInviteModalCampaign] = useState<{
    title: string;
    slug: string;
    domainCategory: string;
    shareBaseUrl: string;
    existingSessionId?: string;
    defaultName?: string;
    defaultEmail?: string;
    defaultPhone?: string;
  } | null>(null);

  const [reportShareModal, setReportShareModal] = useState<{
    session: Session;
    report: ScreeningReport;
    campaignTitle: string;
    shareUrl: string;
  } | null>(null);
  const [copiedReportLink, setCopiedReportLink] = useState(false);
  const [downloadMenuSid, setDownloadMenuSid] = useState<string | null>(null);

  // Super Admin Deletion Modals & Feedback
  const [deleteScreenModal, setDeleteScreenModal] = useState<{
    slug: string;
    title: string;
    sessionCount: number;
    deleteSurveys: boolean;
  } | null>(null);
  const [deleteSurveysModal, setDeleteSurveysModal] = useState<{
    sessionIds: string[];
    label: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteBanner, setDeleteBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const res = await fetch('/api/sessions', { cache: 'no-store' });
        const data = await res.json();
        let serverCampaigns: Campaign[] = data.success ? data.campaigns || [] : [];
        const serverSessions: Session[] = data.success ? data.sessions || [] : [];
        const serverReports: ScreeningReport[] = data.success ? data.reports || [] : [];
        if (data.shareTokens) setShareTokens(data.shareTokens);
        if (data.storage) setStorageStatus(data.storage);

        if (typeof window !== 'undefined') {
          try {
            const localCampaigns: Campaign[] = JSON.parse(localStorage.getItem('ai_screening_local_campaigns') || '[]');
            const activeUserId = data.currentUser?.id || authUser?.id;
            const activeIsSuperAdmin = data.currentUser ? data.currentUser.isSuperAdmin : authUser?.isSuperAdmin;
            for (const lc of localCampaigns) {
              const belongsToUser = activeIsSuperAdmin || (activeUserId && lc.ownerUserId === activeUserId);
              if (belongsToUser && !serverCampaigns.some(sc => sc.slug.toLowerCase() === lc.slug.toLowerCase())) {
                serverCampaigns = [lc, ...serverCampaigns];
              }
            }
          } catch (_) {}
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

  const buildCampaignUrl = async (slug: string) => {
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
    return url;
  };

  const handleCopyLink = async (slug: string) => {
    const url = await buildCampaignUrl(slug);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 2500);
    }
  };

  const handleOpenShareModal = async (camp: Campaign, sess?: Session) => {
    const shareBaseUrl = await buildCampaignUrl(camp.slug);
    setInviteModalCampaign({
      title: camp.title,
      slug: camp.slug,
      domainCategory: camp.domainCategory,
      shareBaseUrl,
      existingSessionId: sess?.id,
      defaultName: sess?.participantName && sess.participantName !== 'Invited Participant' ? sess.participantName : '',
      defaultEmail: sess?.participantEmail || sess?.participantIntake?.email || '',
      defaultPhone: sess?.participantIntake?.phone || '',
    });
  };

  const handleOpenReportShareModal = (sess: Session, report: ScreeningReport, campaignTitle: string) => {
    const token = shareTokens[sess.id] || '';
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = token ? `${origin}/report/${sess.id}?shareToken=${encodeURIComponent(token)}` : `${origin}/report/${sess.id}`;
    setReportShareModal({ session: sess, report, campaignTitle, shareUrl });
  };

  const handleQuickDownload = async (sessId: string, format: 'json' | 'md' | 'csv') => {
    setDownloadMenuSid(null);
    try {
      const res = await fetch(`/api/report/${sessId}`, { cache: 'no-store' });
      if (!res.ok) return;
      const report = await res.json();

      if (format === 'json') {
        const clean = { ...report };
        delete clean.shareToken;
        const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report_${sessId}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else if (format === 'md') {
        const factorsBlock = report.insightFactors
          ? `\n\n## Multi-Factor Insight Summary\n- **Age Cohort:** ${report.insightFactors.ageCohort}\n- **Market:** ${report.insightFactors.marketRegion} (${report.insightFactors.marketSegment})\n- **Adoption Status:** ${report.insightFactors.adoptionStatus}\n- **Competitive Edge:** ${report.insightFactors.competitiveEdgeScore}/100 — ${report.insightFactors.competitiveEdgeSummary}\n- **Development Growth:** ${report.insightFactors.developmentGrowthScore}/100 — ${report.insightFactors.developmentGrowthSummary}\n- **Identified Gaps:** ${(report.insightFactors.identifiedGaps || []).join('; ')}`
          : '';
        const md = `# DiagnosticOS Report: ${report.campaignMeta?.title}\n- **Session:** ${report.sessionId}\n- **Participant:** ${report.candidate_name}\n- **Score:** ${report.overall_score}/100 (${report.pointsPercentage ?? report.overall_score}%)\n- **Verdict:** ${report.verdict_status}\n\n## Executive Summary\n${coerceDisplayText(report.executive_summary)}${factorsBlock}\n\n## Scorecards\n${(report.questionScorecards || []).map((sc: any, i: number) => `### Q${i + 1}: ${sc.questionText}\n- Answer: ${sc.candidateAnswer || ''}\n- Points: ${sc.pointsAwarded}/${sc.maxPoints}`).join('\n\n')}`;
        const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report_${sessId}.md`;
        a.click();
        URL.revokeObjectURL(url);
      } else if (format === 'csv') {
        const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const rows = [
          ['Session ID', 'Category', 'Question', 'Points Awarded', 'Max Points', 'Answer', 'Comments', 'Evaluation'],
          ...(report.questionScorecards || []).map((sc: any) => [
            report.sessionId,
            sc.category,
            sc.questionText,
            sc.pointsAwarded,
            sc.maxPoints,
            sc.candidateAnswer || '',
            sc.candidateComments || '',
            sc.scoringExplanation || sc.rubricEvaluation,
          ]),
        ];
        const blob = new Blob([rows.map((r: any[]) => r.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `scorecard_${sessId}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      console.error('Quick download failed:', e);
    }
  };

  // Enrich sessions with Campaign Category & Report data
  const enrichedSessions = useMemo(() => {
    return sessions.map((sess) => {
      const camp = campaigns.find((c) => c.slug.toLowerCase() === sess.campaignSlug.toLowerCase());
      const report = reports.find((r) => r.sessionId === sess.id);
      const category = camp?.domainCategory || 'General Assessment';
      const campaignTitle = camp?.title || sess.campaignSlug;
      const ownerLabel =
        sess.ownerName ||
        report?.ownerName ||
        camp?.ownerName ||
        (sess.ownerUserId || camp?.ownerUserId ? 'Team User' : 'System / Super User');
      const ownerId = report?.ownerUserId || sess.ownerUserId || camp?.ownerUserId || 'super-admin';
      return { sess, camp, report, category, campaignTitle, ownerLabel, ownerId };
    });
  }, [sessions, campaigns, reports]);

  const availableOwners = useMemo(() => {
    const map = new Map<string, string>();
    enrichedSessions.forEach((item) => {
      map.set(item.ownerId, item.ownerLabel);
    });
    campaigns.forEach((c) => {
      if (c.ownerUserId) {
        map.set(c.ownerUserId, c.ownerName || c.ownerEmail || 'Team User');
      }
    });
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [enrichedSessions, campaigns]);

  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    enrichedSessions.forEach((item) => cats.add(item.category));
    campaigns.forEach((c) => cats.add(c.domainCategory));
    return Array.from(cats).sort();
  }, [enrichedSessions, campaigns]);

  // Metrics across all 4 statuses
  const totalSessions = sessions.length;
  const completedCount = sessions.filter((s) => s.status === 'COMPLETED').length;
  const inProgressCount = sessions.filter((s) => s.status === 'IN_PROGRESS').length;
  const disqualifiedCount = sessions.filter((s) => s.status === 'DISQUALIFIED').length;
  const notStartedCount = sessions.filter((s) => s.status === 'NOT_STARTED').length;

  // Apply Search + Status + Category + Date + Sort
  const filteredItems = useMemo(() => {
    const now = Date.now();
    const list = enrichedSessions.filter(({ sess, category, campaignTitle, report, ownerId }) => {
      if (selectedStatus !== 'ALL' && sess.status !== selectedStatus) return false;
      if (selectedCategory !== 'ALL' && category !== selectedCategory) return false;
      if (selectedOwnerFilter !== 'ALL' && ownerId !== selectedOwnerFilter) return false;

      if (dateFilter !== 'ALL') {
        const ts = new Date(sess.completedAt || sess.createdAt).getTime();
        const ageMs = now - ts;
        if (dateFilter === 'TODAY' && ageMs > 86400000) return false;
        if (dateFilter === '7D' && ageMs > 7 * 86400000) return false;
        if (dateFilter === '30D' && ageMs > 30 * 86400000) return false;
        if (dateFilter === 'CUSTOM') {
          if (customStartDate) {
            const startMs = new Date(`${customStartDate}T00:00:00.000`).getTime();
            if (!Number.isNaN(startMs) && ts < startMs) return false;
          }
          if (customEndDate) {
            const endMs = new Date(`${customEndDate}T23:59:59.999`).getTime();
            if (!Number.isNaN(endMs) && ts > endMs) return false;
          }
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          sess.id.toLowerCase().includes(q) ||
          (sess.participantName || '').toLowerCase().includes(q) ||
          (sess.participantEmail || '').toLowerCase().includes(q) ||
          category.toLowerCase().includes(q) ||
          campaignTitle.toLowerCase().includes(q) ||
          (report?.candidateName || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'CATEGORY') return a.category.localeCompare(b.category);
      if (sortBy === 'STATUS') return a.sess.status.localeCompare(b.sess.status);
      const tA = new Date(a.sess.completedAt || a.sess.createdAt).getTime();
      const tB = new Date(b.sess.completedAt || b.sess.createdAt).getTime();
      return sortBy === 'OLDEST' ? tA - tB : tB - tA;
    });
  }, [enrichedSessions, selectedStatus, selectedCategory, selectedOwnerFilter, dateFilter, customStartDate, customEndDate, searchQuery, sortBy]);

  // Completed reports matching current category + date range (eligible for Consolidated Report)
  const matchingCompletedReports = useMemo(() => {
    const now = Date.now();
    return enrichedSessions.filter(({ sess, category, report, ownerId }) => {
      if (!report || sess.status !== 'COMPLETED') return false;
      if (selectedCategory !== 'ALL' && category !== selectedCategory) return false;
      if (selectedOwnerFilter !== 'ALL' && ownerId !== selectedOwnerFilter) return false;

      if (dateFilter !== 'ALL') {
        const ts = new Date(sess.completedAt || sess.createdAt).getTime();
        const ageMs = now - ts;
        if (dateFilter === 'TODAY' && ageMs > 86400000) return false;
        if (dateFilter === '7D' && ageMs > 7 * 86400000) return false;
        if (dateFilter === '30D' && ageMs > 30 * 86400000) return false;
        if (dateFilter === 'CUSTOM') {
          if (customStartDate) {
            const startMs = new Date(`${customStartDate}T00:00:00.000`).getTime();
            if (!Number.isNaN(startMs) && ts < startMs) return false;
          }
          if (customEndDate) {
            const endMs = new Date(`${customEndDate}T23:59:59.999`).getTime();
            if (!Number.isNaN(endMs) && ts > endMs) return false;
          }
        }
      }
      return true;
    });
  }, [enrichedSessions, selectedCategory, selectedOwnerFilter, dateFilter, customStartDate, customEndDate]);

  const matchingCompletedIdSet = useMemo(
    () => new Set(matchingCompletedReports.map((item) => item.sess.id)),
    [matchingCompletedReports]
  );

  const activeSelectedIds = useMemo(
    () => selectedCompletedIds.filter((id) => matchingCompletedIdSet.has(id)),
    [selectedCompletedIds, matchingCompletedIdSet]
  );

  const toggleCompletedSelection = (sessionId: string) => {
    setSelectedCompletedIds((prev) => {
      const exists = prev.includes(sessionId);
      const next = exists ? prev.filter((id) => id !== sessionId) : [...prev, sessionId];
      if (!exists && next.length > 0) {
        setConsolidatedScope('selected');
      } else if (next.length === 0) {
        setConsolidatedScope('all');
      }
      return next;
    });
  };

  const selectAllMatchingCompleted = () => {
    const allIds = matchingCompletedReports.map((m) => m.sess.id);
    setSelectedCompletedIds(allIds);
    if (allIds.length > 0) setConsolidatedScope('selected');
  };

  const clearSelectedCompleted = () => {
    setSelectedCompletedIds([]);
    setConsolidatedScope('all');
  };

  const selectAllVisibleSurveys = () => {
    const ids = filteredItems.map((item) => item.sess.id);
    setSelectedCompletedIds(ids);
  };

  const handleConfirmDeleteScreen = async () => {
    if (!deleteScreenModal) return;
    setIsDeleting(true);
    setDeleteBanner(null);
    try {
      const { slug, title, deleteSurveys } = deleteScreenModal;
      const res = await fetch(
        `/api/campaigns/${encodeURIComponent(slug)}?deleteSurveys=${deleteSurveys ? 'true' : 'false'}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setDeleteBanner({ type: 'error', text: data.error || 'Failed to delete screen.' });
      } else {
        setCampaigns((prev) => prev.filter((c) => c.slug.toLowerCase() !== slug.toLowerCase()));
        if (deleteSurveys) {
          const removedIds = new Set(
            sessions
              .filter((s) => s.campaignSlug.toLowerCase() === slug.toLowerCase())
              .map((s) => s.id)
          );
          setSessions((prev) => prev.filter((s) => s.campaignSlug.toLowerCase() !== slug.toLowerCase()));
          setReports((prev) => prev.filter((r) => r.campaignSlug.toLowerCase() !== slug.toLowerCase()));
          setSelectedCompletedIds((prev) => prev.filter((id) => !removedIds.has(id)));
        }
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem(`campaign_${slug}`);
            const localCampaigns: Campaign[] = JSON.parse(
              localStorage.getItem('ai_screening_local_campaigns') || '[]'
            );
            localStorage.setItem(
              'ai_screening_local_campaigns',
              JSON.stringify(localCampaigns.filter((c) => c.slug.toLowerCase() !== slug.toLowerCase()))
            );
          } catch {}
        }
        setDeleteBanner({
          type: 'success',
          text: `Removed screen "${title}"${
            deleteSurveys ? ` and ${data.deletedSessionsCount || 0} associated survey record(s)` : ''
          } from the platform.`,
        });
        setDeleteScreenModal(null);
      }
    } catch (e: any) {
      setDeleteBanner({ type: 'error', text: e?.message || 'Network error deleting screen.' });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteSurveys = async () => {
    if (!deleteSurveysModal || deleteSurveysModal.sessionIds.length === 0) return;
    setIsDeleting(true);
    setDeleteBanner(null);
    try {
      const targetIds = deleteSurveysModal.sessionIds;
      const res = await fetch('/api/sessions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionIds: targetIds }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setDeleteBanner({ type: 'error', text: data.error || 'Failed to delete selected surveys.' });
      } else {
        const idSet = new Set(targetIds);
        setSessions((prev) => prev.filter((s) => !idSet.has(s.id)));
        setReports((prev) => prev.filter((r) => !idSet.has(r.sessionId)));
        setSelectedCompletedIds((prev) => prev.filter((id) => !idSet.has(id)));
        setDeleteBanner({
          type: 'success',
          text: `Permanently removed ${data.deletedCount || targetIds.length} survey record(s) and associated reports from the database.`,
        });
        setDeleteSurveysModal(null);
      }
    } catch (e: any) {
      setDeleteBanner({ type: 'error', text: e?.message || 'Network error deleting surveys.' });
    } finally {
      setIsDeleting(false);
    }
  };

  const consolidatedHref = useMemo(() => {
    const params = new URLSearchParams();
    params.set('category', selectedCategory);
    params.set('datePreset', dateFilter);
    if (dateFilter === 'CUSTOM') {
      if (customStartDate) params.set('from', customStartDate);
      if (customEndDate) params.set('to', customEndDate);
    }
    const useSelected = consolidatedScope === 'selected' && activeSelectedIds.length > 0;
    params.set('scope', useSelected ? 'selected' : 'all');
    if (useSelected) {
      params.set('ids', activeSelectedIds.join(','));
    }
    return `/owner/consolidated?${params.toString()}`;
  }, [selectedCategory, dateFilter, customStartDate, customEndDate, consolidatedScope, activeSelectedIds]);

  const groupedByCategory = useMemo(() => {
    const map: Record<string, typeof filteredItems> = {};
    for (const item of filteredItems) {
      if (!map[item.category]) map[item.category] = [];
      map[item.category].push(item);
    }
    return map;
  }, [filteredItems]);

  const renderSessionRow = ({ sess, camp, report, category, campaignTitle, ownerLabel }: (typeof enrichedSessions)[0]) => {
    const dt = new Date(sess.completedAt || sess.createdAt);
    const dateStr = dt.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
    const timeStr = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const statusBadge =
      sess.status === 'COMPLETED' ? (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          <CheckCircle2 className="w-3 h-3" /> COMPLETED
          {report?.overallScore !== undefined && ` (${report.overallScore}/100)`}
        </span>
      ) : sess.status === 'IN_PROGRESS' ? (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
          <Clock className="w-3 h-3 animate-pulse" /> IN PROGRESS
        </span>
      ) : sess.status === 'DISQUALIFIED' ? (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
          <XCircle className="w-3 h-3" /> DISQUALIFIED
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
          <Send className="w-3 h-3" /> NOT STARTED
        </span>
      );

    const isCompletedReport = sess.status === 'COMPLETED' && Boolean(report);
    const canSelectRow = isCompletedReport || Boolean(authUser?.isSuperAdmin);
    const isChecked = canSelectRow && selectedCompletedIds.includes(sess.id);

    return (
      <div
        key={sess.id}
        className={`glass-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border transition-all shadow-sm ${
          isChecked
            ? 'border-cyan-500/60 bg-cyan-950/15'
            : 'border-slate-800/80 hover:border-slate-700'
        }`}
      >
        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {canSelectRow && (
              <button
                type="button"
                onClick={() => toggleCompletedSelection(sess.id)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors ${
                  isChecked
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                }`}
                title="Select for Consolidated Report or Super Admin Removal"
              >
                {isChecked ? <CheckSquare className="w-3.5 h-3.5 text-cyan-300" /> : <Square className="w-3.5 h-3.5" />}
                <span>{isChecked ? 'Selected' : 'Select'}</span>
              </button>
            )}
            <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold">
              {sess.id}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/15 text-purple-300 border border-purple-500/30">
              {category}
            </span>
            <span className="font-semibold text-sm text-white">
              {sess.participantName && sess.participantName !== 'Participant'
                ? sess.participantName
                : report?.candidateName || 'Participant'}
            </span>
            {report?.adminVerification?.verified && (
              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-500/40 font-semibold">
                <BadgeCheck className="w-3 h-3" /> Admin Verified
              </span>
            )}
          </div>

          <div className="text-xs text-slate-300 font-medium flex flex-wrap items-center gap-2">
            <span>{campaignTitle}</span>
            {authUser?.isSuperAdmin && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25">
                Owner: {ownerLabel}
              </span>
            )}
          </div>

          <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3 h-3 text-indigo-400" />
              <strong>{dateStr}</strong> at <strong>{timeStr}</strong>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
              {sess.modality === 'voice' ? <Mic className="w-3 h-3 text-cyan-400" /> : <MessageSquare className="w-3 h-3 text-purple-400" />}
              <span className="capitalize">{sess.modality}</span>
            </span>
            {sess.participantIntake?.country && (
              <span>
                • {sess.participantIntake.country}
                {sess.participantIntake.age ? ` (Age ${sess.participantIntake.age})` : ''}
              </span>
            )}
          </div>

          {report?.insightFactors && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
              <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-300 border border-purple-500/25 font-medium">
                {report.insightFactors.ageCohort}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-300 border border-cyan-500/25 font-medium">
                {report.insightFactors.marketSegment}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 font-medium">
                Adoption: {report.insightFactors.adoptionStatus}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 font-medium">
                Edge {report.insightFactors.competitiveEdgeScore}% • Growth {report.insightFactors.developmentGrowthScore}%
              </span>
              {report.insightFactors.identifiedGaps.length > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/25 font-medium">
                  {report.insightFactors.identifiedGaps.length} Gap(s)
                </span>
              )}
            </div>
          )}

          {sess.disqualificationReason && (
            <div className="text-xs text-amber-300/90 bg-amber-950/20 border border-amber-900/30 px-2.5 py-1 rounded-md mt-1">
              Gatekeeper Disqualification: {sess.disqualificationReason}
            </div>
          )}
        </div>

        {/* Status & Admin Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {statusBadge}

          {report && sess.status === 'COMPLETED' ? (
            <div className="flex flex-wrap items-center gap-1.5 relative">
              <Link
                href={`/report/${sess.id}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md transition-all"
              >
                <span>Review Report</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>

              <button
                type="button"
                onClick={() => setDownloadMenuSid(downloadMenuSid === sess.id ? null : sess.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold"
                title="Download Report"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>

              {downloadMenuSid === sess.id && (
                <div className="absolute right-12 top-9 z-30 w-44 rounded-xl bg-slate-900 border border-slate-700 shadow-xl p-1.5 space-y-1 text-xs">
                  <button
                    type="button"
                    onClick={() => handleQuickDownload(sess.id, 'md')}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200"
                  >
                    Download Markdown (.md)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDownload(sess.id, 'csv')}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200"
                  >
                    Download Scorecard (.csv)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDownload(sess.id, 'json')}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200"
                  >
                    Download JSON (.json)
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => handleOpenReportShareModal(sess, report, campaignTitle)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold"
                title="Share Report with Interested Parties"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            </div>
          ) : (sess.status === 'NOT_STARTED' || sess.status === 'IN_PROGRESS') && camp ? (
            <button
              type="button"
              onClick={() => handleOpenShareModal(camp, sess)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-semibold"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sess.status === 'NOT_STARTED' ? 'Send / Remind' : 'Resend Link'}</span>
            </button>
          ) : null}

          {authUser?.isSuperAdmin && (
            <button
              type="button"
              onClick={() =>
                setDeleteSurveysModal({
                  sessionIds: [sess.id],
                  label: `${sess.id} (${sess.participantName || report?.candidateName || 'Participant'})`,
                })
              }
              className="inline-flex items-center gap-1 p-1.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-500/35 text-xs transition-colors"
              title="Super Admin: Delete this survey record from database"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 py-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-2">
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>
              {authUser?.isSuperAdmin
                ? 'Super User — Global Screening & Report Command Center'
                : `${authUser?.teamName || authUser?.name || 'Team'} — Isolated Screening Workspace`}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            {authUser?.isSuperAdmin ? 'Admin Screening & Report Dashboard' : 'My Team Screenings & Reports'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {authUser?.isSuperAdmin
              ? 'Manage all user accounts, campaigns, AI keys, share links, and verified diagnostic reports across the environment.'
              : 'Create your own screens, configure your personal AI model tokens, invite your team, and review reports scoped to your workspace.'}
          </p>
          {storageStatus && (
            <div
              className={`mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-lg text-[11px] font-medium border ${
                storageStatus.persistedToCloud
                  ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-950/30 border-amber-500/30 text-amber-300'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Storage: {storageStatus.label}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {authUser?.isSuperAdmin && (
            <button
              type="button"
              onClick={() => setIsUsersModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-950/45 hover:bg-amber-900/55 text-amber-300 border border-amber-500/40 text-xs font-semibold transition-all shadow-sm"
            >
              <Crown className="w-4 h-4 text-amber-400" />
              <span>Manage Users</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsModelModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-purple-950/50 hover:bg-purple-900/60 text-purple-300 border border-purple-500/40 text-xs font-semibold transition-all shadow-sm"
          >
            <Cpu className="w-4 h-4 text-purple-400" />
            <span>{authUser?.isSuperAdmin ? 'AI Models & API Keys' : 'My AI Models & Tokens'}</span>
          </button>
          <Link
            href="/owner"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/20 transition-all w-fit"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Screening</span>
          </Link>
        </div>
      </div>

      {/* 5 Status Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="glass-card rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Tracked</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{totalSessions}</div>
          <div className="text-[11px] text-slate-400">Across {campaigns.length} campaigns</div>
        </div>

        <div className="glass-card rounded-2xl p-4 space-y-1 border border-emerald-500/20">
          <div className="flex items-center justify-between text-emerald-400 text-xs font-semibold">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-300">{completedCount}</div>
          <div className="text-[11px] text-slate-400">Reports ready for review</div>
        </div>

        <div className="glass-card rounded-2xl p-4 space-y-1 border border-indigo-500/20">
          <div className="flex items-center justify-between text-indigo-400 text-xs font-semibold">
            <span>In-Progress</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-indigo-300">{inProgressCount}</div>
          <div className="text-[11px] text-slate-400">Active sessions underway</div>
        </div>

        <div className="glass-card rounded-2xl p-4 space-y-1 border border-amber-500/20">
          <div className="flex items-center justify-between text-amber-400 text-xs font-semibold">
            <span>Disqualified</span>
            <XCircle className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-amber-300">{disqualifiedCount}</div>
          <div className="text-[11px] text-slate-400">Gatekeeper hard-stops</div>
        </div>

        <div className="glass-card rounded-2xl p-4 space-y-1 border border-cyan-500/20">
          <div className="flex items-center justify-between text-cyan-400 text-xs font-semibold">
            <span>Not Started</span>
            <Send className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-cyan-300">{notStartedCount}</div>
          <div className="text-[11px] text-slate-400">Invited awaiting response</div>
        </div>
      </div>

      {/* Multi-Factor Strategy, Adoption & Gap Rollup */}
      {(() => {
        const factorReports = reports.filter((r) => Boolean(r.insightFactors));
        if (factorReports.length === 0) return null;
        const avgEdge = Math.round(
          factorReports.reduce((sum, r) => sum + (r.insightFactors?.competitiveEdgeScore || 0), 0) / factorReports.length
        );
        const avgGrowth = Math.round(
          factorReports.reduce((sum, r) => sum + (r.insightFactors?.developmentGrowthScore || 0), 0) / factorReports.length
        );
        const avgExpectation = Math.round(
          factorReports.reduce((sum, r) => sum + (r.insightFactors?.expectationAlignmentScore || 0), 0) / factorReports.length
        );
        const uniqueMarkets = Array.from(new Set(factorReports.map((r) => r.insightFactors?.marketRegion).filter(Boolean)));
        const uniqueAges = Array.from(new Set(factorReports.map((r) => r.insightFactors?.ageCohort).filter(Boolean)));
        const totalGaps = factorReports.reduce((sum, r) => sum + (r.insightFactors?.identifiedGaps?.length || 0), 0);

        return (
          <div className="glass-card rounded-2xl p-4 sm:p-5 border border-indigo-500/25 bg-gradient-to-r from-indigo-950/30 via-slate-900/70 to-cyan-950/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Multi-Factor Insights Snapshot (Status, Adoption, Edge, Growth &amp; Gaps)</span>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                Across {factorReports.length} multi-factor report(s)
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Expectation Fit</div>
                <div className="text-lg font-extrabold text-cyan-300">{avgExpectation}%</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Competitive Edge</div>
                <div className="text-lg font-extrabold text-indigo-300">{avgEdge}%</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Dev Growth Index</div>
                <div className="text-lg font-extrabold text-emerald-300">{avgGrowth}%</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Age Cohorts</div>
                <div className="text-sm font-bold text-purple-300 truncate">{uniqueAges.length} Cohort(s)</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Markets Covered</div>
                <div className="text-sm font-bold text-white truncate">{uniqueMarkets.slice(0, 2).join(', ') || 'Global'}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-amber-500/30">
                <div className="text-[10px] text-amber-400 uppercase">Identified Gaps</div>
                <div className="text-lg font-extrabold text-amber-300">{totalGaps}</div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Active Campaigns Section (Quick Share via Email / SMS / WhatsApp) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <span>Active Screening Campaigns ({campaigns.length})</span>
          </h2>
          <span className="text-xs text-slate-400">Send tracked invites via Email, Text (SMS), or WhatsApp</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {campaigns.map((camp) => {
            const campaignSessions = sessions.filter((s) => s.campaignSlug === camp.slug);
            return (
              <div
                key={camp.slug}
                className="glass-card rounded-2xl p-5 flex flex-col justify-between border border-slate-800 space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-medium truncate">
                      {camp.domainCategory}
                    </span>
                    <span className="text-slate-400 shrink-0">{campaignSessions.length} sessions</span>
                  </div>
                  <h3 className="font-bold text-white text-sm line-clamp-1">{camp.title}</h3>
                  <p className="text-xs text-slate-400 line-clamp-2">{camp.screeningObjective}</p>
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
                      type="button"
                      onClick={() => handleCopyLink(camp.slug)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
                      title="Copy Shareable Link"
                    >
                      {copiedSlug === camp.slug ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <Link
                      href={`/screen/${camp.slug}`}
                      target="_blank"
                      className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs transition-colors"
                      title="Preview Screening Link"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                    {authUser?.isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteScreenModal({
                            slug: camp.slug,
                            title: camp.title,
                            sessionCount: campaignSessions.length,
                            deleteSurveys: true,
                          })
                        }
                        className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-500/40 text-xs transition-colors"
                        title="Super Admin: Delete Screen & Associated Surveys"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenShareModal(camp)}
                    className="w-full py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Link (Email / Text / WhatsApp)</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sessions & Reports Directory (Category, Date, Time, Status, Actions) */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-col gap-4 border-b border-slate-800 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg font-bold text-white">
                Screening Directory & Reports ({filteredItems.length})
              </h2>
            </div>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'ALL', label: 'ALL' },
                { id: 'COMPLETED', label: `COMPLETED (${completedCount})` },
                { id: 'IN_PROGRESS', label: `IN-PROGRESS (${inProgressCount})` },
                { id: 'DISQUALIFIED', label: `DISQUALIFIED (${disqualifiedCount})` },
                { id: 'NOT_STARTED', label: `NOT STARTED (${notStartedCount})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedStatus(f.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    selectedStatus === f.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Search + Category + Owner (Super Admin) + Date + Sort Controls */}
          <div className={`grid grid-cols-1 sm:grid-cols-2 ${authUser?.isSuperAdmin ? 'lg:grid-cols-6' : 'lg:grid-cols-5'} gap-2.5`}>
            <div className="lg:col-span-2 relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by participant, email, ID, or campaign..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {authUser?.isSuperAdmin && (
              <select
                value={selectedOwnerFilter}
                onChange={(e) => setSelectedOwnerFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                <option value="ALL">All Owners / Teams</option>
                {availableOwners.map((ow) => (
                  <option key={ow.id} value={ow.id}>
                    {ow.label}
                  </option>
                ))}
              </select>
            )}

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Domain Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Dates &amp; Times</option>
              <option value="TODAY">Last 24 Hours (Today)</option>
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
              <option value="CUSTOM">Custom Date Range</option>
            </select>

            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="NEWEST">Sort: Newest Date/Time</option>
                <option value="OLDEST">Sort: Oldest Date/Time</option>
                <option value="CATEGORY">Sort: Category</option>
                <option value="STATUS">Sort: Status</option>
              </select>

              <button
                type="button"
                onClick={() => setGroupByCategory(!groupByCategory)}
                className={`p-2 rounded-xl border text-xs transition-colors ${
                  groupByCategory
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
                title="Group Results by Domain Category"
              >
                <FolderKanban className="w-4 h-4" />
              </button>
            </div>
          </div>

          {dateFilter === 'CUSTOM' && (
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-950/70 border border-indigo-500/30 text-xs">
              <span className="font-semibold text-indigo-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Date Range Filter:
              </span>
              <div className="flex items-center gap-2">
                <label className="text-slate-400 text-[11px]">From</label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-slate-400 text-[11px]">To</label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              {(customStartDate || customEndDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomStartDate('');
                    setCustomEndDate('');
                  }}
                  className="text-[11px] text-slate-400 hover:text-white underline"
                >
                  Reset Dates
                </button>
              )}
            </div>
          )}

          {/* Consolidated Report & Dashboard Action Panel */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-indigo-950/45 via-slate-900/90 to-cyan-950/35 border border-cyan-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-cyan-400" />
                <span>Consolidated Report &amp; Multi-Report Analytics Dashboard</span>
              </div>
              <div className="text-[11px] text-slate-300 flex flex-wrap items-center gap-2">
                <span>
                  Category:{' '}
                  <strong className="text-white">
                    {selectedCategory === 'ALL' ? 'All Domain Categories' : selectedCategory}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Date:{' '}
                  <strong className="text-white">
                    {dateFilter === 'CUSTOM'
                      ? `${customStartDate || 'Beginning'} → ${customEndDate || 'Today'}`
                      : dateFilter === 'ALL'
                      ? 'All Dates'
                      : dateFilter === 'TODAY'
                      ? 'Last 24h'
                      : dateFilter}
                  </strong>
                </span>
                <span>•</span>
                <span className="text-emerald-300 font-semibold">
                  {matchingCompletedReports.length} completed report(s) available
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => setConsolidatedScope('all')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                    consolidatedScope === 'all'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All Completed ({matchingCompletedReports.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConsolidatedScope('selected')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                    consolidatedScope === 'selected'
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Selected ({activeSelectedIds.length})
                </button>
              </div>

              {matchingCompletedReports.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={selectAllMatchingCompleted}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-semibold"
                  >
                    Select All ({matchingCompletedReports.length})
                  </button>
                  {activeSelectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={clearSelectedCompleted}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 text-[11px]"
                    >
                      Clear
                    </button>
                  )}
                </>
              )}

              {matchingCompletedReports.length > 0 &&
              (consolidatedScope === 'all' || activeSelectedIds.length > 0) ? (
                <Link
                  href={consolidatedHref}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-cyan-600/20 transition-all"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>
                    Generate Consolidated Report (
                    {consolidatedScope === 'selected'
                      ? activeSelectedIds.length
                      : matchingCompletedReports.length}
                    )
                  </span>
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-slate-500 border border-slate-800 text-xs font-semibold">
                  {matchingCompletedReports.length === 0
                    ? 'No Completed Reports in Filter'
                    : 'Select Completed Reports Above'}
                </span>
              )}
            </div>
          </div>

          {deleteBanner && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                deleteBanner.type === 'success'
                  ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
                  : 'bg-rose-950/35 border-rose-500/35 text-rose-200'
              }`}
            >
              <span>{deleteBanner.text}</span>
              <button
                type="button"
                onClick={() => setDeleteBanner(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {authUser?.isSuperAdmin && filteredItems.length > 0 && (
            <div className="p-3 rounded-2xl bg-rose-950/15 border border-rose-500/25 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-rose-200">
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>
                  <strong>Super Admin Database Cleanup:</strong> Select any surveys below to permanently remove them (or delete an entire screen above).
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllVisibleSurveys}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-semibold"
                >
                  Select All Visible ({filteredItems.length})
                </button>
                {selectedCompletedIds.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={clearSelectedCompleted}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-[11px]"
                    >
                      Clear ({selectedCompletedIds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteSurveysModal({
                          sessionIds: selectedCompletedIds,
                          label: `${selectedCompletedIds.length} selected survey record(s)`,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] shadow-md transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Selected Surveys ({selectedCompletedIds.length})</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-400">Loading sessions and reports...</div>
        ) : filteredItems.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-slate-400">No screening records match your current filters.</p>
            <p className="text-xs text-slate-500">
              Share a campaign link via Email, Text, or WhatsApp above to begin tracking participant progress.
            </p>
          </div>
        ) : groupByCategory ? (
          <div className="space-y-6">
            {Object.entries(groupedByCategory).map(([catName, items]) => (
              <div key={catName} className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-300 border-b border-slate-800 pb-1.5">
                  <FolderKanban className="w-4 h-4" />
                  <span>{catName}</span>
                  <span className="text-slate-500 font-mono">({items.length})</span>
                </div>
                <div className="space-y-3">{items.map(renderSessionRow)}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">{filteredItems.map(renderSessionRow)}</div>
        )}
      </div>

      {/* Share Screening Invite Modal (Email / Text SMS / WhatsApp + Tracked NOT_STARTED) */}
      {inviteModalCampaign && (
        <ShareScreeningWorkflow
          campaignTitle={inviteModalCampaign.title}
          campaignSlug={inviteModalCampaign.slug}
          domainCategory={inviteModalCampaign.domainCategory}
          shareBaseUrl={inviteModalCampaign.shareBaseUrl}
          existingSessionId={inviteModalCampaign.existingSessionId}
          defaultName={inviteModalCampaign.defaultName}
          defaultEmail={inviteModalCampaign.defaultEmail}
          defaultPhone={inviteModalCampaign.defaultPhone}
          onClose={() => setInviteModalCampaign(null)}
          onInviteCreated={(newSess) => {
            if (newSess) {
              setSessions((prev) => [newSess, ...prev.filter((s) => s.id !== newSess.id)]);
            }
          }}
        />
      )}

      {/* Quick Report Share Modal (For Interested Parties) */}
      {reportShareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="max-w-xl w-full glass-panel p-6 rounded-3xl border border-emerald-500/40 bg-[#0b1120] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                <Share2 className="w-4 h-4" />
                <span>Share Completed Report ({reportShareModal.session.id})</span>
              </h3>
              <button
                type="button"
                onClick={() => setReportShareModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              {reportShareModal.campaignTitle} • Score: {reportShareModal.report.overallScore}/100 • PII stays masked for external stakeholders.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={reportShareModal.shareUrl}
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-emerald-300"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(reportShareModal.shareUrl);
                  setCopiedReportLink(true);
                  setTimeout(() => setCopiedReportLink(false), 2000);
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1"
              >
                {copiedReportLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedReportLink ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const subj = encodeURIComponent(`DiagnosticOS Report: ${reportShareModal.campaignTitle} (${reportShareModal.session.id})`);
                  const body = encodeURIComponent(`Please review the diagnostic report (${reportShareModal.report.overallScore}/100):\n\n${reportShareModal.shareUrl}`);
                  window.location.href = `mailto:?subject=${subj}&body=${body}`;
                }}
                className="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" /> Email
              </button>
              <button
                type="button"
                onClick={() => {
                  const text = encodeURIComponent(`DiagnosticOS Report (${reportShareModal.campaignTitle} • ${reportShareModal.report.overallScore}/100): ${reportShareModal.shareUrl}`);
                  window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
                }}
                className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </button>
              <button
                type="button"
                onClick={() => {
                  const smsBody = encodeURIComponent(`DiagnosticOS Report (${reportShareModal.campaignTitle}): ${reportShareModal.shareUrl}`);
                  window.location.href = `sms:?&body=${smsBody}`;
                }}
                className="py-2 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Text / SMS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin AI Models & API Key Settings Modal */}
      <AdminModelSettingsModal
        isOpen={isModelModalOpen}
        onClose={() => setIsModelModalOpen(false)}
      />

      {/* Super User: User & Role Management Modal */}
      {authUser?.isSuperAdmin && (
        <UserManagementModal
          isOpen={isUsersModalOpen}
          onClose={() => setIsUsersModalOpen(false)}
        />
      )}

      {/* Super Admin: Delete Screen & Associated Surveys Confirmation Modal */}
      {authUser?.isSuperAdmin && deleteScreenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="max-w-md w-full glass-panel p-6 rounded-3xl border border-rose-500/40 bg-[#0b1120] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-rose-300 flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-400" />
                <span>Delete Screen from Platform</span>
              </h3>
              <button
                type="button"
                onClick={() => setDeleteScreenModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to permanently remove the screen{' '}
              <strong className="text-white">{deleteScreenModal.title}</strong> (
              <code className="text-indigo-300">{deleteScreenModal.slug}</code>)?
            </p>
            <label className="p-3 rounded-xl bg-rose-950/25 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-100 cursor-pointer">
              <input
                type="checkbox"
                checked={deleteScreenModal.deleteSurveys}
                onChange={(e) =>
                  setDeleteScreenModal({ ...deleteScreenModal, deleteSurveys: e.target.checked })
                }
                className="mt-0.5"
              />
              <span>
                Also permanently delete all <strong>{deleteScreenModal.sessionCount}</strong> associated survey session(s), transcripts, and reports from the database.
              </span>
            </label>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteScreenModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDeleteScreen}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? 'Deleting...' : 'Confirm Permanent Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Super Admin: Delete Selected Surveys Confirmation Modal */}
      {authUser?.isSuperAdmin && deleteSurveysModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="max-w-md w-full glass-panel p-6 rounded-3xl border border-rose-500/40 bg-[#0b1120] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-rose-300 flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-400" />
                <span>Delete Survey Record(s)</span>
              </h3>
              <button
                type="button"
                onClick={() => setDeleteSurveysModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This will permanently remove <strong className="text-white">{deleteSurveysModal.label}</strong> along with their transcripts and executive reports from the database. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteSurveysModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDeleteSurveys}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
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
