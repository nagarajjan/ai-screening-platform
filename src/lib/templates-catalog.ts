import { ParticipantPiiConfig, UseCaseType } from "@/types";

export interface ScreeningTemplateDefinition {
  id: string;
  useCaseType: UseCaseType;
  label: string;
  badge: string;
  domainCategory: string;
  audienceType: string;
  audienceBackground: string;
  objective: string;
  insightCategories: string[];
  recommendedModelId: string;
  piiConfig: ParticipantPiiConfig;
  defaultDoc: string;
  blueprint: {
    title: string;
    agent_persona: {
      name: string;
      tone: string;
      greeting: string;
    };
    stage_1_gatekeeper: Array<{
      id: string;
      label: string;
      type: "select" | "multi_select" | "boolean" | "numeric" | "regex_text";
      options?: string[];
      placeholder?: string;
      hard_stop: boolean;
      disqualify_reason?: string;
    }>;
    insight_criteria: Array<{
      id: string;
      insight_category: string;
      question: string;
      validation_rule: string;
      positive_signals: string[];
      negative_signals: string[];
      isMandatory: boolean;
      maxPoints: number;
      scoringRubric: {
        fullCreditCriteria: string;
        partialCreditCriteria: string;
        zeroCreditCriteria: string;
      };
    }>;
    asr_normalization_pairs: Array<{
      spoken_term: string;
      canonical_term: string;
    }>;
  };
}

