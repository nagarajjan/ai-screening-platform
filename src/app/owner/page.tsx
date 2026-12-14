"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Link2,
  Copy,
  Check,
  Plus,
  Trash2,
  ExternalLink,
  ShieldAlert,
  Layers,
  Users,
  Loader2,
  FileText,
  ShieldCheck,
  CheckCircle2,
  UploadCloud,
  Download,
  Briefcase,
  HelpCircle,
  Award,
  Settings,
  UserCheck,
  Cpu,
  Lock,
  Crown
} from "lucide-react";
import Link from "next/link";
import { UseCaseType, ParticipantRosterItem, DescriptionContext, ParticipantPiiConfig } from "@/types";
import { SUPPORTED_MODELS } from "@/types/models";
import { SCREENING_TEMPLATES, ScreeningTemplateDefinition } from "@/lib/templates-catalog";
import AdminModelSettingsModal from "@/components/AdminModelSettingsModal";
import AdminAuthGate, { useAuthUser } from "@/components/AdminAuthGate";
import ShareScreeningWorkflow from "@/components/ShareScreeningModal";
import UserManagementModal from "@/components/UserManagementModal";

const USE_CASE_PRESETS = [
  {
    type: "CANDIDATE_INTERVIEW" as UseCaseType,
    label: "Candidate Interview with Job Description",
    domain: "Executive & Leadership Talent Screening",
    audience: "Enterprise AI Adoption Leader Candidates",
    objective: "Interview and screen senior leadership candidates against the uploaded job description, scoring strategic alignment, production delivery, and governance.",
    categories: "Enterprise Vision & Alignment, Pilot-to-Production Execution, Governance & Risk Balance, Leadership & Stakeholder Influence",
    defaultDoc: "Role: Senior Director / VP of Enterprise AI Adoption\nResponsibilities:\n- Drive cross-enterprise AI vision and alignment with C-suite and BUs.\n- Lead production deployment of LLM and diagnostic workflows with measurable ROI.\n- Institute responsible AI governance and safety guardrails.\nRequirements: 8+ years transformation experience, production ML/AI rollouts."
  },
  {
    type: "DESIGN_THINKING_SURVEY" as UseCaseType,
    label: "Design Thinking & Product Development Survey",
    domain: "Product Development / Design Thinking Survey",
    audience: "Product Managers & Engineering Stakeholders",
    objective: "Uncover user pain points, synthesize core problem definition, evaluate ideation breadth, and validate prototyping/testing frameworks.",
    categories: "Empathize & User Pain Signals, Problem Definition & Framing, Ideation Breadth & Divergence, Prototype Fidelity & Testing Rigor",
    defaultDoc: "Product Context: Collaborative AI Diagnostic & Analytics Suite for B2B Operations\nFocus Area: Next-generation self-serve telemetry, guided conversational intake, and executive summary automation."
  },
  {
    type: "PRODUCT_CUSTOMER_SURVEY" as UseCaseType,
    label: "Customer Discovery & Product Feedback (NPS/CSAT)",
    domain: "Customer Discovery & Product Feedback",
    audience: "Enterprise Tier-1 Customers & Account Admins",
    objective: "Gauge customer satisfaction, measure feature adoption and ROI perception, identify workflow friction points, and capture roadmap requests.",
    categories: "Product Satisfaction & Value Perception, Feature Adoption & Daily Utility, Usability Friction & Support Needs, Roadmap Expansion & Renewal Intent",
    defaultDoc: "Customer Success Objective: Quarterly enterprise check-in for key SaaS accounts with 500+ daily seats across healthcare and financial services."
  },
  {
    type: "CUSTOM" as UseCaseType,
    label: "Custom Domain & Diagnostic Screener",
    domain: "Healthcare / ADR Screening",
    audience: "Post-Treatment Clinical Patients",
    objective: "Screen and triage clinical subjects for adverse drug reactions (ADR), severity classification, and concomitant medications.",
    categories: "Adverse Reaction Profile & Severity, Temporal Onset & Duration, Concomitant Medications, Daily Activity Impact & Functional Impairment",
    defaultDoc: ""
  }
];

