"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ScreeningRunner, {
  CampaignBlueprint,
} from "@/components/ScreeningRunner";

export default function ScreenCampaignPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const [campaign, setCampaign] = useState<CampaignBlueprint | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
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

    fetch(`/api/campaigns/${slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const c = data.campaign || data;
        if (c) {
          // Normalize to CampaignBlueprint format
          const mapped: CampaignBlueprint = {
            campaign_id: c.campaign_id || c.id || `camp_${c.slug}`,
            slug: c.slug,
            domain_category: c.domain_category || c.domainCategory,
            audience_type: c.audience_type || c.targetAudienceType,
            title: c.title,
            objective: c.objective || c.screeningObjective,
            audience_background: c.audience_background || c.audienceBackgroundDetails?.demographics,
            allowed_modalities: c.allowed_modalities || c.allowedModalities || 'BOTH',
            default_modality: c.default_modality || c.defaultModality || 'TEXT',
            agent_persona: c.agent_persona || c.agentPersona,
            stage_1_gatekeeper: (c.stage_1_gatekeeper || c.gatekeeperQuestions || []).map((gk: any) => ({
              id: gk.id,
              label: gk.label || gk.question,
              type: gk.type === 'dropdown' ? 'select' : gk.type,
              options: gk.options,
              placeholder: gk.placeholder,
              hard_stop: gk.hard_stop !== undefined ? gk.hard_stop : !!gk.hardStop,
              disqualify_reason: gk.disqualify_reason || gk.hardStop?.disqualificationReason
            })),
            insight_criteria: (c.insight_criteria || c.questions || []).map((q: any) => ({
              id: q.id,
              insight_category: q.insight_category || q.category,
              question: q.question || q.questionText,
              validation_rule: q.validation_rule || q.validationRule,
              positive_signals: q.positive_signals || q.positiveSignals || [],
              negative_signals: q.negative_signals || q.negativeSignals || [],
              isMandatory: q.is_mandatory !== undefined ? q.is_mandatory : (q.isMandatory !== undefined ? q.isMandatory : true),
              maxPoints: q.max_points !== undefined ? q.max_points : (q.maxPoints !== undefined ? q.maxPoints : 25),
              scoringRubric: q.scoring_rubric || q.scoringRubric
            })),
            asr_normalization_map: c.asr_normalization_map || c.asrNormalizationMap || {}
          };
          setCampaign(mapped);
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-slate-400">
        Loading screening session...
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="py-20 text-center text-sm text-slate-300">
        Screening campaign not found for link: <code>{slug}</code>
      </div>
    );
  }

  return <ScreeningRunner campaign={campaign} />;
}
