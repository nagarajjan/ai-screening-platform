"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  AlertTriangle,
  Printer,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Compass,
  MessageSquareText,
  Layers,
  Award,
  Download,
  Check,
  HelpCircle,
  FileCheck
} from "lucide-react";
import Link from "next/link";
import { QuestionScorecard } from "@/types";

interface ReportPayload {
  sessionId: string;
  candidate_name?: string;
  candidate_email?: string;
  candidate_role?: string;
  generatedAt: string;
  campaignMeta: {
    title: string;
    domainCategory: string;
    audienceType: string;
  };
  totalPointsEarned?: number;
  totalPointsPossible?: number;
  pointsPercentage?: number;
  questionScorecards?: QuestionScorecard[];
  gatekeeperSummary: {
    passed: boolean;
    disqualifyReason?: string | null;
    responses: Record<string, any>;
  };
  verdict_status: string;
  overall_score: number;
  executive_summary: string;
  positive_indicators: Array<{
    title: string;
    evidence: string;
    category: string;
  }>;
  negative_indicators_and_gaps: Array<{
    title: string;
    detail: string;
    severity: "LOW" | "MODERATE" | "HIGH" | "VERIFY_ASR";
  }>;
  category_insights: Array<{
    category: string;
    score: number;
    risk_or_confidence_label: string;
    digested_narrative: string;
    key_entities_and_metrics: string[];
  }>;
  strategic_options: Array<{
    option_label: string;
    fit_tag: string;
    rationale: string;
    recommended_actions: string[];
  }>;
  progressive_roadmap: Array<{
    phase: string;
    timeframe: string;
    objectives: string[];
  }>;
  annotatedTranscript: Array<{
    turnIndex: number;
    insightCategory: string;
    questionText: string;
    rawInput: string;
    normalizedInput: string;
    appliedCorrections?: Array<{ from: string; to: string }>;
    digestedSummary: string;
    sentimentFlag: string;
    pointsAwarded?: number;
    maxPoints?: number;
    timestamp?: string;
  }>;
}

