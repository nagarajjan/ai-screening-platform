"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import ScreeningRunner, {
  CampaignBlueprint,
} from "@/components/ScreeningRunner";
import { decodePortableCampaign } from "@/lib/portable-campaign";

function ScreenCampaignContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params?.slug as string;
  const cfgParam = searchParams?.get("cfg");
  const [campaign, setCampaign] = useState<CampaignBlueprint | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;

    // 1. Check portable encoded campaign payload (?cfg=...) if present
    if (cfgParam) {
      const decoded = decodePortableCampaign(cfgParam);
      if (decoded) {
        try {
          localStorage.setItem(`campaign_${slug}`, JSON.stringify(decoded));
        } catch (_) {}
        setCampaign(decoded);
        setLoading(false);
        return;
      }
    }

    // 2. Check localStorage cache
    const localCampaign = localStorage.getItem(`campaign_${slug}`);
    if (localCampaign) {
      try {
        setCampaign(JSON.parse(localCampaign));
        setLoading(false);
        return;
      } catch (e) {
        console.warn("Failed parsing localStorage campaign:", e);
      }
    }

    // 3. Fetch from backend API (/api/campaigns/[slug])
    fetch(`/api/campaigns/${slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const c = data.campaign || data;
        if (c) {
          const mapped: CampaignBlueprint = {
            campaign_id: c.campaign_id || c.id || `camp_${c.slug}`,
            slug: c.slug,
            use_case_type: c.use_case_type || c.useCaseType,
            domain_category: c.domain_category || c.domainCategory,
            audience_type: c.audience_type || c.targetAudienceType,
            title: c.title,
            objective: c.objective || c.screeningObjective,
            audience_background: c.audience_background || c.audienceBackgroundDetails?.demographics,
            allowed_modalities: c.allowed_modalities || c.allowedModalities || "BOTH",
            default_modality: c.default_modality || c.defaultModality || "TEXT",
            agent_persona: c.agent_persona || c.agentPersona,
            stage_1_gatekeeper: (c.stage_1_gatekeeper || c.gatekeeperQuestions || []).map((gk: any) => ({
              id: gk.id,
              label: gk.label || gk.question,
              type: gk.type === "dropdown" ? "select" : gk.type,
              options: gk.options,
              placeholder: gk.placeholder,
              required: gk.required !== undefined ? gk.required : true,
              hard_stop: gk.hard_stop !== undefined ? gk.hard_stop : !!gk.hardStop,
              hard_stop_operator: gk.hard_stop_operator || gk.hardStop?.operator,
              hard_stop_value: gk.hard_stop_value !== undefined ? gk.hard_stop_value : gk.hardStop?.value,
              disqualify_reason: gk.disqualify_reason || gk.hardStop?.disqualificationReason,
            })),
            insight_criteria: (c.insight_criteria || c.questions || []).map((q: any) => ({
              id: q.id,
              insight_category: q.insight_category || q.category,
              question: q.question || q.questionText,
              validation_rule: q.validation_rule || q.validationRule,
              positive_signals: q.positive_signals || q.positiveSignals || [],
              negative_signals: q.negative_signals || q.negativeSignals || [],
              isMandatory: q.is_mandatory !== undefined ? q.is_mandatory : q.isMandatory !== undefined ? q.isMandatory : true,
              maxPoints: q.max_points !== undefined ? q.max_points : q.maxPoints !== undefined ? q.maxPoints : 25,
              scoringRubric: q.scoring_rubric || q.scoringRubric,
            })),
            asr_normalization_map: c.asr_normalization_map || c.asrNormalizationMap || {},
            pii_config: c.pii_config || c.piiConfig,
            assigned_model_id: c.assigned_model_id || c.assignedModelId,
            ollama_model_tag: c.ollama_model_tag || c.ollamaModelTag,
            ollama_base_url: c.ollama_base_url || c.ollamaBaseUrl,
          };
          setCampaign(mapped);
        }
      })
      .finally(() => setLoading(false));
  }, [slug, cfgParam]);

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-slate-400">
        Loading screening session...
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="py-20 text-center text-sm text-slate-300 space-y-2">
        <div>
          Screening campaign not found for link: <code>{slug}</code>
        </div>
        <p className="text-xs text-slate-500">
          If this is a custom campaign created in serverless mode, please re-copy the full Portable Share Link from Owner Studio or configure Upstash Redis / Vercel KV.
        </p>
      </div>
    );
  }

  return <ScreeningRunner campaign={campaign} />;
}

export default function ScreenCampaignPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-slate-400">Loading screening session...</div>}>
      <ScreenCampaignContent />
    </Suspense>
  );
}
