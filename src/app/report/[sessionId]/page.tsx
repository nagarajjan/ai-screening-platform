"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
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
  Share2,
  Mail,
  Copy,
  Check,
  Lock,
  BarChart3,
  FileSpreadsheet,
  FileJson,
  MessageCircle,
  BadgeCheck,
  TrendingUp,
  Target,
  Globe2,
  Users,
} from "lucide-react";
import Link from "next/link";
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
} from "recharts";
import {
  QuestionScorecard,
  AdminVerificationMeta,
  ParticipantIntakeData,
  ReportInsightFactors,
} from "@/types";
import { coerceDisplayText, coerceStringList, detectUncorroboratedNumericClaims } from "@/lib/insight-factors";
import AdminAuthGate from "@/components/AdminAuthGate";

interface ReportPayload {
  sessionId: string;
  accessMode?: "admin" | "stakeholder";
  shareToken?: string;
  adminVerification?: AdminVerificationMeta;
  modelUsed?: string;
  modality?: "voice" | "text";
  candidate_name?: string;
  candidate_email?: string;
  candidate_role?: string;
  maskedIntake?: ParticipantIntakeData;
  rawIntake?: ParticipantIntakeData;
  generatedAt: string;
  campaignMeta: {
    title: string;
    domainCategory: string;
    audienceType: string;
  };
  totalPointsEarned?: number;
  totalPointsPossible?: number;
  pointsPercentage?: number;
  questionScorecards?: Array<QuestionScorecard & { candidateComments?: string; audioDataUrl?: string }>;
  insightFactors?: ReportInsightFactors;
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
    priority?: string;
    timeline?: string;
    owner?: string;
    trade_offs?: string;
    expected_outcome_kpi?: string;
    dimension_impacts?: Array<{
      dimension: string;
      currentValue: string;
      targetValue: string;
      segmentFocus?: string;
    }>;
    rationale: string;
    recommended_actions: string[];
  }>;
  progressive_roadmap: Array<{
    phase: string;
    timeframe: string;
    owner?: string;
    focus_dimensions?: string[];
    focusDimensions?: string[];
    target_kpi?: string;
    targetKpi?: string;
    objectives: string[];
  }>;
  annotatedTranscript: Array<{
    turnIndex: number;
    insightCategory: string;
    questionText: string;
    rawInput: string;
    normalizedInput: string;
    candidateComments?: string;
    appliedCorrections?: Array<{ from: string; to: string }>;
    digestedSummary: string;
    sentimentFlag: string;
    pointsAwarded?: number;
    maxPoints?: number;
    audioDataUrl?: string;
    timestamp?: string;
  }>;
}

const PIE_COLORS = ["#10b981", "#f43f5e", "#f59e0b"];

function ScreeningReportContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const sessionId = params?.sessionId as string;
  const shareToken = searchParams?.get("shareToken");

  const [report, setReport] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);

  // Accountable Human-in-the-Loop (HITL) Judgment State
  const [verifierName, setVerifierName] = useState("");
  const [reviewerRole, setReviewerRole] = useState("Hiring Panel Chair / Executive Owner");
  const [decisionOutcome, setDecisionOutcome] = useState<
    "CONFIRMED_AFTER_REVIEW" | "MODIFIED_OVERRIDE" | "HOLD_PENDING_CORROBORATION" | "REJECTED_BY_HUMAN"
  >("CONFIRMED_AFTER_REVIEW");
  const [humanOverrideScore, setHumanOverrideScore] = useState("");
  const [humanOverrideVerdict, setHumanOverrideVerdict] = useState("");
  const [attestTranscript, setAttestTranscript] = useState(false);
  const [attestClaims, setAttestClaims] = useState(false);
  const [attestCompliance, setAttestCompliance] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState("");
  const [verificationSuccess, setVerificationSuccess] = useState("");

  // Share Panel & PII Visibility State
  const [showSharePanel, setShowSharePanel] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [revealPii, setRevealPii] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    const query = shareToken ? `?shareToken=${encodeURIComponent(shareToken)}` : "";
    fetch(`/api/report/${sessionId}${query}`, { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) {
          setAuthError(true);
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => {
        if (data) {
          setReport(data);
          if (data.adminVerification?.verifiedBy) {
            setVerifierName(data.adminVerification.verifiedBy);
          }
          if (data.adminVerification?.reviewerRole) {
            setReviewerRole(data.adminVerification.reviewerRole);
          }
          if (data.adminVerification?.decisionOutcome) {
            setDecisionOutcome(data.adminVerification.decisionOutcome);
          }
          if (data.adminVerification?.humanOverrideScore !== undefined) {
            setHumanOverrideScore(String(data.adminVerification.humanOverrideScore));
          }
          if (data.adminVerification?.humanOverrideVerdict) {
            setHumanOverrideVerdict(data.adminVerification.humanOverrideVerdict);
          }
          if (data.adminVerification?.attestationChecks) {
            setAttestTranscript(Boolean(data.adminVerification.attestationChecks.reviewedVerbatimTranscript));
            setAttestClaims(Boolean(data.adminVerification.attestationChecks.checkedUnverifiedClaims));
            setAttestCompliance(Boolean(data.adminVerification.attestationChecks.confirmedLegalCompliance));
          }
          if (data.adminVerification?.adminNotes) {
            setAdminNotes(data.adminVerification.adminNotes);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [sessionId, shareToken]);

  const handleToggleVerification = async (verified: boolean) => {
    if (!report) return;
    setVerificationError("");
    setVerificationSuccess("");
    setVerifying(true);
    try {
      const res = await fetch(`/api/report/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verified,
          verifiedBy: verifierName.trim() || "Authorized Reviewer",
          reviewerRole: reviewerRole.trim(),
          decisionOutcome: verified ? decisionOutcome : "HOLD_PENDING_CORROBORATION",
          humanOverrideScore:
            decisionOutcome === "MODIFIED_OVERRIDE" && humanOverrideScore.trim() !== ""
              ? Number(humanOverrideScore)
              : undefined,
          humanOverrideVerdict:
            decisionOutcome === "MODIFIED_OVERRIDE" && humanOverrideVerdict.trim() !== ""
              ? humanOverrideVerdict.trim()
              : undefined,
          attestationChecks: {
            reviewedVerbatimTranscript: attestTranscript,
            checkedUnverifiedClaims: attestClaims,
            confirmedLegalCompliance: attestCompliance,
          },
          adminNotes: adminNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerificationError(data.error || "Could not record human decision sign-off.");
      } else if (data.adminVerification) {
        setReport({
          ...report,
          adminVerification: data.adminVerification,
          ...(data.overall_score !== undefined ? { overall_score: data.overall_score } : {}),
          ...(data.verdict_status ? { verdict_status: data.verdict_status } : {}),
        });
        setVerificationSuccess("Accountable human judgment & audit record saved.");
      }
    } catch (e) {
      console.error("Failed updating verification:", e);
      setVerificationError("Network error while saving human judgment record.");
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center text-slate-400">
        Loading analytical screening report...
      </div>
    );
  }

  if (authError) {
    return (
      <div className="max-w-xl mx-auto my-20 p-8 glass-panel border border-rose-500/30 rounded-2xl text-center space-y-4">
        <Lock className="w-10 h-10 text-rose-400 mx-auto" />
        <h2 className="text-lg font-bold text-white">
          Access Restricted — Administrator Verification Required
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Evaluation reports cannot be viewed from a participant link. Only verified Administrators or stakeholders with an official shared report link can view this report.
        </p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="max-w-xl mx-auto my-20 p-8 glass-panel border border-slate-800 rounded-2xl text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
        <h2 className="text-lg font-bold text-white">Report Not Found</h2>
        <p className="text-xs text-slate-400">
          No screening report was found for session ID{" "}
          <code className="text-indigo-400 font-mono">{sessionId}</code>.
        </p>
        <Link
          href="/owner/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Admin Dashboard
        </Link>
      </div>
    );
  }

  const isAdminMode = report.accessMode === "admin";
  const stakeholderUrl =
    typeof window !== "undefined" && report.shareToken
      ? `${window.location.origin}/report/${sessionId}?shareToken=${encodeURIComponent(report.shareToken)}`
      : typeof window !== "undefined"
      ? window.location.href
      : "";

  const verdictBadgeStyle = (status: string) => {
    if (
      status.includes("HIGHLY_QUALIFIED") ||
      status.includes("LOW_RISK") ||
      status.includes("QUALIFIED") ||
      status.includes("HIGH ALIGNMENT")
    ) {
      return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    }
    if (status.includes("CAVEATS") || status.includes("MODERATE") || status.includes("MEDIUM")) {
      return "bg-amber-500/15 text-amber-400 border-amber-500/30";
    }
    return "bg-rose-500/15 text-rose-400 border-rose-500/30";
  };

  // Prepare Visual Chart Data
  const radarData = (report.category_insights || []).map((c) => ({
    subject: c.category.length > 20 ? c.category.slice(0, 18) + "…" : c.category,
    fullSubject: c.category,
    score: Number(c.score) || 0,
    fullMark: 100,
  }));

  const questionBarData =
    (report.questionScorecards || []).length > 0
      ? (report.questionScorecards || []).map((q, idx) => ({
          name: `Q${idx + 1}`,
          category: q.category,
          Earned: q.pointsAwarded ?? 0,
          Max: q.maxPoints ?? 25,
        }))
      : (report.category_insights || []).map((c, idx) => ({
          name: `P${idx + 1}`,
          category: c.category,
          Earned: c.score,
          Max: 100,
        }));

  const positiveCount = report.positive_indicators?.length || 0;
  const riskCount = report.negative_indicators_and_gaps?.length || 0;
  const signalPieData = [
    { name: "Positive Signals", value: Math.max(positiveCount, 0) },
    { name: "Gaps / Risks", value: Math.max(riskCount, 0) },
  ].filter((d) => d.value > 0);
  if (signalPieData.length === 0) {
    signalPieData.push({ name: "Baseline Evaluated", value: 1 });
  }

  const buildShareTextSummary = () => {
    const verificationText = report.adminVerification?.verified
      ? `Verified by ${report.adminVerification.verifiedBy || "Administrator"}`
      : "Pending Admin Verification";
    return [
      `DiagnosticOS Screening Report — ${report.campaignMeta?.title}`,
      `Candidate / Participant: ${report.candidate_name || "Participant"}`,
      `Session ID: ${report.sessionId}`,
      `AI Fit Score: ${report.overall_score}/100 | Rubric Points: ${report.totalPointsEarned ?? "N/A"}/${report.totalPointsPossible ?? "N/A"} (${report.pointsPercentage ?? "N/A"}%)`,
      `Verdict: ${report.verdict_status?.replace(/_/g, " ")} (${verificationText})`,
      ``,
      `Executive Summary:`,
      `${coerceDisplayText(report.executive_summary)}`,
      ``,
      `View Full Interactive Report & Charts:`,
      `${stakeholderUrl}`,
    ].join("\n");
  };

  const handleShareEmail = () => {
    const subject = encodeURIComponent(
      `Screening Report: ${report.candidate_name || "Participant"} — ${report.campaignMeta?.title} (${report.overall_score}/100)`
    );
    const body = encodeURIComponent(buildShareTextSummary());
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(buildShareTextSummary());
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  };

  const handleExportMarkdown = () => {
    const md = `# DiagnosticOS Executive Insight Report
**Campaign:** ${report.campaignMeta.title}
**Domain:** ${report.campaignMeta.domainCategory}
**Audience:** ${report.campaignMeta.audienceType}
**Candidate / Participant:** ${report.candidate_name || "Anonymous Participant"}
**Session:** ${report.sessionId}
**Generated:** ${report.generatedAt}
**Admin Verification:** ${report.adminVerification?.verified ? `Verified by ${report.adminVerification.verifiedBy} at ${report.adminVerification.verifiedAt}` : "Pending Administrator Verification"}

## Verdict: ${report.verdict_status}
- **AI Qualitative Rating:** ${report.overall_score}/100
- **Grading Points Earned:** ${report.totalPointsEarned ?? "N/A"} / ${report.totalPointsPossible ?? "N/A"} (${report.pointsPercentage ?? "N/A"}%)

### Executive Synthesis
${coerceDisplayText(report.executive_summary)}

${report.insightFactors ? `## Multi-Factor Insight Summary (Age, Market, Edge, Growth & Gaps)
- **Strategic Status:** ${report.insightFactors.strategicStatusLabel}
- **Respondent View:** ${report.insightFactors.respondentView}
- **Age Cohort:** ${report.insightFactors.ageCohort} — ${report.insightFactors.ageCohortSummary}
- **Market & Segment:** ${report.insightFactors.marketRegion} (${report.insightFactors.marketSegment})
- **Adoption Status:** ${report.insightFactors.adoptionStatus}
- **Expectation Alignment Score:** ${report.insightFactors.expectationAlignmentScore}/100
- **Competitive Edge Score:** ${report.insightFactors.competitiveEdgeScore}/100 — ${report.insightFactors.competitiveEdgeSummary}
- **Development Growth Score:** ${report.insightFactors.developmentGrowthScore}/100 — ${report.insightFactors.developmentGrowthSummary}
- **Identified Gaps:**
${report.insightFactors.identifiedGaps.map((g) => `  - ${g}`).join("\n")}
` : ""}
## Rubric Question Scorecards
${(report.questionScorecards || []).map((sc, i) => `### Q${i + 1} [${sc.isMandatory ? "Mandatory" : "Optional"}] ${sc.category} (${sc.pointsAwarded}/${sc.maxPoints} pts)
- **Question:** ${sc.questionText}
- **Answer:** ${sc.candidateAnswer || ""}
${sc.candidateComments ? `- **Comments:** ${sc.candidateComments}\n` : ""}- **Points Awarded:** ${sc.pointsAwarded}/${sc.maxPoints} pts
- **Rubric Assessment:** ${sc.scoringExplanation || sc.rubricEvaluation}`).join("\n\n")}

## Positive Indicators (${report.positive_indicators?.length || 0})
${(report.positive_indicators || []).map((p) => `- **[${p.category}] ${p.title}**: ${p.evidence}`).join("\n")}

## Negative Indicators & Gaps (${report.negative_indicators_and_gaps?.length || 0})
${(report.negative_indicators_and_gaps || []).map((n) => `- **[${n.severity}] ${n.title}**: ${n.detail}`).join("\n")}

## Category Insights
${(report.category_insights || []).map((c) => `### ${c.category} (${c.score}/100 - ${c.risk_or_confidence_label})
${c.digested_narrative}
Metrics: ${c.key_entities_and_metrics?.join(", ")}`).join("\n\n")}

## Strategic Recommendations (Timelines & Dimension Targets)
${(report.strategic_options || []).map((o) => `### ${o.option_label} (${o.fit_tag}${o.priority ? ` • ${o.priority}` : ""})
- **Timeline:** ${o.timeline || "TBD"} | **Owner:** ${o.owner || "Admin / Strategy Lead"}
${o.expected_outcome_kpi ? `- **Expected Outcome / KPI:** ${o.expected_outcome_kpi}\n` : ""}${o.trade_offs ? `- **Trade-offs:** ${o.trade_offs}\n` : ""}${o.dimension_impacts?.length ? `- **Dimension Targets:**\n${o.dimension_impacts.map((d) => `  - ${d.dimension}: ${d.currentValue} -> ${d.targetValue}${d.segmentFocus ? ` (${d.segmentFocus})` : ""}`).join("\n")}\n` : ""}- **Rationale:** ${o.rationale}
${o.recommended_actions?.map((a) => `* ${a}`).join("\n")}`).join("\n\n")}

## Progressive Roadmap
${(report.progressive_roadmap || []).map((r) => `### ${r.phase} (${r.timeframe})
${r.owner ? `- **Owner:** ${r.owner}\n` : ""}${(r.target_kpi || r.targetKpi) ? `- **Target KPI:** ${r.target_kpi || r.targetKpi}\n` : ""}${(r.focus_dimensions || r.focusDimensions)?.length ? `- **Focus Dimensions:** ${(r.focus_dimensions || r.focusDimensions)?.join(", ")}\n` : ""}${r.objectives?.map((obj) => `* ${obj}`).join("\n")}`).join("\n\n")}

## Transcript
${(report.annotatedTranscript || []).map((t) => `### Turn ${t.turnIndex}: ${t.questionText}
Participant: "${t.rawInput}"
${t.candidateComments ? `Comments: "${t.candidateComments}"\n` : ""}${t.normalizedInput !== t.rawInput ? `Normalized: "${t.normalizedInput}"\n` : ""}AI Digested: ${t.digestedSummary}
Sentiment: ${t.sentimentFlag}`).join("\n\n")}
`;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report_${sessionId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const escapeCsv = (val: any) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Session ID", "Candidate", "Campaign", "Category", "Question", "Mandatory", "Points Awarded", "Max Points", "Candidate Answer", "Comments", "Rubric Evaluation"],
      ...(report.questionScorecards || []).map((sc) => [
        report.sessionId,
        report.candidate_name || "Participant",
        report.campaignMeta?.title,
        sc.category,
        sc.questionText,
        sc.isMandatory ? "Yes" : "No",
        sc.pointsAwarded,
        sc.maxPoints,
        sc.candidateAnswer || "",
        sc.candidateComments || "",
        sc.scoringExplanation || sc.rubricEvaluation,
      ]),
    ];
    const csvContent = rows.map((r) => r.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scorecard_${sessionId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const cleanPayload = { ...report };
    delete cleanPayload.shareToken;
    const blob = new Blob([JSON.stringify(cleanPayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report_${sessionId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen py-6 px-4 print:py-0">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          {isAdminMode ? (
            <Link
              href="/owner/dashboard"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Admin Dashboard
            </Link>
          ) : (
            <div className="inline-flex items-center gap-2 text-xs text-indigo-300 bg-indigo-950/40 border border-indigo-500/30 px-3 py-1.5 rounded-xl">
              <ShieldCheck className="w-4 h-4" />
              <span>Shared Stakeholder Report (Read-Only)</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {isAdminMode && (
              <button
                type="button"
                onClick={() => setShowSharePanel(!showSharePanel)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
              >
                <Share2 className="w-3.5 h-3.5" /> Share to Interested Party
              </button>
            )}
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/80 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Markdown
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/80 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/80 transition-colors"
            >
              <FileJson className="w-3.5 h-3.5" /> JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
            >
              <Printer className="w-4 h-4" /> Print / PDF
            </button>
          </div>
        </div>

        {/* Multi-Channel Share Drawer (Admin Only) */}
        {isAdminMode && showSharePanel && (
          <div className="glass-panel p-5 rounded-2xl border border-emerald-500/40 bg-emerald-950/10 space-y-4 print:hidden">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                <Share2 className="w-4 h-4" />
                <span>Share Report with Interested Parties (Hiring Panel / Client / Management)</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowSharePanel(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                readOnly
                value={stakeholderUrl}
                className="flex-1 min-w-[240px] px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-emerald-300"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(stakeholderUrl);
                  setCopiedShareLink(true);
                  setTimeout(() => setCopiedShareLink(false), 2000);
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                {copiedShareLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedShareLink ? "Link Copied!" : "Copy Secure Link"}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleShareEmail}
                className="px-3.5 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 text-xs font-semibold flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Share via Email</span>
              </button>
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Share via WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(buildShareTextSummary());
                  setCopiedSummary(true);
                  setTimeout(() => setCopiedSummary(false), 2000);
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
              >
                {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSummary ? "Copied Brief!" : "Copy Brief for Slack / Teams"}</span>
              </button>
            </div>
          </div>
        )}

        {/* EXECUTIVE HEADER & KPI STRIP */}
        <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 border border-slate-800">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-400 mb-1">
                <span>{report.campaignMeta?.domainCategory}</span>
                <span>•</span>
                <span>{report.campaignMeta?.audienceType}</span>
                {report.adminVerification?.verified ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px]">
                    <BadgeCheck className="w-3 h-3" /> Verified by {report.adminVerification.verifiedBy || "Admin"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px]">
                    Pending Admin Verification
                  </span>
                )}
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
                {report.modelUsed && (
                  <span className="ml-2 text-purple-300">
                    • AI Model: <strong>{report.modelUsed}</strong>
                  </span>
                )}
              </p>
            </div>

            {/* Verdict Pill */}
            <span
              className={`px-4 py-2 rounded-2xl text-xs font-bold border uppercase tracking-wider ${verdictBadgeStyle(
                report.verdict_status || ""
              )}`}
            >
              {report.verdict_status?.replace(/_/g, " ")}
            </span>
          </div>

          {/* PARTICIPANT INTAKE & PII PRIVACY SUMMARY (Masked by Default) */}
          {(report.maskedIntake || report.rawIntake) && (
            <div className="p-4 rounded-2xl bg-slate-950/75 border border-emerald-500/25 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    Participant Profile & Demographics (
                    {revealPii && isAdminMode ? "Admin PII Revealed" : "PII Protected / Masked"})
                  </span>
                </div>
                {isAdminMode && report.rawIntake && (
                  <button
                    type="button"
                    onClick={() => setRevealPii(!revealPii)}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold transition-colors"
                  >
                    {revealPii ? "Hide / Mask PII" : "Admin: Reveal PII"}
                  </button>
                )}
              </div>
              {(() => {
                const activeIntake =
                  revealPii && isAdminMode && report.rawIntake
                    ? report.rawIntake
                    : report.maskedIntake || report.rawIntake;
                if (!activeIntake) return null;
                return (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block uppercase">Name / ID</span>
                      <span className="text-slate-200 font-semibold">
                        {activeIntake.displayName || report.candidate_name || "Participant"}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block uppercase">Email</span>
                      <span className="text-slate-200 font-mono text-[11px] break-all">
                        {activeIntake.email || "—"}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block uppercase">Age</span>
                      <span className="text-slate-200 font-semibold">{activeIntake.age || "—"}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block uppercase">Country</span>
                      <span className="text-slate-200 font-semibold">{activeIntake.country || "—"}</span>
                    </div>
                    {activeIntake.phone && (
                      <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                        <span className="text-[10px] text-slate-500 block uppercase">Phone</span>
                        <span className="text-slate-200 font-mono text-[11px]">{activeIntake.phone}</span>
                      </div>
                    )}
                    {activeIntake.race && (
                      <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                        <span className="text-[10px] text-slate-500 block uppercase">Race / Ethnicity</span>
                        <span className="text-slate-200">{activeIntake.race}</span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* NON-BINDING AI DECISION-SUPPORT & EVIDENTIARY DISCLOSURE */}
          <div className="p-3.5 rounded-2xl bg-amber-950/25 border border-amber-500/35 text-[11px] text-amber-100/90 flex items-start gap-2.5 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-amber-300">Non-Binding AI Decision Support &amp; Epistemic Notice:</strong>{" "}
              Metrics reflect automated rubric scoring of <em>self-reported participant statements</em>, not independently audited proof. Uncorroborated ROI/performance figures require documentary evidence or reference checks. Final hiring, compliance, or commercial decisions remain solely the responsibility of qualified human decision-makers.
            </div>
          </div>

          {/* TOP ANALYTICS DASHBOARD: KPI SUMMARY CARDS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-slate-950/70 border border-indigo-500/30 space-y-1">
              <div className="text-[11px] uppercase font-bold text-indigo-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> AI Fit Score
              </div>
              <div className="text-3xl font-extrabold text-white">
                {report.overall_score}
                <span className="text-xs font-normal text-slate-400">/100</span>
              </div>
              <div className="text-[11px] text-slate-400">Overall diagnostic rating</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/70 border border-amber-500/30 space-y-1">
              <div className="text-[11px] uppercase font-bold text-amber-400 flex items-center gap-1">
                <Award className="w-3.5 h-3.5" /> Rubric Score
              </div>
              <div className="text-3xl font-extrabold text-amber-300">
                {report.pointsPercentage ?? report.overall_score}%
              </div>
              <div className="text-[11px] text-slate-400">
                {report.totalPointsEarned ?? 0} / {report.totalPointsPossible ?? 100} points earned
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/70 border border-emerald-500/30 space-y-1">
              <div className="text-[11px] uppercase font-bold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Evidence Signals
              </div>
              <div className="text-3xl font-extrabold text-emerald-300">
                {positiveCount}
                <span className="text-sm font-semibold text-rose-400 ml-2">/ {riskCount} risks</span>
              </div>
              <div className="text-[11px] text-slate-400">Verified positive vs gap flags</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/70 border border-cyan-500/30 space-y-1">
              <div className="text-[11px] uppercase font-bold text-cyan-400 flex items-center gap-1">
                <BarChart3 className="w-3.5 h-3.5" /> Questions & Mode
              </div>
              <div className="text-3xl font-extrabold text-cyan-300">
                {report.questionScorecards?.length || report.annotatedTranscript?.length || 0}
                <span className="text-xs font-semibold uppercase text-slate-400 ml-2">
                  ({report.modality || "voice"})
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Gatekeeper: {report.gatekeeperSummary?.passed ? "PASSED" : "FLAGGED"}
              </div>
            </div>
          </div>

          {/* TOP ANALYTICS GRAPHS (Visual Review Dashboard above Detailed Content) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2">
            {/* Graph 1: Category Competency Radar */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-white flex items-center justify-between">
                <span>Competency & Pillar Radar</span>
                <span className="text-[10px] text-indigo-400 font-mono">0–100 Scale</span>
              </div>
              <div className="h-60 w-full">
                {radarData.length >= 3 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                      <PolarGrid stroke="#334155" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 9 }} />
                      <Radar
                        name="Score"
                        dataKey="score"
                        stroke="#6366f1"
                        fill="#6366f1"
                        fillOpacity={0.4}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "8px",
                          fontSize: "12px",
                          color: "#f8fafc",
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={radarData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="subject" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="score" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Graph 2: Question-by-Question Points Bar Chart */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-white flex items-center justify-between">
                <span>Question Scoring Breakdown</span>
                <span className="text-[10px] text-amber-400 font-mono">Earned vs Max</span>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={questionBarData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "#f8fafc",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar dataKey="Earned" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Max" fill="#334155" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Graph 3: Signal Health Donut Chart */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-white flex items-center justify-between">
                <span>Positive vs Risk Signal Balance</span>
                <span className="text-[10px] text-emerald-400 font-mono">Evidence Ratio</span>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={signalPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={45}
                      outerRadius={72}
                      paddingAngle={4}
                    >
                      {signalPieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "#f8fafc",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* MULTI-FACTOR INSIGHT PANEL: AGE, MARKET, COMPETITIVE EDGE, GROWTH, ADOPTION & GAPS */}
          {report.insightFactors && (
            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-950/90 via-indigo-950/20 to-slate-950/90 border border-indigo-500/30 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-cyan-400" />
                    <span>Multi-Factor Strategy, Adoption &amp; Market Intelligence</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Segmented insights across respondent age cohort, market sector, competitive edge, development growth, adoption status, and identified gaps.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  {report.insightFactors.strategicStatusLabel}
                </span>
              </div>

              {/* Segmentation Badges Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-purple-400 flex items-center gap-1">
                    <Users className="w-3 h-3" /> Age Cohort Lens
                  </div>
                  <div className="font-semibold text-white">{report.insightFactors.ageCohort}</div>
                  <p className="text-[11px] text-slate-400 leading-snug">{report.insightFactors.ageCohortSummary}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-cyan-400 flex items-center gap-1">
                    <Globe2 className="w-3 h-3" /> Market &amp; Sector
                  </div>
                  <div className="font-semibold text-white">{report.insightFactors.marketRegion}</div>
                  <div className="text-[11px] text-slate-400">{report.insightFactors.marketSegment}</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-indigo-400 flex items-center gap-1">
                    <Compass className="w-3 h-3" /> Respondent Viewpoint
                  </div>
                  <div className="font-semibold text-white">{report.insightFactors.respondentView}</div>
                  <div className="text-[11px] text-slate-400">Customer &amp; business expectation anchor</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Adoption Status
                  </div>
                  <div className="font-semibold text-emerald-300">{report.insightFactors.adoptionStatus}</div>
                  <div className="text-[11px] text-slate-400">Expectation Alignment: {report.insightFactors.expectationAlignmentScore}%</div>
                </div>
              </div>

              {/* Competitive Edge, Development Growth & Alignment Bars */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-cyan-300 flex items-center gap-1">
                      <Target className="w-3.5 h-3.5" /> Expectation Alignment
                    </span>
                    <span className="font-mono font-bold text-white">{report.insightFactors.expectationAlignmentScore}/100</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-cyan-400 transition-all"
                      style={{ width: `${report.insightFactors.expectationAlignmentScore}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Measures fit between customer expectations and current product/service delivery.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-300 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" /> Competitive Edge Index
                    </span>
                    <span className="font-mono font-bold text-white">{report.insightFactors.competitiveEdgeScore}/100</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all"
                      style={{ width: `${report.insightFactors.competitiveEdgeScore}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {report.insightFactors.competitiveEdgeSummary}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-300 flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" /> Development Growth Index
                    </span>
                    <span className="font-mono font-bold text-white">{report.insightFactors.developmentGrowthScore}/100</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${report.insightFactors.developmentGrowthScore}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {report.insightFactors.developmentGrowthSummary}
                  </p>
                </div>
              </div>

              {/* Actionable Review Gaps */}
              <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/25 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Reviewed Status, Adoption Blockers &amp; Priority Gaps</span>
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs text-amber-100/90">
                  {report.insightFactors.identifiedGaps.map((gap, gIdx) => (
                    <li key={gIdx} className="flex items-start gap-2 bg-slate-950/60 px-2.5 py-1.5 rounded-lg border border-slate-800">
                      <span className="text-amber-400 font-bold">•</span>
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* ACCOUNTABLE HUMAN-IN-THE-LOOP (HITL) DECISION & ATTESTATION PANEL */}
          {isAdminMode && (
            <div className="p-5 rounded-2xl bg-slate-900/85 border border-indigo-500/35 space-y-4 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <div className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                    <BadgeCheck className="w-4 h-4 text-emerald-400" />
                    <span>Accountable Human Judgment &amp; Decision Sign-Off</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Requires accountable executive/professional role, corroboration attestations, and written rationale (supports manual score &amp; verdict override).
                  </p>
                </div>
                {report.adminVerification?.verified && report.adminVerification.verifiedAt && (
                  <span className="text-[11px] text-emerald-300 font-mono bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-500/30">
                    {report.adminVerification.decisionOutcome?.replace(/_/g, " ") || "SIGNED OFF"} •{" "}
                    {new Date(report.adminVerification.verifiedAt).toLocaleString()}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 block">
                    Decision-Maker Name *
                  </label>
                  <input
                    type="text"
                    value={verifierName}
                    onChange={(e) => setVerifierName(e.target.value)}
                    placeholder="e.g., Sarah Tan"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 block">
                    Professional Role / Authority *
                  </label>
                  <input
                    type="text"
                    value={reviewerRole}
                    onChange={(e) => setReviewerRole(e.target.value)}
                    placeholder="e.g., Hiring Panel Chair / CCO / Legal Counsel"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 block">
                    Independent Judgment Outcome
                  </label>
                  <select
                    value={decisionOutcome}
                    onChange={(e) => setDecisionOutcome(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  >
                    <option value="CONFIRMED_AFTER_REVIEW">Confirm AI Findings After Independent Review</option>
                    <option value="MODIFIED_OVERRIDE">Override AI Score &amp; Verdict (Human Prevails)</option>
                    <option value="HOLD_PENDING_CORROBORATION">Hold Pending Reference / Document Corroboration</option>
                    <option value="REJECTED_BY_HUMAN">Reject / Decline After Human Review</option>
                  </select>
                </div>
              </div>

              {decisionOutcome === "MODIFIED_OVERRIDE" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/35">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-indigo-300 block">
                      Human Override Score (0–100)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={humanOverrideScore}
                      onChange={(e) => setHumanOverrideScore(e.target.value)}
                      placeholder={String(report.overall_score)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-indigo-300 block">
                      Human Override Verdict Label
                    </label>
                    <input
                      type="text"
                      value={humanOverrideVerdict}
                      onChange={(e) => setHumanOverrideVerdict(e.target.value)}
                      placeholder="e.g., QUALIFIED_AFTER_PANEL_CHECK or CONDITIONAL"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400 block">
                  Written Judgment Rationale &amp; Verification Notes *
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Record specific evidence verified, reference checks completed, or why you confirmed/overrode AI findings..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
                <label className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start gap-2 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={attestTranscript}
                    onChange={(e) => setAttestTranscript(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>Reviewed verbatim transcript &amp; ASR notes</span>
                </label>
                <label className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start gap-2 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={attestClaims}
                    onChange={(e) => setAttestClaims(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>Assessed unverified ROI/metric claims separately</span>
                </label>
                <label className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start gap-2 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={attestCompliance}
                    onChange={(e) => setAttestCompliance(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>Confirmed fair-use &amp; jurisdiction compliance</span>
                </label>
              </div>

              {verificationError && (
                <div className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/40 rounded-lg px-3 py-2">
                  {verificationError}
                </div>
              )}
              {verificationSuccess && (
                <div className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-500/40 rounded-lg px-3 py-2">
                  {verificationSuccess}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => handleToggleVerification(decisionOutcome !== "HOLD_PENDING_CORROBORATION" && decisionOutcome !== "REJECTED_BY_HUMAN")}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{verifying ? "Recording Decision..." : "Record Accountable Decision & Audit Log"}</span>
                </button>
                {report.adminVerification?.verified && (
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={() => handleToggleVerification(false)}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                  >
                    Place Back on Hold
                  </button>
                )}
              </div>

              {report.adminVerification?.auditTrail && report.adminVerification.auditTrail.length > 0 && (
                <div className="pt-3 border-t border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Decision Accountability Audit Trail ({report.adminVerification.auditTrail.length})
                  </div>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {report.adminVerification.auditTrail.map((entry, aIdx) => (
                      <div key={aIdx} className="text-[11px] bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-200">
                          <strong className="text-indigo-300">{entry.action.replace(/_/g, " ")}</strong> by{" "}
                          <strong>{entry.actorName}</strong> ({entry.actorRole})
                          {entry.scoreOverride !== undefined ? ` • Override Score: ${entry.scoreOverride}/100` : ""}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {new Date(entry.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!isAdminMode && report.adminVerification?.verified && report.adminVerification.adminNotes && (
            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 text-xs text-emerald-200">
              <strong>Administrator Note ({report.adminVerification.verifiedBy}):</strong>{" "}
              {report.adminVerification.adminNotes}
            </div>
          )}

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Executive Synthesis
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
              {coerceDisplayText(report.executive_summary)}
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

        {/* SECTION: QUESTION SCORECARD TABLE */}
        {report.questionScorecards && report.questionScorecards.length > 0 && (
          <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4 border border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" /> Rubric Question Scorecards & Grading Points
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Detailed evaluation of candidate/customer answers, comments, and voice recordings against configured criteria.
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

                  {sc.candidateAnswer && (
                    <div className="text-xs text-slate-200 bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
                      <strong className="text-cyan-400">Participant Answer:</strong> {sc.candidateAnswer}
                    </div>
                  )}

                  {sc.candidateComments && (
                    <div className="text-xs text-indigo-200 bg-indigo-950/20 p-2.5 rounded-lg border border-indigo-900/40">
                      <strong className="text-indigo-400">Additional Comments:</strong> {sc.candidateComments}
                    </div>
                  )}

                  <div className="text-xs text-slate-300 bg-slate-900/70 p-2.5 rounded-lg border border-slate-800 space-y-2">
                    <div>
                      <strong className="text-amber-400">Rubric Feedback:</strong> {sc.scoringExplanation || sc.rubricEvaluation}
                    </div>
                    {sc.audioDataUrl && (
                      <div className="pt-1 flex items-center gap-2">
                        <span className="text-[11px] text-cyan-400 font-semibold">Voice Recording:</span>
                        <audio controls src={sc.audioDataUrl} className="h-7 max-w-xs" />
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
              Rubric Signals &amp; Participant Claims ({report.positive_indicators?.length || 0})
            </h2>
            <div className="space-y-3">
              {(report.positive_indicators || []).map((item, idx) => {
                const evText = coerceDisplayText(item.evidence);
                const numericClaims = detectUncorroboratedNumericClaims(evText);
                return (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-900/80 rounded-xl border border-emerald-900/40 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-emerald-300">
                      <span>{coerceDisplayText(item.title)}</span>
                      <div className="flex items-center gap-1.5">
                        {numericClaims.length > 0 && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                            Self-Reported • Verify ({numericClaims[0]})
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-emerald-400/80">
                          [{coerceDisplayText(item.category)}]
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed italic">
                      "{evText}"
                    </p>
                  </div>
                );
              })}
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
                    <span>{coerceDisplayText(item.title)}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      {coerceDisplayText(item.severity)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {coerceDisplayText(item.detail)}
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
                    {coerceDisplayText(cat.category)}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-indigo-300">
                      {cat.score}/100
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {coerceDisplayText(cat.risk_or_confidence_label)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {coerceDisplayText(cat.digested_narrative)}
                </p>

                {coerceStringList(cat.key_entities_and_metrics).length > 0 && (
                  <div className="pt-2 border-t border-slate-850">
                    <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">
                      Key Metrics & Entities
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {coerceStringList(cat.key_entities_and_metrics).map((ent, i) => (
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-indigo-400" /> Strategic
                Recommendations, Timelines &amp; Dimension Targets
              </h2>
              <p className="text-xs text-slate-400">
                Actionable paths with execution timelines, owners, expected KPIs, and current-to-target dimension shifts.
              </p>
            </div>
          </div>

          {/* Recommendation Matrix Overview Table (Timelines + Dimension Values) */}
          {(report.strategic_options || []).some((o) => o.timeline || o.dimension_impacts?.length) && (
            <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/70">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 bg-slate-900/80">
                    <th className="py-2.5 px-3">Recommendation</th>
                    <th className="py-2.5 px-3">Timeline &amp; Priority</th>
                    <th className="py-2.5 px-3">Dimension Values (Current → Target)</th>
                    <th className="py-2.5 px-3">Owner &amp; Expected KPI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {(report.strategic_options || []).map((opt, idx) => (
                    <tr key={idx} className="align-top hover:bg-slate-900/40">
                      <td className="py-3 px-3 font-semibold text-white max-w-[220px]">
                        <div className="text-[10px] font-mono text-indigo-400 uppercase mb-0.5">
                          Option {idx + 1} • {opt.fit_tag}
                        </div>
                        {opt.option_label}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="inline-block px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold text-[11px]">
                          {opt.timeline || "Phased"}
                        </div>
                        {opt.priority && (
                          <div className="text-[10px] text-amber-300 mt-1 font-mono">{opt.priority}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 space-y-1.5 min-w-[220px]">
                        {(opt.dimension_impacts || []).map((dim, dIdx) => (
                          <div key={dIdx} className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="font-semibold text-slate-300">{dim.dimension}:</span>
                            <span className="text-slate-400">{dim.currentValue}</span>
                            <span className="text-cyan-400">→</span>
                            <span className="font-semibold text-emerald-300">{dim.targetValue}</span>
                            {dim.segmentFocus && (
                              <span className="text-[10px] text-slate-500">({dim.segmentFocus})</span>
                            )}
                          </div>
                        ))}
                      </td>
                      <td className="py-3 px-3 max-w-[240px]">
                        <div className="text-[11px] font-semibold text-indigo-300">{opt.owner || "Strategy Team"}</div>
                        <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                          {opt.expected_outcome_kpi || opt.rationale}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Options Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(report.strategic_options || []).map((opt, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      Option {idx + 1}
                    </span>
                    {opt.timeline && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                        {opt.timeline}
                      </span>
                    )}
                    <span className="text-[10px] font-bold text-slate-400">
                      {opt.fit_tag}
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-white leading-snug">
                    {opt.option_label}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {opt.rationale}
                  </p>

                  {opt.dimension_impacts && opt.dimension_impacts.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-cyan-400">
                        Target Dimension Values
                      </div>
                      {opt.dimension_impacts.map((d, di) => (
                        <div key={di} className="text-[11px] text-slate-300 flex items-center justify-between gap-2">
                          <span className="truncate">{d.dimension}</span>
                          <span className="font-mono text-emerald-300 shrink-0">
                            {d.currentValue} → {d.targetValue}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {opt.expected_outcome_kpi && (
                    <div className="text-[11px] text-emerald-300/90 bg-emerald-950/20 border border-emerald-500/20 px-2.5 py-1.5 rounded-lg">
                      <strong>KPI:</strong> {opt.expected_outcome_kpi}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-850 space-y-2">
                  {(opt.owner || opt.trade_offs) && (
                    <div className="text-[10px] text-slate-400 space-y-0.5">
                      {opt.owner && <div><strong>Owner:</strong> {opt.owner}</div>}
                      {opt.trade_offs && <div><strong>Trade-off:</strong> {opt.trade_offs}</div>}
                    </div>
                  )}
                  {opt.recommended_actions?.length > 0 && (
                    <div className="space-y-1">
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
              </div>
            ))}
          </div>

          {/* Progressive Roadmap */}
          {report.progressive_roadmap?.length > 0 && (
            <div className="pt-6 border-t border-slate-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Progressive Implementation Timeline Roadmap
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {report.progressive_roadmap.map((phase, idx) => {
                  const dims = phase.focus_dimensions || phase.focusDimensions || [];
                  const kpi = phase.target_kpi || phase.targetKpi;
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                          <span className="font-bold text-indigo-300">
                            {phase.phase}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                            {phase.timeframe}
                          </span>
                        </div>
                        {dims.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {dims.map((dim, dIdx) => (
                              <span
                                key={dIdx}
                                className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800"
                              >
                                {dim}
                              </span>
                            ))}
                          </div>
                        )}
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
                      {(phase.owner || kpi) && (
                        <div className="pt-2 border-t border-slate-800/80 text-[10px] space-y-0.5">
                          {phase.owner && <div className="text-slate-400"><strong>Owner:</strong> {phase.owner}</div>}
                          {kpi && <div className="text-emerald-300"><strong>KPI:</strong> {kpi}</div>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* SECTION 5: Annotated Transcript */}
        <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4 border border-slate-800">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <MessageSquareText className="w-4 h-4 text-indigo-400" /> SECTION 5:
              Annotated Full Verbatim Transcript
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Every turn preserves verbatim raw response, participant comments, domain normalization, and structured digestion.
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

                    {turn.candidateComments && (
                      <div className="text-xs text-indigo-200">
                        <strong className="text-cyan-400">Comments:</strong>{" "}
                        {turn.candidateComments}
                      </div>
                    )}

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

function ReportPageWrapper() {
  const params = useParams();
  const searchParams = useSearchParams();
  const sessionId = params?.sessionId as string;
  const shareToken = searchParams?.get("shareToken");

  return (
    <AdminAuthGate allowShareToken={shareToken} sessionId={sessionId}>
      <ScreeningReportContent />
    </AdminAuthGate>
  );
}

export default function ScreeningReportPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto py-20 text-center text-slate-400">
          Loading analytical screening report...
        </div>
      }
    >
      <ReportPageWrapper />
    </Suspense>
  );
}