export default function ScreeningReportPage() {
  const params = useParams();
  const sessionId = params?.sessionId as string;
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;

    // 1. Check localStorage from just-completed screening session
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem(`report_${sessionId}`);
      if (cached) {
        try {
          setReport(JSON.parse(cached));
          setLoading(false);
          return;
        } catch (e) {
          console.warn("Error parsing cached report:", e);
        }
      }
    }

    // 2. Fetch from backend API
    fetch(`/api/report/${sessionId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setReport(data);
      })
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center text-slate-400">
        Loading analytical screening report...
      </div>
    );
  }

  if (!report) {
    return (
      <div className="max-w-xl mx-auto my-20 p-8 glass-panel border border-slate-800 rounded-2xl text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
        <h2 className="text-lg font-bold text-white">
          Report Not Found
        </h2>
        <p className="text-xs text-slate-400">
          No screening report was found for session ID <code className="text-indigo-400 font-mono">{sessionId}</code>.
        </p>
        <Link
          href="/owner"
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Owner Studio
        </Link>
      </div>
    );
  }

  const verdictBadgeStyle = (status: string) => {
    if (status.includes("HIGHLY_QUALIFIED") || status.includes("LOW_RISK") || status.includes("QUALIFIED") || status.includes("HIGH ALIGNMENT")) {
      return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    }
    if (status.includes("CAVEATS") || status.includes("MODERATE") || status.includes("MEDIUM")) {
      return "bg-amber-500/15 text-amber-400 border-amber-500/30";
    }
    return "bg-rose-500/15 text-rose-400 border-rose-500/30";
  };

  const handleExportMarkdown = () => {
    const md = `# DiagnosticOS Executive Insight Report
**Campaign:** ${report.campaignMeta.title}
**Domain:** ${report.campaignMeta.domainCategory}
**Audience:** ${report.campaignMeta.audienceType}
**Candidate / Participant:** ${report.candidate_name || "Anonymous Participant"}
**Session:** ${report.sessionId}
**Generated:** ${report.generatedAt}

## Verdict: ${report.verdict_status}
- **AI Qualitative Rating:** ${report.overall_score}/100
- **Grading Points Earned:** ${report.totalPointsEarned ?? "N/A"} / ${report.totalPointsPossible ?? "N/A"} (${report.pointsPercentage ?? "N/A"}%)

### Executive Synthesis
${report.executive_summary}

## Rubric Question Scorecards
${(report.questionScorecards || []).map(sc => `### [${sc.isMandatory ? 'Mandatory' : 'Optional'}] ${sc.category} (${sc.pointsAwarded}/${sc.maxPoints} pts)
- **Question:** ${sc.questionText}
- **Points Awarded:** ${sc.pointsAwarded}/${sc.maxPoints} pts
- **Rubric Assessment:** ${sc.scoringExplanation || sc.rubricEvaluation}`).join('\n\n')}

## Positive Indicators (${report.positive_indicators?.length || 0})
${(report.positive_indicators || []).map(p => `- **[${p.category}] ${p.title}**: ${p.evidence}`).join('\n')}

## Negative Indicators & Gaps (${report.negative_indicators_and_gaps?.length || 0})
${(report.negative_indicators_and_gaps || []).map(n => `- **[${n.severity}] ${n.title}**: ${n.detail}`).join('\n')}

## Category Insights
${(report.category_insights || []).map(c => `### ${c.category} (${c.score}/100 - ${c.risk_or_confidence_label})
${c.digested_narrative}
Metrics: ${c.key_entities_and_metrics?.join(', ')}`).join('\n\n')}

## Strategic Recommendations
${(report.strategic_options || []).map(o => `### ${o.option_label} (${o.fit_tag})
${o.rationale}
${o.recommended_actions?.map(a => `* ${a}`).join('\n')}`).join('\n\n')}

## Progressive Roadmap
${(report.progressive_roadmap || []).map(r => `### ${r.phase} (${r.timeframe})
${r.objectives?.map(obj => `* ${obj}`).join('\n')}`).join('\n\n')}

## Transcript
${(report.annotatedTranscript || []).map(t => `### Turn ${t.turnIndex}: ${t.questionText}
Participant: "${t.rawInput}"
${t.normalizedInput !== t.rawInput ? `Normalized: "${t.normalizedInput}"\n` : ''}AI Digested: ${t.digestedSummary}
Sentiment: ${t.sentimentFlag}`).join('\n\n')}
`;

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report_${sessionId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen py-6 px-4 print:py-0">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Top Action Bar */}
        <div className="flex items-center justify-between print:hidden">
          <Link
            href="/owner"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Owner Studio
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/80 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Export Markdown
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
            >
              <Printer className="w-4 h-4" /> Print / Export PDF
            </button>
          </div>
        </div>

        {/* SECTION 1: Executive Summary & DUAL SCORE HERO (Points + AI Rating) */}
        <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 border border-slate-800">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 mb-1">
                <span>{report.campaignMeta?.domainCategory}</span>
                <span>•</span>
                <span>{report.campaignMeta?.audienceType}</span>
              </div>
              <h1 className="text-2xl font-extrabold text-white">
                {report.campaignMeta?.title} — Analytical Report
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {report.candidate_name && (
                  <span className="mr-3">
                    Participant / Candidate: <strong className="text-white font-semibold">{report.candidate_name}</strong>
                    {report.candidate_role && ` (${report.candidate_role})`} •
                  </span>
                )}
                Session: <span className="font-mono text-indigo-300">{report.sessionId}</span> • Generated:{" "}
                {new Date(report.generatedAt).toLocaleString()}
              </p>
            </div>

            {/* DUAL SCORE CONTAINER */}
            <div className="flex items-center gap-4">
              {/* Grading Points Gauge */}
              {report.totalPointsPossible !== undefined && (
                <div className="p-3 rounded-2xl bg-slate-900/80 border border-amber-500/30 text-right">
                  <div className="text-[10px] uppercase font-bold text-amber-400 flex items-center justify-end gap-1">
                    <Award className="w-3 h-3" /> Rubric Points
                  </div>
                  <div className="text-2xl font-extrabold text-amber-300 mt-0.5">
                    {report.totalPointsEarned}
                    <span className="text-xs font-normal text-slate-400">
                      /{report.totalPointsPossible} ({report.pointsPercentage}%)
                    </span>
                  </div>
                </div>
              )}

              {/* AI Qualitative Rating */}
              <div className="p-3 rounded-2xl bg-slate-900/80 border border-indigo-500/30 text-right">
                <div className="text-[10px] uppercase font-bold text-indigo-400 flex items-center justify-end gap-1">
                  <Sparkles className="w-3 h-3" /> AI Model Fit
                </div>
                <div className="text-2xl font-extrabold text-white mt-0.5">
                  {report.overall_score}
                  <span className="text-xs font-normal text-slate-400">/100</span>
                </div>
              </div>

              <span
                className={`px-3.5 py-2 rounded-2xl text-xs font-bold border uppercase tracking-wider ${verdictBadgeStyle(
                  report.verdict_status || ""
                )}`}
              >
                {report.verdict_status?.replace(/_/g, " ")}
              </span>
            </div>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Executive Synthesis
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
              {report.executive_summary}
            </p>
          </div>

          {/* Stage 1 Gatekeeper Snapshot */}
          {report.gatekeeperSummary?.responses &&
            Object.keys(report.gatekeeperSummary.responses).length > 0 && (
              <div className="pt-6 border-t border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> Stage 1
                  Audience Gatekeeper Verification
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Object.entries(report.gatekeeperSummary.responses).map(
                    ([key, val]) => (
                      <div
                        key={key}
                        className="p-3 bg-slate-950/60 rounded-xl border border-slate-800"
                      >
                        <div className="text-[11px] text-slate-400 capitalize">
                          {key.replace(/_/g, " ")}
                        </div>
                        <div className="text-xs font-semibold text-slate-200 mt-0.5">
                          {Array.isArray(val)
                            ? val.join(", ")
                            : typeof val === "boolean"
                            ? val
                              ? "Yes"
                              : "No"
                            : String(val)}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}
        </section>

        {/* SECTION: QUESTION SCORECARD TABLE (Mandatory vs Optional + Points Earned) */}
        {report.questionScorecards && report.questionScorecards.length > 0 && (
          <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4 border border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" /> Rubric Question Scorecards & Grading Points
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Detailed evaluation of candidate/customer responses against configured grading criteria.
                </p>
              </div>
              <div className="text-xs font-mono text-amber-300 bg-amber-950/30 border border-amber-900/40 px-3 py-1 rounded-xl">
                Total: {report.totalPointsEarned} / {report.totalPointsPossible} pts ({report.pointsPercentage}%)
              </div>
            </div>

            <div className="space-y-3">
              {report.questionScorecards.map((sc, idx) => (
                <div
                  key={sc.questionId || idx}
                  className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-indigo-300">
                        Q{idx + 1} • {sc.category}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                          sc.isMandatory
                            ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                            : "bg-slate-800 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {sc.isMandatory ? "Mandatory" : "Optional"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full">
                        {sc.pointsAwarded} / {sc.maxPoints} Points
                      </span>
                    </div>
                  </div>

                  <div className="text-xs font-medium text-slate-200">
                    "{sc.questionText}"
                  </div>

                  <div className="text-xs text-slate-300 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800 space-y-2">
                    <div>
                      <strong className="text-amber-400">Rubric Feedback:</strong> {sc.scoringExplanation || sc.rubricEvaluation}
                    </div>
                    {(sc as any).audioDataUrl && (
                      <div className="pt-1 flex items-center gap-2">
                        <span className="text-[11px] text-cyan-400 font-semibold">Voice Recording:</span>
                        <audio controls src={(sc as any).audioDataUrl} className="h-7 max-w-xs" />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* SECTION 2: Positive vs. Negative Signal Matrix */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Positive Indicators */}
          <div className="rounded-3xl p-6 bg-emerald-950/20 border border-emerald-900/30 space-y-4">
            <h2 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Positive
              Indicators & Verified Strengths ({report.positive_indicators?.length || 0})
            </h2>
            <div className="space-y-3">
              {(report.positive_indicators || []).map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-slate-900/80 rounded-xl border border-emerald-900/40 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
                    <span>{item.title}</span>
                    <span className="text-[10px] font-mono text-emerald-400/80">
                      [{item.category}]
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed italic">
                    "{item.evidence}"
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Negative Indicators & Gaps */}
          <div className="rounded-3xl p-6 bg-rose-950/20 border border-rose-900/30 space-y-4">
            <h2 className="text-sm font-bold text-rose-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" /> Risk Signals &
              Competency Gaps ({report.negative_indicators_and_gaps?.length || 0})
            </h2>
            <div className="space-y-3">
              {(report.negative_indicators_and_gaps || []).map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-slate-900/80 rounded-xl border border-rose-900/40 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-rose-300">
                    <span>{item.title}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      {item.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3: Category-by-Category Insight Breakdown */}
        <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 border border-slate-800">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-400" /> Category-by-Category
              Analytical Insights
            </h2>
            <p className="text-xs text-slate-400">
              In-depth breakdown across defined evaluation criteria pillars.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(report.category_insights || []).map((cat, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    {cat.category}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-indigo-300">
                      {cat.score}/100
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {cat.risk_or_confidence_label}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {cat.digested_narrative}
                </p>

                {cat.key_entities_and_metrics?.length > 0 && (
                  <div className="pt-2 border-t border-slate-850">
                    <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">
                      Key Metrics & Entities
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {cat.key_entities_and_metrics.map((ent, i) => (
                        <span
                          key={i}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300"
                        >
                          {ent}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4: Strategic Recommendations & Progressive Roadmap */}
        <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 border border-slate-800">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-indigo-400" /> Strategic
              Options & Actionable Roadmap
            </h2>
            <p className="text-xs text-slate-400">
              Prescriptive paths and execution timelines tailored to this assessment.
            </p>
          </div>

          {/* Options */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(report.strategic_options || []).map((opt, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      Option {idx + 1}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      {opt.fit_tag}
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-white">
                    {opt.option_label}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {opt.rationale}
                  </p>
                </div>

                {opt.recommended_actions?.length > 0 && (
                  <div className="pt-3 border-t border-slate-850 space-y-1">
                    <div className="text-[10px] uppercase font-bold text-slate-400">
                      Recommended Actions
                    </div>
                    <ul className="space-y-1">
                      {opt.recommended_actions.map((act, i) => (
                        <li
                          key={i}
                          className="text-[11px] text-slate-300 flex items-start gap-1.5"
                        >
                          <span className="text-indigo-400 mt-0.5">•</span>
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Progressive Roadmap */}
          {report.progressive_roadmap?.length > 0 && (
            <div className="pt-6 border-t border-slate-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Progressive Implementation Roadmap
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {report.progressive_roadmap.map((phase, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-indigo-300">
                        {phase.phase}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {phase.timeframe}
                      </span>
                    </div>
                    <ul className="space-y-1 pt-1">
                      {phase.objectives?.map((obj, i) => (
                        <li
                          key={i}
                          className="text-[11px] text-slate-300 flex items-start gap-1.5"
                        >
                          <span className="text-indigo-400">•</span>
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* SECTION 5: Annotated Transcript with ASR Normalization Highlights */}
        <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4 border border-slate-800">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <MessageSquareText className="w-4 h-4 text-indigo-400" /> SECTION 5:
              Annotated Full Verbatim Transcript
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Every turn preserves verbatim raw audio, domain normalization, and structured digestion.
            </p>
          </div>

          <div className="space-y-3">
            {(report.annotatedTranscript || []).map((turn) => {
              const hasCorrection =
                turn.appliedCorrections && turn.appliedCorrections.length > 0;
              return (
                <div
                  key={turn.turnIndex}
                  className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-indigo-300">
                      Turn {turn.turnIndex} • {turn.insightCategory}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        turn.sentimentFlag === "POSITIVE"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : turn.sentimentFlag === "NEGATIVE_RISK"
                          ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                          : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      }`}
                    >
                      {turn.sentimentFlag}
                    </span>
                  </div>

                  <div className="text-xs text-slate-400 font-medium">
                    Q: {turn.questionText}
                  </div>

                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1.5">
                    <div className="text-xs text-slate-200">
                      <strong className="text-indigo-400">Verbatim:</strong> "
                      {turn.rawInput}"
                    </div>

                    {hasCorrection && (
                      <div className="text-[11px] text-amber-300 bg-amber-950/20 p-2 rounded border border-amber-900/30 flex items-center gap-1.5">
                        <span>ASR Normalized:</span>
                        <span className="font-mono">"{turn.normalizedInput}"</span>
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-slate-300 bg-indigo-950/20 p-2.5 rounded-lg border border-indigo-900/30">
                    <strong className="text-indigo-400">AI Digested:</strong>{" "}
                    {turn.digestedSummary}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
