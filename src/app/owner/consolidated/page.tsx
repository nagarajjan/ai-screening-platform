'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  BarChart3,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Compass,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  Globe2,
  Layers,
  Loader2,
  Printer,
  RefreshCw,
  Sparkles,
  Square,
  Target,
  TrendingUp,
  Users,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import AdminAuthGate from '@/components/AdminAuthGate';
import { coerceDisplayText } from '@/lib/insight-factors';

type DatePreset = 'ALL' | 'TODAY' | '7D' | '30D' | 'CUSTOM';

interface ConsolidatedPayload {
  success: boolean;
  empty: boolean;
  generatedAt?: string;
  synthesisModelUsed?: string;
  filters: {
    category: string;
    datePreset: DatePreset;
    startDate: string | null;
    endDate: string | null;
    scope: 'all' | 'selected';
    selectedIds: string[];
  };
  availableCategories: string[];
  candidatePool: Array<{
    sessionId: string;
    candidateName: string;
    campaignTitle: string;
    category: string;
    completedAt: string;
    overallScore: number;
    pointsPercentage: number;
    verified: boolean;
  }>;
  summaryMetrics?: {
    reportCount: number;
    avgOverallScore: number;
    avgPointsPercentage: number;
    minScore: number;
    maxScore: number;
    verifiedCount: number;
    voiceCount: number;
    textCount: number;
    avgExpectationAlignment: number;
    avgCompetitiveEdge: number;
    avgDevelopmentGrowth: number;
    consensusVerdict: string;
  };
  categoryAverages?: Array<{
    category: string;
    avgScore: number;
    reportCount: number;
    sampleNarratives: string[];
    keyEntities: string[];
  }>;
  cohortDistributions?: {
    ageCohorts: Array<{ name: string; count: number }>;
    marketRegions: Array<{ name: string; count: number }>;
    marketSegments: Array<{ name: string; count: number }>;
    adoptionStatuses: Array<{ name: string; count: number }>;
    verdictDistribution: Array<{ name: string; count: number }>;
  };
  topPositiveSignals?: Array<{
    title: string;
    count: number;
    categories: string[];
    sampleEvidence: string;
  }>;
  topIdentifiedGaps?: Array<{
    title: string;
    count: number;
    severity: string;
    sampleDetail: string;
  }>;
  consolidatedInsights?: {
    executiveSummary: string;
    keyThemes: string[];
    insightFactors: {
      ageCohort: string;
      ageCohortSummary: string;
      marketRegion: string;
      marketSegment: string;
      respondentView: string;
      adoptionStatus: string;
      expectationAlignmentScore: number;
      competitiveEdgeScore: number;
      competitiveEdgeSummary: string;
      developmentGrowthScore: number;
      developmentGrowthSummary: string;
      identifiedGaps: string[];
      strategicStatusLabel: string;
    };
    strategicOptions: Array<any>;
    progressiveRoadmap: Array<any>;
  };
  participantComparison?: Array<{
    sessionId: string;
    candidateName: string;
    campaignTitle: string;
    category: string;
    completedAt: string;
    modality: string;
    overallScore: number;
    pointsPercentage: number;
    verdictStatus: string;
    verified: boolean;
    ageCohort: string;
    marketRegion: string;
    adoptionStatus: string;
    expectationAlignmentScore: number;
    competitiveEdgeScore: number;
    developmentGrowthScore: number;
    executiveSummary: string;
  }>;
}

const CHART_COLORS = ['#6366f1', '#22d3ee', '#10b981', '#f59e0b', '#f43f5e', '#a855f7'];