export const SCREENING_TEMPLATES: ScreeningTemplateDefinition[] = [
  {
    id: "tpl-leadership-interview",
    useCaseType: "CANDIDATE_INTERVIEW",
    label: "Candidate & Leadership Interview",
    badge: "Talent Hiring",
    domainCategory: "Executive & Leadership Talent Screening",
    audienceType: "Senior Engineering & AI Program Leaders",
    audienceBackground:
      "Senior leaders (7+ years) who have led cross-functional technical teams, change adoption, and production governance.",
    objective:
      "Evaluate strategic execution, pilot-to-production ROI, governance controls, and cross-functional change management.",
    insightCategories: [
      "Strategic Vision",
      "Technical Execution & ROI",
      "Governance & Risk Control",
      "Change Leadership",
    ],
    recommendedModelId: "claude-haiku-5.5",
    piiConfig: {
      collectEmail: true,
      collectAge: false,
      collectCountry: true,
      collectPhone: false,
      collectRace: false,
      collectGender: false,
      hidePiiFromAiAndReports: true,
    },
    defaultDoc:
      "Role: VP / Director of AI & Platform Engineering\nRequirements: 8+ years technical leadership, production LLM/ML governance, measurable operational ROI, and cross-functional executive alignment.",
    blueprint: {
      title: "Executive AI & Technical Leadership Screening",
      agent_persona: {
        name: "Aria",
        tone: "Executive, structured, and analytical",
        greeting:
          "Welcome! Today we will walk through your hands-on leadership experience, measurable delivery ROI, and governance frameworks.",
      },
      stage_1_gatekeeper: [
        {
          id: "gk_experience",
          label: "Do you have 5+ years of production leadership experience in this domain?",
          type: "boolean",
          options: ["Yes", "No"],
          hard_stop: true,
          disqualify_reason: "Minimum 5 years of production leadership experience required.",
        },
        {
          id: "gk_work_mode",
          label: "Preferred engagement & collaboration model:",
          type: "multi_select",
          options: ["Full-Time Direct", "Hybrid", "Remote", "Advisory / Fractional"],
          hard_stop: false,
        },
      ],
      insight_criteria: [
        {
          id: "q1_vision",
          insight_category: "Strategic Vision",
          question:
            "How do you align technical platform roadmaps with measurable business adoption and frontline workflows?",
          validation_rule: "Must mention concrete alignment frameworks, stakeholder buy-in, and workflow adoption metrics.",
          positive_signals: ["Cross-functional pairing", "Adoption KPIs", "Executive sponsorship"],
          negative_signals: ["Purely theoretical buzzwords", "No frontline metrics"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Provides concrete stakeholder workflow examples and quantified adoption KPIs.",
            partialCreditCriteria: "Explains general methodology without measurable adoption outcomes.",
            zeroCreditCriteria: "Vague or off-topic answer.",
          },
        },
        {
          id: "q2_roi",
          insight_category: "Technical Execution & ROI",
          question:
            "Walk us through a flagship initiative you took from pilot to production. What architecture choices and ROI did you achieve?",
          validation_rule: "Must describe specific system architecture, deployment challenges, and quantified ROI.",
          positive_signals: ["Quantified latency/cost/time ROI", "Production architecture details", "Trade-off analysis"],
          negative_signals: ["Prototype-only experience", "No measurable business impact"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Clearly articulates production architecture trade-offs and verified ROI percentages or dollars.",
            partialCreditCriteria: "Mentions production project without hard ROI numbers.",
            zeroCreditCriteria: "Never shipped past proof-of-concept.",
          },
        },
        {
          id: "q3_governance",
          insight_category: "Governance & Risk Control",
          question:
            "How do you balance delivery speed with security, privacy (PII), and compliance controls?",
          validation_rule: "Must detail concrete guardrails, PII protection, or audit checks.",
          positive_signals: ["PII redaction / RBAC", "Human-in-the-loop", "Early InfoSec integration"],
          negative_signals: ["Ignores compliance", "Security treated as afterthought"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Details defense-in-depth controls embedded early in the lifecycle.",
            partialCreditCriteria: "Mentions general security review.",
            zeroCreditCriteria: "No awareness of privacy or compliance risk.",
          },
        },
        {
          id: "q4_culture",
          insight_category: "Change Leadership",
          question:
            "Share a time you navigated resistance to a major process or tooling shift. How did you bring the team onboard?",
          validation_rule: "Must share a specific interpersonal/organizational resistance example and resolution.",
          positive_signals: ["Empathetic enablement", "Pilot champions", "Measurable adoption turnaround"],
          negative_signals: ["Top-down mandate only", "No concrete story"],
          isMandatory: false,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Demonstrates structured change enablement and concrete team adoption results.",
            partialCreditCriteria: "Describes resistance generally.",
            zeroCreditCriteria: "Dismissive of stakeholder concerns.",
          },
        },
      ],
      asr_normalization_pairs: [
        { spoken_term: "pii", canonical_term: "PII" },
        { spoken_term: "are oh eye", canonical_term: "ROI" },
        { spoken_term: "cube nettes", canonical_term: "Kubernetes" },
        { spoken_term: "sock two", canonical_term: "SOC 2" },
      ],
    },
  },
  {
    id: "tpl-design-thinking",
    useCaseType: "DESIGN_THINKING_SURVEY",
    label: "Design Thinking & UX Survey",
    badge: "Product Design",
    domainCategory: "Product Development / Design Thinking Survey",
    audienceType: "Product Designers, PMs & Engineering Leads",
    audienceBackground: "Product builders participating in discovery research across user pain points, ideation, and prototyping.",
    objective: "Capture structured insights across Empathize, Define, Ideate, and Prototype/Test stages.",
    insightCategories: ["Empathize & Pain Points", "Problem Framing", "Ideation & Solutions", "Validation & Prototyping"],
    recommendedModelId: "claude-haiku-5.5",
    piiConfig: {
      collectEmail: true,
      collectAge: true,
      collectCountry: true,
      collectPhone: false,
      collectRace: true,
      collectGender: true,
      hidePiiFromAiAndReports: true,
    },
    defaultDoc:
      "Product Discovery Focus: Self-service workflow automation, reducing onboarding friction, and accelerating dashboard insights.",
    blueprint: {
      title: "Product Design Thinking Discovery Survey",
      agent_persona: {
        name: "Maya",
        tone: "Inquisitive, empathetic, and collaborative",
        greeting:
          "Hello! I will guide you through a short Design Thinking discovery session covering user friction, core problems, and solution ideas.",
      },
      stage_1_gatekeeper: [
        {
          id: "gk_role_area",
          label: "Primary functional area you represent:",
          type: "select",
          options: ["Product Management", "UX / Design", "Engineering", "Customer Operations", "End User"],
          hard_stop: false,
        },
        {
          id: "gk_freq",
          label: "How often do you interact with the product or workflow?",
          type: "select",
          options: ["Daily", "Weekly", "Monthly", "Occasional Reviewer"],
          hard_stop: false,
        },
      ],
      insight_criteria: [
        {
          id: "dt_q1",
          insight_category: "Empathize & Pain Points",
          question:
            "Describe the single biggest frustration or bottleneck users experience in the current workflow today.",
          validation_rule: "Must identify a concrete workflow step and user friction.",
          positive_signals: ["Specific step cited", "Emotional/time cost quantified"],
          negative_signals: ["Generic 'everything is fine' or vague comment"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Pinpoints exact workflow breakdown and observable user impact.",
            partialCreditCriteria: "Mentions general dissatisfaction without exact step.",
            zeroCreditCriteria: "Non-substantive reply.",
          },
        },
        {
          id: "dt_q2",
          insight_category: "Problem Framing",
          question:
            "If you could solve one root problem ('How Might We...'), what root cause is holding teams back the most?",
          validation_rule: "Must frame root problem rather than just a symptom.",
          positive_signals: ["Root-cause framing", "User outcome focused"],
          negative_signals: ["Pure feature wishlist with no user why"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Clear root-cause articulation tied to user value.",
            partialCreditCriteria: "Symptom-level description.",
            zeroCreditCriteria: "Unrelated answer.",
          },
        },
        {
          id: "dt_q3",
          insight_category: "Ideation & Solutions",
          question:
            "What ideal solution or automation would delight users and cut their manual effort in half?",
          validation_rule: "Must propose actionable workflow improvement.",
          positive_signals: ["Actionable UX concept", "Clear time/effort savings"],
          negative_signals: ["Vague 'use AI' without workflow detail"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Describes concrete interaction flow and expected efficiency gain.",
            partialCreditCriteria: "High-level idea without workflow integration.",
            zeroCreditCriteria: "No actionable concept.",
          },
        },
        {
          id: "dt_q4",
          insight_category: "Validation & Prototyping",
          question:
            "What single metric or user behavior would prove to you that a new prototype actually succeeded?",
          validation_rule: "Must define a measurable success signal.",
          positive_signals: ["Quantitative KPI", "Behavioral retention signal"],
          negative_signals: ["No success metric"],
          isMandatory: false,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Defines clear observable metric and target threshold.",
            partialCreditCriteria: "Qualitative feedback only.",
            zeroCreditCriteria: "No validation criteria.",
          },
        },
      ],
      asr_normalization_pairs: [
        { spoken_term: "you ex", canonical_term: "UX" },
        { spoken_term: "you eye", canonical_term: "UI" },
        { spoken_term: "en pee es", canonical_term: "NPS" },
      ],
    },
  },
  {
    id: "tpl-customer-nps",
    useCaseType: "PRODUCT_CUSTOMER_SURVEY",
    label: "Customer Discovery & Product Feedback",
    badge: "Customer Voice",
    domainCategory: "Customer Discovery & Product Feedback",
    audienceType: "Active Customers & Account Stakeholders",
    audienceBackground: "External customers evaluating product satisfaction, value realization, support responsiveness, and expansion.",
    objective: "Collect structured CSAT/NPS feedback, churn risks, and feature prioritization insights.",
    insightCategories: ["Satisfaction & Value", "Feature Adoption", "Friction & Support", "Renewal & Expansion"],
    recommendedModelId: "claude-haiku-5.5",
    piiConfig: {
      collectEmail: true,
      collectAge: true,
      collectCountry: true,
      collectPhone: true,
      collectRace: true,
      collectGender: false,
      hidePiiFromAiAndReports: true,
    },
    defaultDoc: "Quarterly Customer Voice Survey: Understand value drivers, onboarding gaps, and renewal confidence.",
    blueprint: {
      title: "Customer Experience & Product Feedback Survey",
      agent_persona: {
        name: "Liam",
        tone: "Warm, appreciative, and attentive",
        greeting:
          "Thank you for taking a few minutes to share candid feedback on your experience with our product.",
      },
      stage_1_gatekeeper: [
        {
          id: "gk_tenure",
          label: "How long have you been using our platform?",
          type: "select",
          options: ["Less than 3 months", "3–12 months", "1–2 years", "2+ years"],
          hard_stop: false,
        },
        {
          id: "gk_nps",
          label: "On a scale of 1 to 10, how likely are you to recommend us to a colleague?",
          type: "numeric",
          placeholder: "Enter 1 to 10",
          hard_stop: false,
        },
      ],
      insight_criteria: [
        {
          id: "cust_q1",
          insight_category: "Satisfaction & Value",
          question: "What specific value or outcome has our product delivered for your team so far?",
          validation_rule: "Must mention concrete benefit or usage outcome.",
          positive_signals: ["Time saved", "Revenue/efficiency gain", "Team adoption"],
          negative_signals: ["Zero value realized", "Unused shelfware"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Cites clear measurable value and recurring team benefit.",
            partialCreditCriteria: "Mentions general satisfaction without specifics.",
            zeroCreditCriteria: "Reports no realized value.",
          },
        },
        {
          id: "cust_q2",
          insight_category: "Friction & Support",
          question: "Where have you run into friction, bugs, or slow support when trying to get work done?",
          validation_rule: "Must identify either smooth experience or specific friction area.",
          positive_signals: ["Constructive UX specifics", "Actionable repro/context"],
          negative_signals: ["Critical unresolved blocker", "Escalation threat"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Clear description of workflow friction or confirmation of smooth reliability.",
            partialCreditCriteria: "Brief general comment.",
            zeroCreditCriteria: "Non-responsive.",
          },
        },
        {
          id: "cust_q3",
          insight_category: "Renewal & Expansion",
          question: "What one capability or improvement would make your organization expand usage over the next 6 months?",
          validation_rule: "Must articulate priority roadmap need or expansion condition.",
          positive_signals: ["Clear expansion driver", "Integration/workflow need"],
          negative_signals: ["Evaluating competitors", "Planning churn"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Provides clear roadmap priority tied to team expansion.",
            partialCreditCriteria: "Mentions minor UI preference.",
            zeroCreditCriteria: "Plans to discontinue regardless.",
          },
        },
      ],
      asr_normalization_pairs: [
        { spoken_term: "see sat", canonical_term: "CSAT" },
        { spoken_term: "ess el ay", canonical_term: "SLA" },
      ],
    },
  },
  {
    id: "tpl-healthcare-ollama",
    useCaseType: "CUSTOM",
    label: "Healthcare / Clinical Privacy Screener (Ollama)",
    badge: "Privacy / Ollama",
    domainCategory: "Healthcare / Clinical Intake & ADR Screening",
    audienceType: "Patients & Clinical Trial Participants",
    audienceBackground: "Post-treatment patients screened for symptom onset, medication reactions, and safety follow-up with strict PII protection.",
    objective: "Screen clinical symptoms and adverse reactions while keeping PII hidden and routing inference via Local Ollama or privacy-safe engine.",
    insightCategories: ["Symptom Profile & Severity", "Onset & Duration", "Concomitant Medications", "Functional Impact"],
    recommendedModelId: "ollama-llama3",
    piiConfig: {
      collectEmail: true,
      collectAge: true,
      collectCountry: true,
      collectPhone: true,
      collectRace: true,
      collectGender: true,
      hidePiiFromAiAndReports: true,
    },
    defaultDoc:
      "Clinical Safety Protocol: Capture symptom severity, exact onset timing relative to dosage, concurrent medications, and daily-activity impairment.",
    blueprint: {
      title: "Private Clinical Safety & Symptom Screening",
      agent_persona: {
        name: "Dr. Clara",
        tone: "Calm, empathetic, and medically precise",
        greeting:
          "Hello. Your personal details are kept strictly confidential. Let's review your recent symptoms and medication timeline step by step.",
      },
      stage_1_gatekeeper: [
        {
          id: "gk_emergency",
          label: "Are you currently experiencing any acute life-threatening emergency (chest pain, severe breathing difficulty)?",
          type: "boolean",
          options: ["Yes", "No"],
          hard_stop: false,
        },
        {
          id: "gk_consent",
          label: "Confirm you are at least 18 years old or completing with guardian supervision:",
          type: "boolean",
          options: ["Yes", "No"],
          hard_stop: true,
          disqualify_reason: "Adult consent or guardian confirmation is required.",
        },
      ],
      insight_criteria: [
        {
          id: "clin_q1",
          insight_category: "Symptom Profile & Severity",
          question: "Please describe any new symptoms or reactions you have noticed and rate how mild, moderate, or severe they feel.",
          validation_rule: "Must describe symptom character and perceived severity.",
          positive_signals: ["Clear symptom specificity", "Mild/moderate tracking"],
          negative_signals: ["Severe escalating red-flag symptoms"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Clearly details symptom nature, location, and severity level.",
            partialCreditCriteria: "Mentions discomfort without severity rating.",
            zeroCreditCriteria: "Unclear or non-responsive.",
          },
        },
        {
          id: "clin_q2",
          insight_category: "Onset & Duration",
          question: "When did these symptoms start relative to your treatment, and are they improving, stable, or worsening?",
          validation_rule: "Must include onset timeframe and progression trend.",
          positive_signals: ["Exact day/hour onset", "Resolving/stable trend"],
          negative_signals: ["Rapidly worsening acute onset"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Provides exact temporal latency and current trajectory.",
            partialCreditCriteria: "Approximate timing without trend.",
            zeroCreditCriteria: "No timeline provided.",
          },
        },
        {
          id: "clin_q3",
          insight_category: "Concomitant Medications",
          question: "Are you taking any other prescription drugs, OTC painkillers, or herbal supplements alongside this therapy?",
          validation_rule: "Must list concurrent substances or confirm none.",
          positive_signals: ["Full medication list or confirmed none"],
          negative_signals: ["Unknown unverified drug interactions"],
          isMandatory: true,
          maxPoints: 25,
          scoringRubric: {
            fullCreditCriteria: "Complete list of concomitant medications or explicit confirmation of none.",
            partialCreditCriteria: "Partial mention of supplements.",
            zeroCreditCriteria: "Unable to confirm.",
          },
        },
      ],
      asr_normalization_pairs: [
        { spoken_term: "oh tea see", canonical_term: "OTC" },
        { spoken_term: "ay dee are", canonical_term: "ADR" },
      ],
    },
  },
  {
    id: "tpl-compliance-audit",
    useCaseType: "COMPLIANCE_DIAGNOSTIC",
    label: "Enterprise Compliance & Risk Audit",
    badge: "Audit & Security",
    domainCategory: "Financial Compliance & Risk Audit",
    audienceType: "Enterprise Procurement & Security Leads",
    audienceBackground: "Compliance buyers or vendor leads evaluated on SOC 2, GDPR, HIPAA, PII encryption, and incident SLA readiness.",
    objective: "Qualify compliance posture, data residency, and operational audit controls automatically.",
    insightCategories: ["Regulatory Certifications", "Data Residency & PII Encryption", "Incident Response SLA", "Access Governance"],
    recommendedModelId: "claude-haiku-5.5",
    piiConfig: {
      collectEmail: true,
      collectAge: true,
      collectCountry: true,
      collectPhone: true,
      collectRace: false,
      collectGender: false,
      hidePiiFromAiAndReports: true,
    },
    defaultDoc:
      "Vendor Security Assessment: Validate SOC 2 Type II, GDPR cross-border safeguards, PII encryption at rest/transit, and 24-hour breach notification SLAs.",
    blueprint: {
      title: "Enterprise Security & Compliance Readiness Screening",
      agent_persona: {
        name: "Marcus",
        tone: "Formal, precise, and audit-oriented",
        greeting:
          "Welcome to the Enterprise Compliance & Risk Assessment. Please share specific controls, certifications, and SLA commitments.",
      },
      stage_1_gatekeeper: [
        {
          id: "gk_soc2",
          label: "Do you maintain active SOC 2 Type II or ISO 27001 certification?",
          type: "boolean",
          options: ["Yes", "No"],
          hard_stop: true,
          disqualify_reason: "Active SOC 2 Type II or ISO 27001 attestation is mandatory.",
        },
      ],
      insight_criteria: [
        {
          id: "comp_q1",
          insight_category: "Data Residency & PII Encryption",
          question: "How do you enforce PII masking, encryption at rest/in transit, and regional data residency?",
          validation_rule: "Must mention encryption standards (AES-256/TLS) and PII isolation.",
          positive_signals: ["AES-256 / TLS 1.3", "Automated PII redaction", "Regional pinning"],
          negative_signals: ["Unencrypted storage", "Unclear data residency"],
          isMandatory: true,
          maxPoints: 35,
          scoringRubric: {
            fullCreditCriteria: "Details encryption ciphers, key management, PII redaction, and region guarantees.",
            partialCreditCriteria: "Mentions standard HTTPS/cloud encryption only.",
            zeroCreditCriteria: "Cannot articulate data protection controls.",
          },
        },
        {
          id: "comp_q2",
          insight_category: "Incident Response SLA",
          question: "What is your documented security incident detection and customer breach notification SLA?",
          validation_rule: "Must state concrete response timeframe and escalation protocol.",
          positive_signals: ["24-72h notification SLA", "24/7 SOC escalation"],
          negative_signals: ["No defined SLA", "Ad-hoc response"],
          isMandatory: true,
          maxPoints: 35,
          scoringRubric: {
            fullCreditCriteria: "Defines clear contractual notification hours and post-mortem workflow.",
            partialCreditCriteria: "General best-effort timeline.",
            zeroCreditCriteria: "No incident SLA.",
          },
        },
        {
          id: "comp_q3",
          insight_category: "Access Governance",
          question: "How are SSO, RBAC, and audit logs enforced across administrative workspaces?",
          validation_rule: "Must address authentication, least-privilege access, and immutable audit trails.",
          positive_signals: ["SAML SSO / MFA", "Least-privilege RBAC", "Immutable audit logs"],
          negative_signals: ["Shared credentials", "No audit trail"],
          isMandatory: true,
          maxPoints: 30,
          scoringRubric: {
            fullCreditCriteria: "Confirms MFA/SSO, granular RBAC, and tamper-evident audit logging.",
            partialCreditCriteria: "Basic role separation.",
            zeroCreditCriteria: "No access controls.",
          },
        },
      ],
      asr_normalization_pairs: [
        { spoken_term: "sock two", canonical_term: "SOC 2" },
        { spoken_term: "jee dee pee are", canonical_term: "GDPR" },
        { spoken_term: "ess ess oh", canonical_term: "SSO" },
      ],
    },
  },
  {
    id: "tpl-market-strategy-survey",
    useCaseType: "PRODUCT_CUSTOMER_SURVEY",
    label: "Market, Customer & Competitive Strategy Survey",
    badge: "Market & Strategy",
    domainCategory: "Market Research, Product & Competitive Strategy",
    audienceType: "Customers, Business Buyers & Market Stakeholders",
    audienceBackground:
      "Customers, executives, partners, and market respondents sharing expectations across customer value, product/service quality, competitive positioning, adoption blockers, and growth priorities.",
    objective:
      "Capture participant and customer expectations across business, product, service, market, and competition to generate insights segmented by Age, Market, Competitive Edge, Development Growth, Adoption Status, and Gaps.",
    insightCategories: [
      "Customer View & Expectations",
      "Business, Product & Service Fit",
      "Market Landscape & Adoption Status",
      "Competitive Edge & Differentiation",
      "Development Growth & Critical Gaps",
    ],
    recommendedModelId: "claude-haiku-5.5",
    piiConfig: {
      collectEmail: true,
      collectAge: false,
      collectCountry: true,
      collectPhone: false,
      collectRace: false,
      collectGender: false,
      hidePiiFromAiAndReports: true,
    },
    defaultDoc:
      "Strategic Market & Customer Research Brief: Evaluate customer expectations vs. delivered business/product/service value, compare competitive edge against market rivals, assess adoption readiness and blockers, and pinpoint high-ROI development growth opportunities segmented by respondent age cohort and regional market.",
    blueprint: {
      title: "Customer View, Market & Competitive Strategy Survey",
      agent_persona: {
        name: "Elena",
        tone: "Consultative, incisive, and strategy-focused",
        greeting:
          "Welcome! Thank you for sharing your perspective. We will explore your view and your customers' expectations across product/service value, market adoption, competitive edge, and development growth.",
      },
      stage_1_gatekeeper: [
        {
          id: "gk_respondent_view",
          label: "Which perspective best represents your viewpoint in this survey?",
          type: "select",
          options: [
            "Active Customer / End User",
            "Business Owner / Executive Buyer",
            "Product / Service Team Lead",
            "Prospective Customer / Evaluator",
            "Partner / Market Analyst",
          ],
          hard_stop: false,
        },
        {
          id: "gk_market_segment",
          label: "Primary Market Sector or Industry Segment:",
          type: "select",
          options: [
            "B2B SaaS / Technology",
            "Consumer / Retail & E-Commerce",
            "Financial Services / FinTech",
            "Healthcare & Wellness",
            "Professional & Enterprise Services",
            "Manufacturing & Logistics",
          ],
          hard_stop: false,
        },
        {
          id: "gk_adoption_status",
          label: "Current Product / Service Adoption Status:",
          type: "select",
          options: [
            "Full Production Adoption",
            "Partial Rollout / Pilot Phase",
            "Evaluating / Trialing Options",
            "Using a Competitor Solution",
            "On Hold / Not Yet Adopted",
          ],
          hard_stop: false,
        },
        {
          id: "gk_growth_focus",
          label: "Top Priorities for Business & Product Growth (Select all that apply):",
          type: "multi_select",
          options: [
            "Customer Experience & Service",
            "Product Features & Innovation",
            "Competitive Pricing & ROI",
            "Market Expansion & Reach",
            "Workflow Speed & Integrations",
            "Reliability & Support SLA",
          ],
          hard_stop: false,
        },
      ],
      insight_criteria: [
        {
          id: "mkt_q1_customer_view",
          insight_category: "Customer View & Expectations",
          question:
            "From your viewpoint and your customers' perspective, what are the must-have expectations for a product or service in this space, and where do experiences fail to meet expectations?",
          validation_rule:
            "Must describe explicit customer expectations and at least one experience strength or expectation gap.",
          positive_signals: [
            "Clear customer expectation benchmarks",
            "Observable outcome metrics",
            "Specific expectation vs reality contrast",
          ],
          negative_signals: [
            "Severe unaddressed expectation mismatch",
            "Zero visibility into customer needs",
          ],
          isMandatory: true,
          maxPoints: 20,
          scoringRubric: {
            fullCreditCriteria:
              "Articulates concrete customer expectations, measurable outcomes, and clear comparison against current delivery.",
            partialCreditCriteria:
              "Shares general impressions without concrete customer examples or expectation gaps.",
            zeroCreditCriteria: "Vague or off-topic response.",
          },
        },
        {
          id: "mkt_q2_product_service",
          insight_category: "Business, Product & Service Fit",
          question:
            "Looking at core business value, product capabilities, and ongoing service quality: which strengths drive adoption today, and which service or capability gaps slow teams down?",
          validation_rule:
            "Must evaluate both product/service strengths and operational or usability gaps.",
          positive_signals: [
            "Clear business ROI / time savings",
            "Strong service responsiveness",
            "Actionable product gap detail",
          ],
          negative_signals: [
            "Major reliability or support breakdown",
            "No perceived business fit",
          ],
          isMandatory: true,
          maxPoints: 20,
          scoringRubric: {
            fullCreditCriteria:
              "Balances specific business/product strengths with clearly scoped service or feature gaps.",
            partialCreditCriteria:
              "Mentions either strengths or issues briefly without business impact.",
            zeroCreditCriteria: "No substantive evaluation.",
          },
        },
        {
          id: "mkt_q3_market_adoption",
          insight_category: "Market Landscape & Adoption Status",
          question:
            "How would you describe adoption maturity and buying demand in your market right now, and what onboarding, budget, or trust barriers prevent broader usage?",
          validation_rule:
            "Must address market demand trends and specific adoption barriers or enablers.",
          positive_signals: [
            "Expanding market demand",
            "Clear adoption drivers",
            "Specific barrier analysis",
          ],
          negative_signals: [
            "Stalled adoption with unresolved blocker",
            "Shrinking market relevance",
          ],
          isMandatory: true,
          maxPoints: 15,
          scoringRubric: {
            fullCreditCriteria:
              "Explains current market momentum, adoption stage, and concrete rollout barriers.",
            partialCreditCriteria:
              "General opinion on market mood without specific blockers.",
            zeroCreditCriteria: "No market context provided.",
          },
        },
        {
          id: "mkt_q4_competitive_edge",
          insight_category: "Competitive Edge & Differentiation",
          question:
            "Compared with top competitors in the market, what is the strongest competitive edge today—and where do competitors currently win on features, pricing, speed, or customer trust?",
          validation_rule:
            "Must compare differentiators vs. competitor advantages concretely.",
          positive_signals: [
            "Clear defensible differentiator",
            "Superior workflow/price/trust edge",
            "Honest rival comparison",
          ],
          negative_signals: [
            "Parity only / no differentiation",
            "Losing deals consistently to competitors",
          ],
          isMandatory: true,
          maxPoints: 20,
          scoringRubric: {
            fullCreditCriteria:
              "Identifies specific unique differentiators alongside concrete areas where competitors lead.",
            partialCreditCriteria:
              "Names general advantage without competitor benchmark.",
            zeroCreditCriteria: "Cannot identify competitive positioning.",
          },
        },
        {
          id: "mkt_q5_development_growth",
          insight_category: "Development Growth & Critical Gaps",
          question:
            "Over the next 6 to 18 months, what product development upgrades, new service offerings, or market expansion moves would create the biggest growth lift and close critical gaps?",
          validation_rule:
            "Must propose concrete development growth priorities or gap-closing roadmap actions.",
          positive_signals: [
            "Quantified growth lever",
            "Clear capability roadmap priority",
            "Market/segment expansion insight",
          ],
          negative_signals: [
            "No growth vision or unresolved core product defects",
          ],
          isMandatory: true,
          maxPoints: 15,
          scoringRubric: {
            fullCreditCriteria:
              "Outlines prioritized product/service development investments tied to measurable growth.",
            partialCreditCriteria:
              "Lists general wishlist items without prioritization.",
            zeroCreditCriteria: "No forward development insight.",
          },
        },
        {
          id: "mkt_q6_status_outlook",
          insight_category: "Adoption Status & Strategic Outlook",
          question:
            "Overall, what is your confidence in continuing or expanding adoption—and what single improvement would immediately shift your status from hesitant or partial to full advocacy?",
          validation_rule:
            "Must summarize current adoption outlook and identify top catalyst.",
          positive_signals: [
            "High expansion confidence",
            "Clear catalyst for full advocacy",
          ],
          negative_signals: [
            "Evaluating exit / churn risk",
          ],
          isMandatory: false,
          maxPoints: 10,
          scoringRubric: {
            fullCreditCriteria:
              "States clear status trajectory and high-leverage catalyst for full adoption.",
            partialCreditCriteria:
              "General outlook statement.",
            zeroCreditCriteria: "No outlook provided.",
          },
        },
      ],
      asr_normalization_pairs: [
        { spoken_term: "en pee es", canonical_term: "NPS" },
        { spoken_term: "see ay see", canonical_term: "CAC" },
        { spoken_term: "el tee vee", canonical_term: "LTV" },
        { spoken_term: "bee two bee", canonical_term: "B2B" },
        { spoken_term: "bee two see", canonical_term: "B2C" },
        { spoken_term: "gee tee em", canonical_term: "GTM" },
        { spoken_term: "are oh eye", canonical_term: "ROI" },
        { spoken_term: "tam", canonical_term: "TAM" },
      ],
    },
  },
  {
    id: "tpl-ai-compliance-expectation",
    useCaseType: "PRODUCT_CUSTOMER_SURVEY",
    label: "AI Compliance Platform — Customer Expectation & Fine-Tuning",
    badge: "AI Compliance UX",
    domainCategory: "Enterprise AI Compliance SaaS / Product Fine-Tuning",
    audienceType: "Compliance Officers, Risk Analysts, IT Admins & Sandbox Evaluators",
    audienceBackground:
      "Users, buyers, and evaluators of the AI Compliance Intelligence Platform (RAG Q&A with chunk citations, Compliance Sandbox, JEV 3-tier cost router, RBAC/Cost dashboards, 13 industry packs, Hybrid PII-Split Vault, and Dev/Prod Docker deployments) sharing expectations to fine-tune the platform.",
    objective:
      "Capture structured customer expectations, UI/UX workflow friction, RAG/report accuracy feedback, JEV cost-routing value, and security/deployment blockers to fine-tune AI Compliance Platform.",
    insightCategories: [
      "Customer View & Platform Expectations",
      "RAG Citations, Templates & Audit Product Fit",
      "JEV Multi-Model Routing, Cost & Competitive Edge",
      "Privacy, RBAC, Hybrid PII & Deployment Readiness",
      "Development Growth, Integrations & Feature Gaps",
      "Adoption Outlook & Fine-Tuning Priorities",
    ],
    recommendedModelId: "claude-haiku-5.5",
    piiConfig: {
      collectEmail: true,
      collectAge: true,
      collectCountry: true,
      collectPhone: false,
      collectRace: false,
      collectGender: false,
      hidePiiFromAiAndReports: true,
    },
    defaultDoc:
      "AI Compliance Intelligence Platform Fine-Tuning Brief: Evaluate real customer expectations across core platform capabilities — FastAPI + ChromaDB (nomic-embed-text) RAG Q&A with inline chunk citations and interactive threshold charts; automated Markdown/PDF/DOCX audit reports across 13 industry packs (AML/UBO, Trade Finance UCP 600/SWIFT, Banking, Healthcare HIPAA, SOC 2, MESA PDPL/DPDPA); Zero-Retention Compliance Sandbox; JEV 3-tier cost router & Admin Model Lock (Ollama local, FreeModel, Gemini, OpenAI, DeepSeek); Role-Based Cost Dashboards; Hybrid PII-Split Tokenization Vault; and Dev/Prod Docker with hardware node-locked licensing.",
    blueprint: {
      title: "AI Compliance Platform — Customer Expectation & Fine-Tuning Survey",
      agent_persona: {
        name: "Elena",
        tone: "Consultative, product-savvy, analytical, and compliance-aware",
        greeting:
          "Welcome! Thank you for helping us fine-tune the AI Compliance Platform. I will walk you through six focused questions covering your workflow expectations, RAG citation & report accuracy, JEV cost routing, security/deployment fit, and top feature priorities.",
      },
      stage_1_gatekeeper: [
        {
          id: "gk_respondent_view",
          label: "Which role or perspective best represents how you use or evaluate the AI Compliance Platform?",
          type: "select",
          options: [
            "Compliance / Legal / Audit Lead",
            "Risk / AML / Trade Finance Analyst",
            "IT / Security / Platform Admin",
            "Executive Buyer / Management",
            "Prospective Customer / Sandbox Evaluator",
          ],
          hard_stop: false,
        },
        {
          id: "gk_market_segment",
          label: "Primary Industry & Regulatory Pack Relevant to Your Team:",
          type: "select",
          options: [
            "Banking, FinTech & AML / UBO",
            "Trade Finance (UCP 600 / SWIFT MT700)",
            "Healthcare & Pharma (HIPAA)",
            "Cloud SaaS, Privacy & AI Gov (SOC 2 / GDPR)",
            "MESA Sovereignty (PDPL / DPDPA)",
            "Insurance, Legal, Energy or Defense",
          ],
          hard_stop: false,
        },
        {
          id: "gk_adoption_status",
          label: "Current Stage with the AI Compliance Platform:",
          type: "select",
          options: [
            "Active Daily / Production User",
            "Testing Local Demo or Compliance Sandbox",
            "Evaluating for Enterprise Purchase / POC",
            "IT / Security / Infrastructure Reviewer",
            "Partner / Reseller Stakeholder",
          ],
          hard_stop: false,
        },
        {
          id: "gk_growth_focus",
          label: "Top Fine-Tuning Priorities You Want Us to Improve (Select all that apply):",
          type: "multi_select",
          options: [
            "RAG Citation Accuracy & Multi-Doc Reasoning",
            "UI/UX Simplicity & Guided Onboarding",
            "Automated Audit Report Templates (PDF/DOCX/MD)",
            "Zero-Retention Compliance Sandbox Experience",
            "JEV Router Cost Control & Admin Model Lock",
            "Hybrid PII Vault, SSO/RBAC & Docker Setup",
          ],
          hard_stop: false,
        },
      ],
      insight_criteria: [
        {
          id: "comp_ft_q1_expectations",
          insight_category: "Customer View & Platform Expectations",
          question:
            "When using or reviewing the AI Compliance Platform across Document Upload, RAG Query, Reports, Compliance Sandbox, and Cost Dashboards, which expectations does it meet well today—and where does the UI or daily workflow fall short?",
          validation_rule:
            "Must identify concrete platform expectations met or missed across specific tabs, usability, or compliance workflows.",
          positive_signals: [
            "Clear UX strengths cited",
            "Specific workflow expectation benchmark",
            "Actionable UI or navigation feedback",
          ],
          negative_signals: [
            "Severe UI confusion or unworkable workflow",
            "Major mismatch vs core compliance expectations",
          ],
          isMandatory: true,
          maxPoints: 20,
          scoringRubric: {
            fullCreditCriteria:
              "Details specific tabs or tasks where expectations are met or missed with clear user impact.",
            partialCreditCriteria:
              "Gives general satisfaction or UX impression without naming specific platform workflows.",
            zeroCreditCriteria: "Vague or off-topic answer.",
          },
        },
        {
          id: "comp_ft_q2_rag_product_fit",
          insight_category: "RAG Citations, Templates & Audit Product Fit",
          question:
            "Thinking about ChromaDB RAG Q&A, inline source chunk citations, threshold charts, and generated audit reports (such as AML/UBO, Trade Finance UCP 600, HIPAA, or SOC 2): how accurate and audit-ready are the outputs, and what needs fine-tuning?",
          validation_rule:
            "Must assess RAG grounding, citation precision, or report template quality with concrete strengths or accuracy gaps.",
          positive_signals: [
            "Trust in inline chunk citations",
            "Report templates save analyst hours",
            "Specific prompt/chunking/template improvement idea",
          ],
          negative_signals: [
            "Citation mismatches or missing document context",
            "Reports unusable without heavy manual rewrite",
          ],
          isMandatory: true,
          maxPoints: 20,
          scoringRubric: {
            fullCreditCriteria:
              "Evaluates citation reliability, multi-document cross-referencing, or report formatting with clear fine-tuning guidance.",
            partialCreditCriteria:
              "Mentions general answer quality without referencing citations, industry packs, or reports.",
            zeroCreditCriteria: "No substantive product accuracy feedback.",
          },
        },
        {
          id: "comp_ft_q3_jev_competitive_edge",
          insight_category: "JEV Multi-Model Routing, Cost & Competitive Edge",
          question:
            "How well do the JEV 3-tier cost router, Admin Model Lock, and RBAC Cost Dashboards differentiate the platform against competitors—and what adjustments do you expect for model quality, Ollama local inference, or token cost transparency?",
          validation_rule:
            "Must evaluate JEV routing, model governance, or cost visibility relative to expectations or rival tools.",
          positive_signals: [
            "Strong cost-governance differentiation",
            "Values Tier 1 local vs Tier 3 reasoning split",
            "Clear suggestion on routing rules or cost attribution",
          ],
          negative_signals: [
            "Routing sends complex queries to weak models",
            "Cost metrics unclear or uncompetitive vs rivals",
          ],
          isMandatory: true,
          maxPoints: 15,
          scoringRubric: {
            fullCreditCriteria:
              "Assesses JEV tier routing accuracy, Admin Model Lock governance, and competitive value with specific tuning ideas.",
            partialCreditCriteria:
              "Notes cost savings or model choices generally without routing or competitor context.",
            zeroCreditCriteria: "Cannot evaluate cost or routing impact.",
          },
        },
        {
          id: "comp_ft_q4_security_deployment",
          insight_category: "Privacy, RBAC, Hybrid PII & Deployment Readiness",
          question:
            "Evaluating enterprise trust—Zero-Retention Compliance Sandbox, RBAC groups, Hybrid PII tokenization vault, and Docker or hardware-locked deployment: what security assurances, authentication needs (like SSO), or setup friction must be smoothed out?",
          validation_rule:
            "Must address security, privacy/PII handling, RBAC, or deployment/installation readiness.",
          positive_signals: [
            "Confidence in Sandbox or local Ollama privacy",
            "Clear deployment/SSO/Hybrid PII requirement",
            "Concrete Docker or onboarding friction noted",
          ],
          negative_signals: [
            "Blocking InfoSec concern (missing SSO/audit export)",
            "Complex installation or licensing friction",
          ],
          isMandatory: true,
          maxPoints: 15,
          scoringRubric: {
            fullCreditCriteria:
              "Identifies specific security, PII vault, RBAC, or Docker deployment expectations and any adoption blockers.",
            partialCreditCriteria:
              "Mentions general security comfort or concern without deployment specifics.",
            zeroCreditCriteria: "No security or deployment feedback provided.",
          },
        },
        {
          id: "comp_ft_q5_development_growth",
          insight_category: "Development Growth, Integrations & Feature Gaps",
          question:
            "Looking ahead 30 to 90 days, which missing product capabilities or integrations—such as SharePoint/S3 connectors, automated scheduled audits, SIEM/Jira remediation workflows, or custom rule builders—would make fine-tuning most valuable for your team?",
          validation_rule:
            "Must propose concrete feature enhancements, connectors, or UX refinements tied to operational value.",
          positive_signals: [
            "Prioritized integration/connector request",
            "Clear remediation or automation workflow need",
            "Measurable productivity or ROI lift",
          ],
          negative_signals: [
            "No clear enhancement direction",
            "Unresolved core stability defect blocking roadmap",
          ],
          isMandatory: true,
          maxPoints: 20,
          scoringRubric: {
            fullCreditCriteria:
              "Prioritizes high-impact connectors, report formats, or workflow automations with clear compliance ROI.",
            partialCreditCriteria:
              "Shares broad feature wishes without workflow impact.",
            zeroCreditCriteria: "No development or roadmap feedback.",
          },
        },
        {
          id: "comp_ft_q6_adoption_outlook",
          insight_category: "Adoption Outlook & Fine-Tuning Priorities",
          question:
            "Overall, how ready are you to standardize on or expand usage of the AI Compliance Platform—and what single fine-tuning fix would deliver the fastest win for your organization?",
          validation_rule:
            "Must summarize adoption confidence and name the highest-priority fine-tuning action.",
          positive_signals: [
            "Clear top fine-tuning catalyst",
            "Strong readiness to pilot or expand",
          ],
          negative_signals: [
            "Holding deployment until critical gap is fixed",
          ],
          isMandatory: false,
          maxPoints: 10,
          scoringRubric: {
            fullCreditCriteria:
              "States clear adoption confidence and pinpoints the #1 fine-tuning change to unlock full rollout.",
            partialCreditCriteria: "General overall impression.",
            zeroCreditCriteria: "No summary outlook provided.",
          },
        },
      ],
      asr_normalization_pairs: [
        { spoken_term: "jev", canonical_term: "JEV Router" },
        { spoken_term: "jay ee vee", canonical_term: "JEV Router" },
        { spoken_term: "rag", canonical_term: "RAG" },
        { spoken_term: "chroma", canonical_term: "ChromaDB" },
        { spoken_term: "chroma db", canonical_term: "ChromaDB" },
        { spoken_term: "ollama", canonical_term: "Ollama" },
        { spoken_term: "nomic", canonical_term: "nomic-embed-text" },
        { spoken_term: "pii", canonical_term: "PII" },
        { spoken_term: "rbac", canonical_term: "RBAC" },
        { spoken_term: "are back", canonical_term: "RBAC" },
        { spoken_term: "aml", canonical_term: "AML" },
        { spoken_term: "ubo", canonical_term: "UBO" },
        { spoken_term: "you bee oh", canonical_term: "UBO" },
        { spoken_term: "ucp 600", canonical_term: "UCP 600" },
        { spoken_term: "sock two", canonical_term: "SOC 2" },
        { spoken_term: "jee dee pee are", canonical_term: "GDPR" },
        { spoken_term: "hipaa", canonical_term: "HIPAA" },
        { spoken_term: "pdpl", canonical_term: "PDPL" },
        { spoken_term: "dpdpa", canonical_term: "DPDPA" },
        { spoken_term: "grc", canonical_term: "GRC" },
        { spoken_term: "free model", canonical_term: "FreeModel Gateway" },
        { spoken_term: "nuitka", canonical_term: "Nuitka" },
      ],
    },
  },
];