function OwnerStudioContent() {
  const authUser = useAuthUser();
  const [selectedUseCase, setSelectedUseCase] = useState<UseCaseType>("CANDIDATE_INTERVIEW");
  const [domainCategory, setDomainCategory] = useState(USE_CASE_PRESETS[0].domain);
  const [customDomain, setCustomDomain] = useState("");
  const [audienceType, setAudienceType] = useState(USE_CASE_PRESETS[0].audience);
  const [audienceBackground, setAudienceBackground] = useState(
    "Senior leaders (8+ years) who have led cross-functional AI rollouts across Engineering, Legal/InfoSec, Operations, and Business Units."
  );
  const [objective, setObjective] = useState(USE_CASE_PRESETS[0].objective);
  const [insightCategoriesText, setInsightCategoriesText] = useState(USE_CASE_PRESETS[0].categories);

  // Document context (JD, Product Spec, Survey Brief)
  const [docText, setDocText] = useState(USE_CASE_PRESETS[0].defaultDoc);
  const [docFileName, setDocFileName] = useState<string>("");

  // Participant Roster
  const [roster, setRoster] = useState<ParticipantRosterItem[]>([]);
  const [rosterStatusMsg, setRosterStatusMsg] = useState<string>("");

  const [isGenerating, setIsGenerating] = useState(false);
  const [blueprint, setBlueprint] = useState<any | null>(null);
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);
  const [portableQuery, setPortableQuery] = useState<string>("");
  const [persistedToCloud, setPersistedToCloud] = useState<boolean>(true);
  const [copied, setCopied] = useState(false);
  const [isModelModalOpen, setIsModelModalOpen] = useState(false);
  const [isUsersModalOpen, setIsUsersModalOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");

  // Per-Screening AI Model Binding (Tie Ollama or Paid Cloud Model to this specific screening)
  const [assignedModelId, setAssignedModelId] = useState<string>("");
  const [ollamaModelTag, setOllamaModelTag] = useState<string>("llama3");
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState<string>("http://localhost:11434");

  // Participant PII Intake & Anonymization Config (Privacy-by-design: no age/race/gender in hiring by default)
  const [piiConfig, setPiiConfig] = useState<ParticipantPiiConfig>({
    collectEmail: true,
    collectAge: false,
    collectCountry: true,
    collectPhone: false,
    collectRace: false,
    collectGender: false,
    hidePiiFromAiAndReports: true,
  });

  const effectiveDomain =
    domainCategory === "Custom Domain Category" && customDomain.trim()
      ? customDomain.trim()
      : domainCategory;

  // Instant 1-Click Full Screening Template Loader
  const handleLoadFullTemplate = (tpl: ScreeningTemplateDefinition) => {
    setSelectedTemplateId(tpl.id);
    setSelectedUseCase(tpl.useCaseType);
    setDomainCategory(tpl.domainCategory);
    setAudienceType(tpl.audienceType);
    setAudienceBackground(tpl.audienceBackground);
    setObjective(tpl.objective);
    setInsightCategoriesText(tpl.insightCategories.join(", "));
    setDocText(tpl.defaultDoc);
    setPiiConfig(tpl.piiConfig);
    setAssignedModelId(tpl.recommendedModelId);

    const asr_normalization_map: Record<string, string> = {};
    for (const pair of tpl.blueprint.asr_normalization_pairs || []) {
      asr_normalization_map[pair.spoken_term] = pair.canonical_term;
    }

    setBlueprint({
      domain_category: tpl.domainCategory,
      audience_type: tpl.audienceType,
      audience_background: tpl.audienceBackground,
      objective: tpl.objective,
      ...tpl.blueprint,
      asr_normalization_map,
    });
    setPublishedSlug(null);
  };

  // Handle Use Case Change
  const handleUseCaseChange = (type: UseCaseType) => {
    setSelectedUseCase(type);
    const preset = USE_CASE_PRESETS.find(p => p.type === type);
    if (preset) {
      setDomainCategory(preset.domain);
      setAudienceType(preset.audience);
      setObjective(preset.objective);
      setInsightCategoriesText(preset.categories);
      setDocText(preset.defaultDoc);
    }
    // Enforce data-minimization defaults by use case (never collect age/race/gender in hiring by default)
    if (type === "CANDIDATE_INTERVIEW" || type === "COMPLIANCE_DIAGNOSTIC") {
      setPiiConfig((prev) => ({
        ...prev,
        collectAge: false,
        collectRace: false,
        collectGender: false,
      }));
    }
  };

  // Handle Document Upload (JSON or Text file)
  const handleDocFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      try {
        const parsed = JSON.parse(content);
        if (parsed.text) {
          setDocText(parsed.text);
        } else if (parsed.job_description || parsed.product_spec) {
          setDocText(parsed.job_description || parsed.product_spec);
        } else {
          setDocText(content);
        }
      } catch {
        // Plain text file (e.g. .txt, .md)
        setDocText(content);
      }
    };
    reader.readAsText(file);
  };

  // Handle Participant Roster CSV Upload
  const handleRosterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const csv = event.target?.result as string;
      const lines = csv.split(/\r?\n/).filter(line => line.trim().length > 0);
      if (lines.length <= 1) {
        setRosterStatusMsg("CSV appears empty or has only headers.");
        return;
      }
      const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
      const nameIdx = headers.findIndex(h => h.includes("name"));
      const emailIdx = headers.findIndex(h => h.includes("email"));
      const roleIdx = headers.findIndex(h => h.includes("role") || h.includes("company"));

      const newRoster: ParticipantRosterItem[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map(c => c.trim().replace(/^"|"$/g, ""));
        const name = nameIdx !== -1 && cols[nameIdx] ? cols[nameIdx] : `Participant ${i}`;
        const email = emailIdx !== -1 && cols[emailIdx] ? cols[emailIdx] : `participant${i}@example.com`;
        const role = roleIdx !== -1 && cols[roleIdx] ? cols[roleIdx] : "Attendee / Respondent";

        newRoster.push({
          id: `rost_${Date.now()}_${i}`,
          name,
          email,
          roleOrCompany: role,
          status: "INVITED"
        });
      }

      setRoster(newRoster);
      setRosterStatusMsg(`Successfully loaded ${newRoster.length} participants from CSV!`);
    };
    reader.readAsText(file);
  };

  const handleAutoArchitect = async () => {
    setIsGenerating(true);
    setPublishedSlug(null);
    try {
      const hintCategories = insightCategoriesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/owner/generate-blueprint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domainCategory: effectiveDomain,
          audienceType,
          audienceBackground,
          objective,
          insightCategoriesHint: hintCategories,
          useCaseType: selectedUseCase,
          descriptionContext: docText.trim() ? {
            type: selectedUseCase === "CANDIDATE_INTERVIEW" ? "job_description" : "product_spec",
            text: docText
          } : undefined
        }),
      });

      const data = await res.json();
      if (res.ok) {
        // Ensure every question has mandatory/optional and points config initialized
        if (data.insight_criteria) {
          data.insight_criteria = data.insight_criteria.map((q: any, idx: number) => ({
            ...q,
            isMandatory: q.isMandatory !== undefined ? q.isMandatory : true,
            maxPoints: q.maxPoints !== undefined ? q.maxPoints : 25,
            scoringRubric: q.scoringRubric || {
              fullCreditCriteria: "Thorough response with concrete examples, metrics, and complete ownership.",
              partialCreditCriteria: "General response with standard details but limited depth.",
              zeroCreditCriteria: "Superficial, non-responsive, or contradictory answer."
            }
          }));
        }
        setBlueprint(data);
      } else {
        alert(data.error || "Failed to generate blueprint.");
      }
    } catch (err) {
      console.error(err);
      alert("Error connecting to AI Auto-Architect.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePublishLink = async () => {
    if (!blueprint) return;

    const slug = `${audienceType
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}-${Date.now().toString().slice(-4)}`;

    const totalMaxPoints = (blueprint.insight_criteria || []).reduce(
      (sum: number, q: any) => sum + (q.maxPoints || 25),
      0
    );

    const finalCampaign = {
      campaign_id: `camp_${Date.now()}`,
      slug,
      use_case_type: selectedUseCase,
      total_max_points: totalMaxPoints,
      description_context: docText.trim() ? {
        type: selectedUseCase === "CANDIDATE_INTERVIEW" ? "job_description" : "product_spec",
        text: docText,
        fileName: docFileName
      } : undefined,
      participant_roster: roster,
      pii_config: piiConfig,
      assigned_model_id: assignedModelId || undefined,
      ollama_model_tag: assignedModelId.startsWith("ollama-") ? ollamaModelTag : undefined,
      ollama_base_url: assignedModelId.startsWith("ollama-") ? ollamaBaseUrl : undefined,
      ...blueprint,
    };

    if (typeof window !== "undefined") {
      localStorage.setItem(`campaign_${slug}`, JSON.stringify(finalCampaign));
      try {
        const existingLocalCampaigns = JSON.parse(localStorage.getItem("ai_screening_local_campaigns") || "[]");
        const localSummary = {
          id: finalCampaign.campaign_id,
          slug,
          title: blueprint.title,
          domainCategory: effectiveDomain,
          screeningObjective: objective,
          targetAudienceType: audienceType,
          ownerUserId: authUser?.id,
          ownerName: authUser?.name,
          ownerTeam: authUser?.teamName,
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem(
          "ai_screening_local_campaigns",
          JSON.stringify([localSummary, ...existingLocalCampaigns.filter((c: any) => c.slug !== slug)])
        );
      } catch (_) {}
    }

    // Persist to backend API
    let cloudSaved = false;
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: blueprint.title,
          slug,
          domainCategory: effectiveDomain,
          useCaseType: selectedUseCase,
          screeningObjective: objective,
          agentPersona: blueprint.agent_persona,
          targetAudienceType: audienceType,
          totalMaxPoints,
          descriptionContext: docText.trim() ? {
            type: selectedUseCase === "CANDIDATE_INTERVIEW" ? "job_description" : "product_spec",
            text: docText,
            fileName: docFileName
          } : undefined,
          participantRoster: roster,
          audienceBackgroundDetails: {
            inclusionRules: [],
            exclusionRules: [],
            demographics: audienceBackground,
            eligibilityConstraints: ''
          },
          gatekeeperQuestions: (blueprint.stage_1_gatekeeper || []).map((gk: any) => ({
            id: gk.id,
            question: gk.label,
            type: gk.type === 'select' ? 'dropdown' : gk.type,
            options: gk.options,
            placeholder: gk.placeholder,
            required: gk.required !== undefined ? gk.required : true,
            hardStop: gk.hard_stop ? {
              operator: gk.hard_stop_operator || (gk.type === 'boolean' ? 'equals' : 'not_equals'),
              value: gk.hard_stop_value !== undefined ? gk.hard_stop_value : (gk.type === 'boolean' ? false : (gk.options?.[0] || '')),
              disqualificationReason: gk.disqualify_reason || 'Criteria not met.'
            } : undefined
          })),
          insightCategories: Array.from(new Set((blueprint.insight_criteria || []).map((q: any) => q.insight_category))),
          questions: (blueprint.insight_criteria || []).map((q: any) => ({
            id: q.id,
            category: q.insight_category,
            questionText: q.question,
            validationRule: q.validation_rule,
            isMandatory: q.isMandatory !== undefined ? q.isMandatory : true,
            maxPoints: q.maxPoints || 25,
            scoringRubric: q.scoringRubric,
            positiveSignals: q.positive_signals || [],
            negativeSignals: q.negative_signals || [],
            followUpHint: 'Could you elaborate with specific outcomes?'
          })),
          asrNormalizationMap: blueprint.asr_normalization_map || {},
          piiConfig,
          assignedModelId: assignedModelId || '',
          ollamaModelTag: assignedModelId.startsWith("ollama-") ? ollamaModelTag : '',
          ollamaBaseUrl: assignedModelId.startsWith("ollama-") ? ollamaBaseUrl : '',
        })
      });
      const resData = await res.json();
      cloudSaved = Boolean(resData?.storage?.persistedToCloud);
    } catch (e) {
      console.warn("Could not save to db backend, localStorage active:", e);
    }

    setPersistedToCloud(cloudSaved);
    if (!cloudSaved) {
      const { encodePortableCampaign } = await import('@/lib/portable-campaign');
      const encoded = encodePortableCampaign(finalCampaign as any);
      setPortableQuery(encoded ? `?cfg=${encoded}` : "");
    } else {
      setPortableQuery("");
    }
    setPublishedSlug(slug);
  };

  const baseShareableUrl =
    typeof window !== "undefined" && publishedSlug
      ? `${window.location.origin}/screen/${publishedSlug}`
      : "";
  const shareableUrl = baseShareableUrl ? `${baseShareableUrl}${portableQuery}` : "";
  const appendQueryParam = (url: string, key: string, val: string) =>
    url.includes("?") ? `${url}&${key}=${encodeURIComponent(val)}` : `${url}?${key}=${encodeURIComponent(val)}`;

  const handleCopyLink = () => {
    if (!shareableUrl) return;
    navigator.clipboard.writeText(shareableUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen py-10 px-4">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
              Owner Configuration Studio
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
              Design AI Screening & Diagnostic Platform
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Select a use-case template, upload Job Descriptions / Product Specs, configure rubrics & grading points, and generate shareable links for participants.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {authUser?.isSuperAdmin && (
              <button
                type="button"
                onClick={() => setIsUsersModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-950/45 hover:bg-amber-900/55 text-amber-300 border border-amber-500/40 text-xs font-semibold transition-all shadow-sm"
                title="Create and manage Normal Users and Super Users"
              >
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>Manage Users</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsModelModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-950/50 hover:bg-purple-900/60 text-purple-300 border border-purple-500/40 text-xs font-semibold transition-all shadow-sm"
              title="Configure AI Models and Personal/Platform Access Tokens"
            >
              <Settings className="w-3.5 h-3.5 text-purple-400" />
              <span>{authUser?.isSuperAdmin ? "AI Models & API Keys" : "My AI Models & Tokens"}</span>
            </button>
            <Link
              href="/owner/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-2 glass-card hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/80 transition-colors"
            >
              <span>Management Dashboard</span>
            </Link>
            <Link
              href="/report/sample-leader-001"
              className="inline-flex items-center gap-1.5 px-3 py-2 glass-card hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700/80 transition-colors"
            >
              <FileText className="w-4 h-4 text-indigo-400" /> Sample Report
            </Link>
            <Link
              href="/screen/product-design-thinking-survey"
              className="inline-flex items-center gap-1.5 px-3 py-2 glass-card hover:bg-slate-800 text-amber-300 text-xs font-semibold rounded-xl border border-amber-500/30 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" /> Design Thinking Demo
            </Link>
            <Link
              href="/screen/ai-adoption-leader-2026"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
            >
              Candidate Interview <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* READY-TO-PUBLISH SCREENING TEMPLATES (1-Click Full Load) */}
        <div className="glass-panel rounded-2xl p-5 border border-indigo-500/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="text-xs font-bold text-indigo-300 uppercase tracking-wider block">
                Ready-to-Use Screening Templates (1-Click Full Blueprint Loader)
              </label>
              <p className="text-[11px] text-slate-400">
                Select any pre-configured domain template to immediately populate Gatekeepers, PII rules, Questions, Rubrics, and recommended AI Model.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {SCREENING_TEMPLATES.map((tpl) => {
              const isSelected = selectedTemplateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleLoadFullTemplate(tpl)}
                  className={`p-3.5 rounded-xl text-left border transition-all flex flex-col justify-between gap-2 ${
                    isSelected
                      ? "bg-indigo-950/70 border-indigo-400 ring-1 ring-indigo-400 shadow-md"
                      : "bg-slate-900/70 border-slate-800 hover:border-indigo-500/50 text-slate-300"
                  }`}
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 inline-block">
                      {tpl.badge}
                    </span>
                    <div className="text-xs font-bold text-white leading-snug">{tpl.label}</div>
                    <p className="text-[11px] text-slate-400 line-clamp-2">{tpl.objective}</p>
                  </div>
                  <div className="text-[10px] font-semibold text-emerald-400 flex items-center justify-between pt-1 border-t border-slate-800/80">
                    <span>{tpl.blueprint.insight_criteria.length} Questions</span>
                    <span>{tpl.recommendedModelId.startsWith("ollama") ? "Local Ollama" : "Cloud AI"}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* USE-CASE SELECTOR TABS */}
        <div className="glass-panel rounded-2xl p-4 border border-slate-800">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-3">
            Select Screening & Survey Use-Case Template
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {USE_CASE_PRESETS.map((preset) => {
              const active = selectedUseCase === preset.type;
              return (
                <button
                  key={preset.type}
                  type="button"
                  onClick={() => handleUseCaseChange(preset.type)}
                  className={`p-3.5 rounded-xl text-left border transition-all ${
                    active
                      ? "bg-indigo-950/60 border-indigo-500/80 ring-1 ring-indigo-500 shadow-md"
                      : "bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white">{preset.label}</span>
                    {active && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">
                    {preset.objective}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 1 & 2: Domain Category, Audience & Context */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 border border-slate-800">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Domain Category */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-400" /> 1. Domain Category
              </label>
              <input
                type="text"
                className="w-full p-2.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                value={domainCategory}
                onChange={(e) => setDomainCategory(e.target.value)}
              />
            </div>

            {/* Target Audience */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-indigo-400" /> 2. Target Audience
              </label>
              <input
                type="text"
                placeholder="Target Audience (e.g. Candidates, Enterprise Customers)..."
                className="w-full p-2.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                value={audienceType}
                onChange={(e) => setAudienceType(e.target.value)}
              />
            </div>
          </div>

          {/* Job Description / Product Context Upload & Paste */}
          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-indigo-400" /> 3. Product / Job / Survey Description Context
              </label>
              <div className="flex items-center gap-2">
                <a
                  href="/templates/description_template.json"
                  download
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300"
                >
                  <Download className="w-3.5 h-3.5" /> Download Description Template (JSON)
                </a>
              </div>
            </div>
            <textarea
              rows={3}
              placeholder="Paste the Job Description, Product Specification, or Survey brief here..."
              className="w-full p-3 bg-slate-900 border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
              value={docText}
              onChange={(e) => setDocText(e.target.value)}
            />
            <div className="flex items-center gap-3">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700 transition-colors">
                <UploadCloud className="w-3.5 h-3.5 text-indigo-400" />
                <span>Upload JD or Product Spec (.txt, .md, .json)</span>
                <input
                  type="file"
                  accept=".txt,.md,.json"
                  className="hidden"
                  onChange={handleDocFileUpload}
                />
              </label>
              {docFileName && (
                <span className="text-xs text-emerald-400 font-mono">
                  Loaded: {docFileName}
                </span>
              )}
            </div>
          </div>

          {/* Audience Background & Objective */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                4. Audience Background & Eligibility Profile
              </label>
              <textarea
                rows={2}
                placeholder="Prerequisites, background profile, or constraints..."
                className="w-full p-3 bg-slate-900 border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                value={audienceBackground}
                onChange={(e) => setAudienceBackground(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                5. Screening Objective
              </label>
              <textarea
                rows={2}
                placeholder="What is the goal of this screening and final report?"
                className="w-full p-3 bg-slate-900 border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
              />
            </div>
          </div>

          {/* Domain Category Insight Criteria */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              6. Insight Categories / Evaluation Pillars (Comma-Separated)
            </label>
            <input
              type="text"
              placeholder="e.g., Empathize, Define, Ideate, Prototype & Test"
              className="w-full p-2.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
              value={insightCategoriesText}
              onChange={(e) => setInsightCategoriesText(e.target.value)}
            />
          </div>

          {/* Participant / Candidate Roster Upload */}
          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-indigo-400" /> 7. Candidate / Customer Roster Upload (Optional)
              </label>
              <a
                href="/templates/participants_template.csv"
                download
                className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300"
              >
                <Download className="w-3.5 h-3.5" /> Download Roster Template (.csv)
              </a>
            </div>
            <div className="flex items-center gap-3">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700 transition-colors">
                <UploadCloud className="w-3.5 h-3.5 text-indigo-400" />
                <span>Upload Candidate/Customer CSV</span>
                <input
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleRosterUpload}
                />
              </label>
              {rosterStatusMsg && (
                <span className="text-xs text-emerald-400">
                  {rosterStatusMsg}
                </span>
              )}
            </div>

            {roster.length > 0 && (
              <div className="mt-3 p-3 bg-slate-950/80 rounded-xl border border-slate-800 max-h-40 overflow-y-auto">
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Loaded Participants ({roster.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {roster.map((p) => (
                    <div key={p.id} className="p-2 bg-slate-900 rounded-lg border border-slate-800/80 text-xs">
                      <div className="font-semibold text-white truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{p.email}</div>
                      <div className="text-[10px] text-indigo-400 truncate">{p.roleOrCompany}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Step 8: Tie Specific AI Engine (Local Ollama or Paid Cloud Model) to This Screening */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/80 border border-purple-500/30 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-purple-400" /> 8. Tie AI Model to This Screening (Local Ollama or Paid Model)
              </label>
              <button
                type="button"
                onClick={() => setIsModelModalOpen(true)}
                className="text-[11px] text-purple-300 hover:text-white underline"
              >
                Manage API Keys & Test Connection
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-300 block">
                  Bound AI Engine for This Screening Link
                </label>
                <select
                  value={assignedModelId}
                  onChange={(e) => setAssignedModelId(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="">Use Global Platform Default (Configured in AI Settings)</option>
                  <optgroup label="Local & Private Ollama Models (Zero Cloud PII Exposure)">
                    {SUPPORTED_MODELS.filter((m) => m.provider === "ollama").map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.contextWindow})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Paid / Cloud Models (OpenAI, Anthropic, Gemini, Groq, FreeModel)">
                    {SUPPORTED_MODELS.filter((m) => m.provider !== "ollama").map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.contextWindow})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="text-[11px] text-slate-400 bg-slate-900/70 border border-slate-800 rounded-xl p-3 flex items-center">
                {assignedModelId.startsWith("ollama-") ? (
                  <span>
                    <strong className="text-emerald-300">Private Ollama Binding Active:</strong> Evaluation turns & reports stay on your Ollama instance and will never silently leak to external cloud APIs.
                  </span>
                ) : assignedModelId ? (
                  <span>
                    <strong className="text-purple-300">Bound Model ({assignedModelId}):</strong> This screening will route AI evaluation and diagnostic synthesis specifically through this model.
                  </span>
                ) : (
                  <span>
                    Uses whichever active model and key you configured under <strong>AI Models & API Keys</strong>.
                  </span>
                )}
              </div>
            </div>

            {assignedModelId.startsWith("ollama-") && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 block">
                    Ollama Model Tag (e.g. llama3, llama3.2, qwen2.5, mistral)
                  </label>
                  <input
                    type="text"
                    value={ollamaModelTag}
                    onChange={(e) => setOllamaModelTag(e.target.value)}
                    placeholder="llama3"
                    className="w-full p-2.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-white font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 block">
                    Ollama Endpoint URL
                  </label>
                  <input
                    type="text"
                    value={ollamaBaseUrl}
                    onChange={(e) => setOllamaBaseUrl(e.target.value)}
                    placeholder="http://localhost:11434"
                    className="w-full p-2.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-white font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Step 9: Participant PII Intake & Masking Settings */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
            <label className="text-xs font-semibold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-emerald-400" /> 9. Top Intake Fields &amp; Jurisdiction Compliance Shield
            </label>
            <p className="text-[11px] text-slate-400">
              Data-minimization by default: employment and recruitment screenings exclude age, race, and gender unless explicitly opted in for decoupled EEO compliance.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <label className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={piiConfig.collectEmail}
                  onChange={(e) => setPiiConfig({ ...piiConfig, collectEmail: e.target.checked })}
                />
                <span>Email (Recommended)</span>
              </label>
              <label className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={piiConfig.collectCountry}
                  onChange={(e) => setPiiConfig({ ...piiConfig, collectCountry: e.target.checked })}
                />
                <span>Country / Region</span>
              </label>
              <label className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={piiConfig.collectPhone}
                  onChange={(e) => setPiiConfig({ ...piiConfig, collectPhone: e.target.checked })}
                />
                <span>Phone (Optional)</span>
              </label>
              <label className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={piiConfig.collectAge}
                  onChange={(e) => setPiiConfig({ ...piiConfig, collectAge: e.target.checked })}
                />
                <span>Age / Bracket (Optional)</span>
              </label>
              <label className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={piiConfig.collectRace}
                  onChange={(e) => setPiiConfig({ ...piiConfig, collectRace: e.target.checked })}
                />
                <span>Race (Optional)</span>
              </label>
              <label className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(piiConfig.collectGender)}
                  onChange={(e) => setPiiConfig({ ...piiConfig, collectGender: e.target.checked })}
                />
                <span>Gender (Optional)</span>
              </label>
              <label className="sm:col-span-2 p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-emerald-200 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={piiConfig.hidePiiFromAiAndReports}
                  onChange={(e) => setPiiConfig({ ...piiConfig, hidePiiFromAiAndReports: e.target.checked })}
                />
                <span>Hide PII in AI &amp; Shared Reports (Default On)</span>
              </label>
            </div>
            {(selectedUseCase === "CANDIDATE_INTERVIEW" ||
              /talent|recruit|hiring|leadership|candidate/i.test(effectiveDomain)) &&
              (piiConfig.collectAge || piiConfig.collectRace || piiConfig.collectGender) && (
                <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-500/40 text-[11px] text-amber-200 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Employment &amp; Data Protection Warning:</strong> Collecting age, race, or gender in recruitment screenings can create EEOC, EU AI Act Annex III, and GDPR/PDPA anti-discrimination exposure. Uncheck protected-class fields unless required for legally isolated EEO reporting.
                  </span>
                </div>
              )}
          </div>

          {/* AI Auto-Architect Trigger */}
          <div className="pt-2">
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleAutoArchitect}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-indigo-500 hover:from-purple-500 hover:to-indigo-400 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/25 transition-all disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Blueprint with Scoring Rubrics & Questions...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Auto-Generate Screening Blueprint from Criteria</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Generated Blueprint Review & Publish Section */}
        {blueprint && (
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 border border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  Blueprint Ready
                </span>
                <h2 className="text-xl font-bold text-white mt-1">{blueprint.title}</h2>
                <p className="text-xs text-slate-400">
                  Agent: {blueprint.agent_persona?.name} ({blueprint.agent_persona?.tone}) • Total Questions: {blueprint.insight_criteria?.length || 0}
                </p>
              </div>

              <button
                type="button"
                onClick={handlePublishLink}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white text-xs font-semibold rounded-xl shadow-md transition-all"
              >
                <Link2 className="w-4 h-4" />
                <span>Publish & Generate Audience Link</span>
              </button>
            </div>

            {/* Shareable Link Banner */}
            {publishedSlug && (
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Shareable Audience Screening Link Active!</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareableUrl}
                    className="flex-1 p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-indigo-300 font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? "Copied" : "Copy Link"}</span>
                  </button>
                  <a
                    href={`/screen/${publishedSlug}${portableQuery}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
                  >
                    <span>Open Default</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                {!persistedToCloud && (
                  <div className="text-[11px] text-amber-300/90 bg-amber-950/30 border border-amber-500/30 rounded-lg px-3 py-2">
                    Portable Self-Contained Link active (Vercel serverless mode without Redis). Connect free Upstash Redis / Vercel KV in Vercel Storage for short links and cross-device report sync.
                  </div>
                )}

                {/* Modality Specific Share Links */}
                <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-400 font-medium">Pre-set Candidate Modality:</span>
                  <a
                    href={appendQueryParam(shareableUrl, "mode", "voice")}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-cyan-950/40 border border-cyan-800/60 text-cyan-300 hover:bg-cyan-900/50 flex items-center gap-1"
                  >
                    <span className="font-bold">Voice Interview Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(appendQueryParam(shareableUrl, "mode", "voice"));
                      alert("Voice interview link copied!");
                    }}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5"
                  >
                    <Copy className="w-3 h-3" /> Copy Voice
                  </button>

                  <span className="text-slate-600">•</span>

                  <a
                    href={appendQueryParam(shareableUrl, "mode", "text")}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-purple-950/40 border border-purple-800/60 text-purple-300 hover:bg-purple-900/50 flex items-center gap-1"
                  >
                    <span className="font-bold">Text Chat Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(appendQueryParam(shareableUrl, "mode", "text"));
                      alert("Text chat interview link copied!");
                    }}
                    className="text-[11px] text-purple-400 hover:text-purple-300 flex items-center gap-0.5"
                  >
                    <Copy className="w-3 h-3" /> Copy Text
                  </button>
                </div>

                {/* Individual Participant Links if roster loaded */}
                {roster.length > 0 && (
                  <div className="pt-3 border-t border-slate-800">
                    <div className="text-xs font-semibold text-slate-300 mb-2">
                      Personalized Candidate / Respondent Invite Links:
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {roster.map((p) => {
                        const sep = shareableUrl.includes("?") ? "&" : "?";
                        const pUrl = `${shareableUrl}${sep}name=${encodeURIComponent(p.name)}&email=${encodeURIComponent(p.email)}&role=${encodeURIComponent(p.roleOrCompany || '')}`;
                        return (
                          <div key={p.id} className="flex items-center justify-between p-2 bg-slate-900 rounded-lg text-xs">
                            <span className="text-slate-300 font-medium">
                              {p.name} <span className="text-slate-500 text-[11px]">({p.roleOrCompany})</span>
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-mono text-indigo-400 truncate max-w-[200px]">{pUrl}</span>
                              <button
                                type="button"
                                onClick={() => navigator.clipboard.writeText(pUrl)}
                                className="text-slate-400 hover:text-white"
                                title="Copy personal link"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={pUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-indigo-400 hover:text-indigo-300"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Multi-Channel Admin Share Workflow (Email / Text SMS / WhatsApp + Tracked NOT_STARTED Invites) */}
                <div className="pt-3 border-t border-slate-800">
                  <ShareScreeningWorkflow
                    inline
                    campaignTitle={blueprint.title}
                    campaignSlug={publishedSlug}
                    domainCategory={effectiveDomain}
                    shareBaseUrl={shareableUrl}
                  />
                </div>
              </div>
            )}

            {/* Stage 1 Gatekeeper Preview */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-indigo-400" /> Stage 1: Audience Gatekeeper Checks ({blueprint.stage_1_gatekeeper?.length || 0})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {blueprint.stage_1_gatekeeper?.map((f: any, i: number) => (
                  <div key={f.id || i} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                    <div className="text-xs font-semibold text-slate-200">{f.label}</div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Type: {f.type}</span>
                      {f.hard_stop && (
                        <span className="text-rose-400 font-mono text-[10px]">Hard-Stop Gatekeeper</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stage 2 Insight Criteria & Rubric Points Preview */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-400" /> Stage 2: Questions, Optional/Mandatory & Grading Points ({blueprint.insight_criteria?.length || 0})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Define maximum grading points and mandatory vs. optional status per question.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setBlueprint({
                      ...blueprint,
                      insight_criteria: [
                        ...blueprint.insight_criteria,
                        {
                          id: `q_${Date.now()}`,
                          insight_category: "Custom Insight Category",
                          question: "Enter your screening question here...",
                          validation_rule: "Must provide a specific example and measurable outcome.",
                          isMandatory: true,
                          maxPoints: 25,
                          positive_signals: ["Clear concrete example"],
                          negative_signals: ["Vague or incomplete response"],
                        },
                      ],
                    })
                  }
                  className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Question
                </button>
              </div>

              <div className="space-y-3">
                {blueprint.insight_criteria?.map((q: any, idx: number) => (
                  <div
                    key={q.id || idx}
                    className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-indigo-300">
                          Q{idx + 1} • {q.insight_category}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            q.isMandatory !== false
                              ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                              : "bg-slate-800 text-slate-400 border border-slate-700"
                          }`}
                        >
                          {q.isMandatory !== false ? "Mandatory" : "Optional"}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Mandatory toggle */}
                        <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={q.isMandatory !== false}
                            onChange={(e) => {
                              const updated = [...blueprint.insight_criteria];
                              updated[idx] = { ...q, isMandatory: e.target.checked };
                              setBlueprint({ ...blueprint, insight_criteria: updated });
                            }}
                            className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                          />
                          <span>Mandatory</span>
                        </label>

                        {/* Max points */}
                        <div className="flex items-center gap-1">
                          <Award className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-xs text-slate-400">Max Pts:</span>
                          <input
                            type="number"
                            min="5"
                            max="100"
                            step="5"
                            value={q.maxPoints ?? 25}
                            onChange={(e) => {
                              const updated = [...blueprint.insight_criteria];
                              updated[idx] = { ...q, maxPoints: parseInt(e.target.value) || 25 };
                              setBlueprint({ ...blueprint, insight_criteria: updated });
                            }}
                            className="w-16 p-1 bg-slate-900 border border-slate-700 rounded text-xs text-center text-amber-300 font-bold"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setBlueprint({
                              ...blueprint,
                              insight_criteria: blueprint.insight_criteria.filter(
                                (_: any, i: number) => i !== idx
                              ),
                            })
                          }
                          className="text-slate-500 hover:text-rose-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      className="w-full p-2.5 bg-slate-900 border border-slate-700/80 rounded-lg text-xs font-medium text-white focus:outline-none focus:border-indigo-500"
                      value={q.question}
                      onChange={(e) => {
                        const updated = [...blueprint.insight_criteria];
                        updated[idx] = { ...q, question: e.target.value };
                        setBlueprint({
                          ...blueprint,
                          insight_criteria: updated,
                        });
                      }}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                      <div className="text-amber-300 bg-amber-950/20 p-2 rounded-lg border border-amber-900/30">
                        <strong>Validation Rule:</strong> {q.validation_rule}
                      </div>
                      <div className="text-indigo-300 bg-indigo-950/20 p-2 rounded-lg border border-indigo-900/30">
                        <strong>Grading Rubric:</strong> {q.scoringRubric?.fullCreditCriteria || "Full points awarded for detailed, verifiable answers matching positive signals."}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Admin AI Models & API Key Settings Modal */}
        <AdminModelSettingsModal
          isOpen={isModelModalOpen}
          onClose={() => setIsModelModalOpen(false)}
        />

        {/* Super User: Team & Account Management */}
        {authUser?.isSuperAdmin && (
          <UserManagementModal
            isOpen={isUsersModalOpen}
            onClose={() => setIsUsersModalOpen(false)}
          />
        )}
      </div>
    </div>
  );
}

export default function OwnerStudioPage() {
  return (
    <AdminAuthGate>
      <OwnerStudioContent />
    </AdminAuthGate>
  );
}