function ConsolidatedReportContent() {
  const searchParams = useSearchParams();

  const [category, setCategory] = useState<string>(searchParams?.get('category') || 'ALL');
  const [datePreset, setDatePreset] = useState<DatePreset>(
    ((searchParams?.get('datePreset') as DatePreset) || 'ALL')
  );
  const [startDate, setStartDate] = useState<string>(searchParams?.get('from') || '');
  const [endDate, setEndDate] = useState<string>(searchParams?.get('to') || '');
  const [scope, setScope] = useState<'all' | 'selected'>(
    searchParams?.get('scope') === 'selected' ? 'selected' : 'all'
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const raw = searchParams?.get('ids') || '';
    return raw ? raw.split(',').map((s) => s.trim()).filter(Boolean) : [];
  });
  const [showReportPicker, setShowReportPicker] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [data, setData] = useState<ConsolidatedPayload | null>(null);

  const fetchConsolidated = useCallback(
    async (opts?: {
      cat?: string;
      preset?: DatePreset;
      from?: string;
      to?: string;
      sc?: 'all' | 'selected';
      ids?: string[];
    }) => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch('/api/reports/consolidated', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({
            category: opts?.cat ?? category,
            datePreset: opts?.preset ?? datePreset,
            startDate: (opts?.preset ?? datePreset) === 'CUSTOM' ? (opts?.from ?? startDate) : undefined,
            endDate: (opts?.preset ?? datePreset) === 'CUSTOM' ? (opts?.to ?? endDate) : undefined,
            scope: opts?.sc ?? scope,
            sessionIds: opts?.ids ?? selectedIds,
            runAiSynthesis: true,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setError(json.error || 'Failed to generate consolidated report.');
        } else {
          setData(json);
        }
      } catch (e: any) {
        setError(e?.message || 'Network error generating consolidated report.');
      } finally {
        setLoading(false);
      }
    },
    [category, datePreset, startDate, endDate, scope, selectedIds]
  );

  useEffect(() => {
    fetchConsolidated();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleCandidateId = (sid: string) => {
    setSelectedIds((prev) => {
      const exists = prev.includes(sid);
      const next = exists ? prev.filter((id) => id !== sid) : [...prev, sid];
      if (!exists && next.length > 0) setScope('selected');
      return next;
    });
  };

  const handleExportMarkdown = () => {
    if (!data || data.empty || !data.summaryMetrics) return;
    const m = data.summaryMetrics;
    const md = `# DiagnosticOS Consolidated Category Report & Dashboard
- **Category Scope:** ${data.filters.category === 'ALL' ? 'All Domain Categories' : data.filters.category}
- **Date Range:** ${data.filters.datePreset}${data.filters.startDate || data.filters.endDate ? ` (${data.filters.startDate || 'Start'} to ${data.filters.endDate || 'Today'})` : ''}
- **Report Inclusion Scope:** ${data.filters.scope === 'selected' ? `Selected (${m.reportCount})` : `All Matching Completed (${m.reportCount})`}
- **Generated:** ${data.generatedAt}
- **Synthesis Engine:** ${data.synthesisModelUsed}

## Executive Metrics
- **Completed Reports Consolidated:** ${m.reportCount}
- **Average AI Fit Score:** ${m.avgOverallScore}/100 (Range: ${m.minScore}–${m.maxScore})
- **Average Rubric Attainment:** ${m.avgPointsPercentage}%
- **Multi-Factor Averages:** Expectation Alignment ${m.avgExpectationAlignment}/100 | Competitive Edge ${m.avgCompetitiveEdge}/100 | Development Growth ${m.avgDevelopmentGrowth}/100
- **Consensus Verdict:** ${m.consensusVerdict}

## Consolidated Executive Synthesis
${coerceDisplayText(data.consolidatedInsights?.executiveSummary)}

## Key Cross-Report Themes
${(data.consolidatedInsights?.keyThemes || []).map((t) => `- ${t}`).join('\n')}

## Category Pillar Benchmarks
${(data.categoryAverages || []).map((c) => `- **${c.category}**: ${c.avgScore}/100 avg (across ${c.reportCount} report(s))`).join('\n')}

## Top Recurring Positive Strengths
${(data.topPositiveSignals || []).map((p) => `- **${p.title}** (${p.count}x): ${p.sampleEvidence}`).join('\n')}

## Top Recurring Gaps & Risks
${(data.topIdentifiedGaps || []).map((g) => `- **[${g.severity}] ${g.title}** (${g.count}x): ${g.sampleDetail}`).join('\n')}

## Consolidated Strategic Options
${(data.consolidatedInsights?.strategicOptions || []).map((o: any) => `### ${o.option_label} (${o.fit_tag} • ${o.timeline || 'Phased'})
- **Owner:** ${o.owner} | **KPI:** ${o.expected_outcome_kpi}
- **Rationale:** ${o.rationale}
${(o.recommended_actions || []).map((a: string) => `  * ${a}`).join('\n')}`).join('\n\n')}

## Included Completed Reports (${m.reportCount})
${(data.participantComparison || []).map((p) => `- **${p.sessionId}** (${p.candidateName}) — ${p.overallScore}/100 (${p.pointsPercentage}% rubric) • ${p.adoptionStatus} • ${new Date(p.completedAt).toLocaleDateString()}`).join('\n')}
`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consolidated_${category.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    if (!data || data.empty || !data.participantComparison) return;
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      [
        'Session ID',
        'Participant',
        'Category',
        'Campaign',
        'Completed Date',
        'Modality',
        'AI Fit Score',
        'Rubric %',
        'Verdict',
        'Age Cohort',
        'Market Region',
        'Adoption Status',
        'Expectation Alignment',
        'Competitive Edge',
        'Dev Growth',
      ],
      ...data.participantComparison.map((p) => [
        p.sessionId,
        p.candidateName,
        p.category,
        p.campaignTitle,
        p.completedAt,
        p.modality,
        p.overallScore,
        p.pointsPercentage,
        p.verdictStatus,
        p.ageCohort,
        p.marketRegion,
        p.adoptionStatus,
        p.expectationAlignmentScore,
        p.competitiveEdgeScore,
        p.developmentGrowthScore,
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consolidated_${category.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consolidated_${category.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const metrics = data?.summaryMetrics;
  const radarData = (data?.categoryAverages || []).map((c) => ({
    subject: c.category.length > 22 ? `${c.category.slice(0, 20)}…` : c.category,
    fullSubject: c.category,
    score: c.avgScore,
    fullMark: 100,
  }));
  const comparisonBarData = (data?.participantComparison || []).map((p) => ({
    name: p.sessionId,
    FitScore: p.overallScore,
    RubricPct: p.pointsPercentage,
  }));
  const multiFactorBarData = metrics
    ? [
        { name: 'Expectation Fit', Score: metrics.avgExpectationAlignment },
        { name: 'Competitive Edge', Score: metrics.avgCompetitiveEdge },
        { name: 'Dev Growth', Score: metrics.avgDevelopmentGrowth },
        { name: 'AI Fit Avg', Score: metrics.avgOverallScore },
      ]
    : [];
  const adoptionPieData = (data?.cohortDistributions?.adoptionStatuses || []).map((s) => ({
    name: s.name,
    value: s.count,
  }));

  return (
    <div className="min-h-screen py-6 px-4 print:py-0">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Action & Filter Toolbar */}
        <div className="glass-panel rounded-3xl p-5 border border-slate-800 space-y-4 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/owner/dashboard"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Admin Dashboard
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loading || !data || data.empty}
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/80"
              >
                <Download className="w-3.5 h-3.5" /> Markdown
              </button>
              <button
                type="button"
                disabled={loading || !data || data.empty}
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/80"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                disabled={loading || !data || data.empty}
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/80"
              >
                <FileJson className="w-3.5 h-3.5" /> JSON
              </button>
              <button
                type="button"
                disabled={loading || !data || data.empty}
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold rounded-xl shadow-md"
              >
                <Printer className="w-4 h-4" /> Print / PDF
              </button>
            </div>
          </div>

          {/* Interactive Consolidated Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                1. Selected Domain Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Domain Categories</option>
                {(data?.availableCategories || []).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                2. Date Range Filter
              </label>
              <select
                value={datePreset}
                onChange={(e) => setDatePreset(e.target.value as DatePreset)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Dates &amp; Times</option>
                <option value="TODAY">Last 24 Hours (Today)</option>
                <option value="7D">Last 7 Days</option>
                <option value="30D">Last 30 Days</option>
                <option value="CUSTOM">Custom Date Range</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                3. Completed Report Scope
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`py-1.5 px-2 rounded-lg font-semibold ${
                    scope === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All ({data?.candidatePool?.length ?? 0})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScope('selected');
                    setShowReportPicker(true);
                  }}
                  className={`py-1.5 px-2 rounded-lg font-semibold ${
                    scope === 'selected' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Selected ({selectedIds.length})
                </button>
              </div>
            </div>

            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => setShowReportPicker(!showReportPicker)}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold"
              >
                {showReportPicker ? 'Hide Checklist' : 'Pick Reports'}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => fetchConsolidated()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold text-xs shadow-md"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>{loading ? 'Consolidating...' : 'Generate'}</span>
              </button>
            </div>
          </div>

          {datePreset === 'CUSTOM' && (
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-950/70 border border-indigo-500/30 text-xs">
              <span className="font-semibold text-indigo-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Custom Date Range:
              </span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
          )}

          {/* Individual Completed Report Picker inside matching category & date */}
          {showReportPicker && data?.candidatePool && (
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-cyan-300">
                  Completed Reports Matching Filter ({data.candidatePool.length})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIds(data.candidatePool.map((c) => c.sessionId));
                      setScope('selected');
                    }}
                    className="text-[11px] text-indigo-300 hover:text-white underline"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIds([]);
                      setScope('all');
                    }}
                    className="text-[11px] text-slate-400 hover:text-white underline"
                  >
                    Use All Reports
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto">
                {data.candidatePool.map((cand) => {
                  const checked = selectedIds.includes(cand.sessionId);
                  return (
                    <button
                      key={cand.sessionId}
                      type="button"
                      onClick={() => toggleCandidateId(cand.sessionId)}
                      className={`p-2.5 rounded-xl border text-left text-xs flex items-start gap-2 transition-colors ${
                        checked
                          ? 'bg-cyan-950/30 border-cyan-500/50 text-white'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold truncate">
                          {cand.sessionId} • {cand.candidateName}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {cand.overallScore}/100 • {new Date(cand.completedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {loading && (
          <div className="glass-panel rounded-3xl p-12 text-center space-y-3 border border-slate-800">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-400 mx-auto" />
            <div className="text-sm font-semibold text-white">
              Consolidating completed reports &amp; generating analytics dashboard...
            </div>
            <div className="text-xs text-slate-400">
              Aggregating category scores, multi-factor metrics, recurring themes, and strategic roadmap.
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="glass-panel rounded-2xl p-6 border border-rose-500/30 text-center space-y-2">
            <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
            <div className="text-sm font-bold text-white">{error}</div>
          </div>
        )}

        {!loading && !error && data?.empty && (
          <div className="glass-panel rounded-2xl p-10 border border-slate-800 text-center space-y-3">
            <AlertTriangle className="w-9 h-9 text-amber-400 mx-auto" />
            <h2 className="text-base font-bold text-white">
              No Completed Reports Match Selected Category &amp; Date Range
            </h2>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Adjust your Domain Category, broaden the Date Range filter above, or switch to All Completed reports and click Generate.
            </p>
          </div>
        )}

        {!loading && !error && data && !data.empty && metrics && (
          <>
            {/* EXECUTIVE HEADER & KPI STRIP */}
            <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 border border-slate-800">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-cyan-400 mb-1">
                    <BarChart3 className="w-4 h-4" />
                    <span>Consolidated Multi-Report Analytics &amp; Executive Report</span>
                    <span>•</span>
                    <span>{data.filters.category === 'ALL' ? 'All Categories' : data.filters.category}</span>
                  </div>
                  <h1 className="text-2xl font-extrabold text-white">
                    {data.filters.category === 'ALL'
                      ? 'Portfolio-Wide Consolidated Screening Dashboard'
                      : `${data.filters.category} — Consolidated Dashboard`}
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Consolidating <strong className="text-white">{metrics.reportCount}</strong> completed report(s) •
                    Date Filter: <strong className="text-slate-200">{data.filters.datePreset}</strong>
                    {data.filters.startDate || data.filters.endDate
                      ? ` (${data.filters.startDate || 'Beginning'} → ${data.filters.endDate || 'Today'})`
                      : ''} •
                    Scope: <strong className="text-cyan-300">{data.filters.scope === 'selected' ? 'Selected Reports' : 'All Completed'}</strong> •
                    Engine: <strong className="text-purple-300">{data.synthesisModelUsed}</strong>
                  </p>
                </div>

                <span className="px-4 py-2 rounded-2xl text-xs font-bold border uppercase tracking-wider bg-indigo-500/15 text-indigo-300 border-indigo-500/30">
                  {metrics.consensusVerdict}
                </span>
              </div>

              {/* 5 Consolidated KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
                <div className="p-4 rounded-2xl bg-slate-950/70 border border-cyan-500/30 space-y-1">
                  <div className="text-[11px] uppercase font-bold text-cyan-400 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> Reports Included
                  </div>
                  <div className="text-3xl font-extrabold text-white">{metrics.reportCount}</div>
                  <div className="text-[11px] text-slate-400">
                    {metrics.verifiedCount} verified • {metrics.voiceCount} voice / {metrics.textCount} text
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-indigo-500/30 space-y-1">
                  <div className="text-[11px] uppercase font-bold text-indigo-400 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Avg AI Fit Score
                  </div>
                  <div className="text-3xl font-extrabold text-white">
                    {metrics.avgOverallScore}
                    <span className="text-xs font-normal text-slate-400">/100</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Range: {metrics.minScore}–{metrics.maxScore}/100
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-amber-500/30 space-y-1">
                  <div className="text-[11px] uppercase font-bold text-amber-400 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" /> Avg Rubric %
                  </div>
                  <div className="text-3xl font-extrabold text-amber-300">{metrics.avgPointsPercentage}%</div>
                  <div className="text-[11px] text-slate-400">Mean weighted criteria attainment</div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-emerald-500/30 space-y-1">
                  <div className="text-[11px] uppercase font-bold text-emerald-400 flex items-center gap-1">
                    <Target className="w-3.5 h-3.5" /> Expectation &amp; Edge
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-300">
                    {metrics.avgExpectationAlignment}% <span className="text-sm text-indigo-300">/ {metrics.avgCompetitiveEdge}%</span>
                  </div>
                  <div className="text-[11px] text-slate-400">Expectation fit / Competitive edge</div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-purple-500/30 space-y-1">
                  <div className="text-[11px] uppercase font-bold text-purple-400 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> Dev Growth Index
                  </div>
                  <div className="text-3xl font-extrabold text-purple-300">{metrics.avgDevelopmentGrowth}%</div>
                  <div className="text-[11px] text-slate-400">
                    {data.cohortDistributions?.marketRegions?.slice(0, 2).map((m) => m.name).join(', ') || 'Global'}
                  </div>
                </div>
              </div>

              {/* 4 CONSOLIDATED CHARTS GRID */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                {/* Chart 1: Category Pillar Benchmark */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-white flex items-center justify-between">
                    <span>Category Pillar Benchmark (Cohort Average)</span>
                    <span className="text-[10px] text-indigo-400 font-mono">0–100 Scale</span>
                  </div>
                  <div className="h-64 w-full">
                    {radarData.length >= 3 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                          <PolarGrid stroke="#334155" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 9 }} />
                          <Radar name="Avg Score" dataKey="score" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.35} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#0f172a',
                              borderColor: '#334155',
                              borderRadius: '8px',
                              fontSize: '12px',
                              color: '#f8fafc',
                            }}
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={radarData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                          <Bar dataKey="score" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Chart 2: Individual Report Comparison */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-white flex items-center justify-between">
                    <span>Completed Report Score Comparison</span>
                    <span className="text-[10px] text-cyan-400 font-mono">AI Fit vs Rubric %</span>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={comparisonBarData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                        <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            borderRadius: '8px',
                            fontSize: '12px',
                            color: '#f8fafc',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Bar dataKey="FitScore" name="AI Fit Score" fill="#6366f1" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="RubricPct" name="Rubric %" fill="#10b981" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 3: Multi-Factor Cohort Benchmark */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-white flex items-center justify-between">
                    <span>Multi-Factor Strategy Averages</span>
                    <span className="text-[10px] text-emerald-400 font-mono">Cohort Indices</span>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={multiFactorBarData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                        <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                        <Bar dataKey="Score" fill="#10b981" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 4: Adoption Status Breakdown */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-white flex items-center justify-between">
                    <span>Adoption &amp; Readiness Distribution</span>
                    <span className="text-[10px] text-purple-400 font-mono">{metrics.reportCount} Respondent(s)</span>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={adoptionPieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          innerRadius={42}
                          outerRadius={68}
                          paddingAngle={3}
                        >
                          {adoptionPieData.map((_, idx) => (
                            <Cell key={`adopt-${idx}`} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }} />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Demographics & Cohort Distribution Pills */}
              {data.cohortDistributions && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-2">
                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase text-purple-400 flex items-center gap-1">
                      <Users className="w-3 h-3" /> Age Cohort Mix
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {data.cohortDistributions.ageCohorts.map((c) => (
                        <span key={c.name} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-200 text-[11px]">
                          {c.name}: <strong>{c.count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase text-cyan-400 flex items-center gap-1">
                      <Globe2 className="w-3 h-3" /> Market Regions
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {data.cohortDistributions.marketRegions.map((m) => (
                        <span key={m.name} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-200 text-[11px]">
                          {m.name}: <strong>{m.count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Sectors Covered
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {data.cohortDistributions.marketSegments.map((s) => (
                        <span key={s.name} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-200 text-[11px]">
                          {s.name}: <strong>{s.count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Consolidated Executive Synthesis & Key Themes */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-indigo-500/30 space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-cyan-400" /> Consolidated Executive Synthesis
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                  {coerceDisplayText(data.consolidatedInsights?.executiveSummary)}
                </p>
                {data.consolidatedInsights?.keyThemes && data.consolidatedInsights.keyThemes.length > 0 && (
                  <div className="pt-2 border-t border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-2">
                      Cross-Report Key Themes
                    </div>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-200">
                      {data.consolidatedInsights.keyThemes.map((theme, idx) => (
                        <li key={idx} className="flex items-start gap-2 bg-slate-900/70 px-3 py-2 rounded-xl border border-slate-800">
                          <span className="text-cyan-400 font-bold">•</span>
                          <span>{coerceDisplayText(theme)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>

            {/* RECURRING STRENGTHS VS PRIORITY GAPS */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-3xl p-6 bg-emerald-950/20 border border-emerald-900/30 space-y-4">
                <h2 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> Top Recurring Positive Strengths
                </h2>
                <div className="space-y-2.5">
                  {(data.topPositiveSignals || []).map((sig, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-900/80 border border-emerald-900/40 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-emerald-300">
                        <span>{sig.title}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 shrink-0">
                          {sig.count}/{metrics.reportCount} report(s)
                        </span>
                      </div>
                      {sig.sampleEvidence && (
                        <p className="text-xs text-slate-300 italic">"{sig.sampleEvidence}"</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl p-6 bg-rose-950/20 border border-rose-900/30 space-y-4">
                <h2 className="text-sm font-bold text-rose-400 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" /> Top Priority Gaps &amp; Risk Signals
                </h2>
                <div className="space-y-2.5">
                  {(data.topIdentifiedGaps || []).map((gap, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-900/80 border border-rose-900/40 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-rose-300">
                        <span>{gap.title}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 shrink-0">
                          {gap.count}/{metrics.reportCount} • {gap.severity}
                        </span>
                      </div>
                      {gap.sampleDetail && gap.sampleDetail !== gap.title && (
                        <p className="text-xs text-slate-300">{gap.sampleDetail}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* PER-PILLAR AGGREGATED INSIGHTS */}
            <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4 border border-slate-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-400" /> Aggregated Category Pillar Breakdown
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(data.categoryAverages || []).map((cat, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider">{cat.category}</h3>
                      <span className="text-xs font-extrabold text-cyan-300 font-mono">
                        {cat.avgScore}/100 avg ({cat.reportCount})
                      </span>
                    </div>
                    {cat.sampleNarratives.length > 0 && (
                      <div className="space-y-1 text-xs text-slate-300">
                        {cat.sampleNarratives.map((nar, nIdx) => (
                          <p key={nIdx} className="leading-relaxed bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                            {nar}
                          </p>
                        ))}
                      </div>
                    )}
                    {cat.keyEntities.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {cat.keyEntities.map((ent, eIdx) => (
                          <span key={eIdx} className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                            {ent}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* CONSOLIDATED STRATEGIC RECOMMENDATIONS & ROADMAP */}
            {data.consolidatedInsights && (
              <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 border border-slate-800">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-indigo-400" /> Cohort-Wide Strategic Recommendations &amp; Roadmap
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(data.consolidatedInsights.strategicOptions || []).map((opt: any, idx: number) => (
                    <div key={idx} className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                            Option {idx + 1}
                          </span>
                          {opt.timeline && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                              {opt.timeline}
                            </span>
                          )}
                        </div>
                        <h3 className="text-xs font-bold text-white">{opt.option_label}</h3>
                        <p className="text-xs text-slate-300 leading-relaxed">{opt.rationale}</p>
                        {opt.expected_outcome_kpi && (
                          <div className="text-[11px] text-emerald-300 bg-emerald-950/20 border border-emerald-500/20 px-2.5 py-1.5 rounded-lg">
                            <strong>KPI:</strong> {opt.expected_outcome_kpi}
                          </div>
                        )}
                      </div>
                      <ul className="space-y-1 pt-2 border-t border-slate-800/80">
                        {(opt.recommended_actions || []).map((act: string, aIdx: number) => (
                          <li key={aIdx} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                            <span className="text-indigo-400">•</span>
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-800">
                  {(data.consolidatedInsights.progressiveRoadmap || []).map((phase: any, idx: number) => (
                    <div key={idx} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-indigo-300">{phase.phase}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                          {phase.timeframe}
                        </span>
                      </div>
                      <ul className="space-y-1">
                        {(phase.objectives || []).map((obj: string, oIdx: number) => (
                          <li key={oIdx} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                            <span className="text-indigo-400">•</span>
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                      {(phase.target_kpi || phase.targetKpi) && (
                        <div className="text-[10px] text-emerald-300 pt-1 border-t border-slate-800/80">
                          <strong>Target KPI:</strong> {phase.target_kpi || phase.targetKpi}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* INCLUDED INDIVIDUAL COMPLETED REPORTS TABLE */}
            <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4 border border-slate-800">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Included Completed Reports ({metrics.reportCount})
                </h2>
                <span className="text-[11px] text-slate-400">Click any session to inspect its full individual report</span>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/70">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 bg-slate-900/80">
                      <th className="py-2.5 px-3">Session / Participant</th>
                      <th className="py-2.5 px-3">Category &amp; Campaign</th>
                      <th className="py-2.5 px-3">Completed Date</th>
                      <th className="py-2.5 px-3">Segment &amp; Adoption</th>
                      <th className="py-2.5 px-3">Scores</th>
                      <th className="py-2.5 px-3 text-right print:hidden">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {(data.participantComparison || []).map((p) => (
                      <tr key={p.sessionId} className="hover:bg-slate-900/40">
                        <td className="py-3 px-3">
                          <div className="font-mono font-bold text-indigo-300">{p.sessionId}</div>
                          <div className="text-white font-semibold">{p.candidateName}</div>
                          {p.verified && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300">
                              <BadgeCheck className="w-3 h-3" /> Verified
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="text-purple-300 font-medium">{p.category}</div>
                          <div className="text-[11px] text-slate-400 max-w-[220px] truncate">{p.campaignTitle}</div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-slate-300">
                          {new Date(p.completedAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-3">
                          <div className="text-slate-200">{p.adoptionStatus}</div>
                          <div className="text-[10px] text-slate-400">
                            {p.ageCohort.split(' (')[0]} • {p.marketRegion}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-bold text-white">{p.overallScore}/100 Fit</div>
                          <div className="text-[11px] text-amber-300">{p.pointsPercentage}% Rubric</div>
                        </td>
                        <td className="py-3 px-3 text-right print:hidden">
                          <Link
                            href={`/report/${p.sessionId}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px]"
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default function ConsolidatedReportPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto py-20 text-center text-slate-400">
          Loading consolidated analytics dashboard...
        </div>
      }
    >
      <AdminAuthGate>
        <ConsolidatedReportContent />
      </AdminAuthGate>
    </Suspense>
  );
}
