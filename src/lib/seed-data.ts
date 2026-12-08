import { Campaign } from '@/types';

export const SEED_CAMPAIGNS: Campaign[] = [
  {
    id: 'seed-recruitment-01',
    slug: 'talent-ai-adoption-pm',
    title: 'Enterprise AI Adoption Program Manager Screening',
    domainCategory: 'Talent & Recruitment',
    screeningObjective: 'Evaluate candidate maturity in driving generative AI deployment across regulated business units, change governance, and ROI metrics.',
    agentPersona: {
      name: 'Aria (Talent Lead AI)',
      tone: 'Professional, inquisitive, objective, and encouraging',
      greeting: 'Welcome! I am Aria, the AI screening partner for the Enterprise AI Adoption team. Today I will assess your strategic approach to deploying AI, managing stakeholder change, and enforcing governance.'
    },
    targetAudienceType: 'Job Candidates',
    audienceBackgroundDetails: {
      inclusionRules: [
        'Minimum 3+ years managing technology or AI change initiatives',
        'Valid work authorization in US or Ontario (Canada)',
        'Demonstrated cross-functional governance experience with legal/compliance'
      ],
      exclusionRules: [
        'Candidates requiring immediate visa sponsorship not supported',
        'Pure individual contributors without cross-team delivery ownership'
      ],
      demographics: 'Experienced Technical Program Managers, Transformation Leads, or Enterprise AI Consultants',
      eligibilityConstraints: 'Must be available within 30-45 days and commit to hybrid/flexible hub schedule.'
    },
    gatekeeperQuestions: [
      {
        id: 'gk-work-auth',
        question: 'Do you currently hold valid work authorization in the US or Ontario, Canada without requiring sponsorship?',
        type: 'dropdown',
        options: ['Yes, fully authorized (US / Canada)', 'No, requires immediate visa sponsorship'],
        required: true,
        hardStop: {
          operator: 'equals',
          value: 'No, requires immediate visa sponsorship',
          disqualificationReason: 'This role currently requires pre-existing work authorization in the designated jurisdictions.'
        }
      },
      {
        id: 'gk-experience-years',
        question: 'How many years of experience do you possess leading enterprise AI, digital transformation, or large-scale product rollouts?',
        type: 'numeric',
        placeholder: 'e.g., 4',
        required: true,
        hardStop: {
          operator: 'less_than',
          value: 3,
          disqualificationReason: 'A minimum of 3 years of enterprise transformation/AI rollout leadership is required for this senior screening.'
        }
      },
      {
        id: 'gk-reg-domain',
        question: 'Have you previously led projects subject to corporate governance, information security, or compliance reviews?',
        type: 'boolean',
        required: true,
        hardStop: {
          operator: 'equals',
          value: false,
          disqualificationReason: 'Experience operating under regulatory, security, or enterprise compliance scrutiny is a mandatory baseline.'
        }
      }
    ],
    insightCategories: [
      'Change Management & Governance',
      'Technical Architecture Understanding',
      'Executive Stakeholder Alignment',
      'Value Metrics & ROI Tracking',
      'Risk & Guardrails Implementation'
    ],
    questions: [
      {
        id: 'rec-q1',
        category: 'Change Management & Governance',
        questionText: 'Can you describe a specific enterprise AI or digital tool you introduced to a hesitant business unit? What formal change governance or enablement structure did you establish?',
        validationRule: 'Candidate must cite a concrete tool/project, specific user reluctance issues, and an explicit governance or training mechanism utilized.',
        positiveSignals: [
          'Structured change management methodology (e.g. ADKAR, pilot champions)',
          'Clear acceptable use policy or AI council involvement',
          'Metrics-driven adoption milestones'
        ],
        negativeSignals: [
          'Vague claims without identifying the business unit or tool',
          'Lack of resistance mitigation strategy',
          'Over-reliance on top-down executive mandates without bottom-up buy-in'
        ],
        followUpHint: 'Could you clarify the specific governance model or change champion network you put in place to handle that hesitation?'
      },
      {
        id: 'rec-q2',
        category: 'Technical Architecture Understanding',
        questionText: 'How do you evaluate whether a business workflow is better solved via Retrieval-Augmented Generation (RAG), fine-tuning, or standard API automation?',
        validationRule: 'Candidate must explain trade-offs between at least two architectural approaches with respect to data freshness, cost, or hallucination risk.',
        positiveSignals: [
          'Mentions data freshness, context window limits, and latency',
          'Understands latency/cost curve of fine-tuning vs. RAG',
          'Emphasizes vector database or search index reliability'
        ],
        negativeSignals: [
          'Confuses fine-tuning with prompt engineering',
          'Fails to discuss hallucination or data privacy guardrails',
          'Treats AI as a silver bullet for every workflow'
        ],
        followUpHint: 'What specific technical trade-offs (such as latency, cost, or hallucination risk) guided that architectural decision?'
      },
      {
        id: 'rec-q3',
        category: 'Executive Stakeholder Alignment',
        questionText: 'When Legal, InfoSec, and Business Heads disagree on AI risk tolerance, how do you facilitate consensus without stalling deployment?',
        validationRule: 'Candidate must describe a structured mediation or risk-tiering approach with defined decision rights or escalation pathways.',
        positiveSignals: [
          'Risk-tiering matrix (low, medium, high blast radius)',
          'Clear steering committee or RACI framework',
          'Pragmatic red-teaming or sandbox staging'
        ],
        negativeSignals: [
          'Bypassing security or legal teams',
          'Paralysis from lack of clear decision authority',
          'Dismissive attitude towards compliance obligations'
        ],
        followUpHint: 'Could you share how you structured the decision matrix or RACI to align InfoSec and Business leaders?'
      },
      {
        id: 'rec-q4',
        category: 'Value Metrics & ROI Tracking',
        questionText: 'What quantitative KPIs or business outcomes do you track to validate that an AI program is generating tangible financial or productivity return?',
        validationRule: 'Candidate must articulate at least two distinct quantitative metrics (e.g., hours saved, cycle time reduction, gross margin uplift, error reduction rate).',
        positiveSignals: [
          'Direct financial metrics (cost takeout, revenue enablement)',
          'Productivity metrics (cycle time compression, ticket deflection rate)',
          'Measurement of user retention and active workflow completion'
        ],
        negativeSignals: [
          'Vague metrics like "satisfaction" without quantitative rigor',
          'Measuring vanity metrics only (e.g., number of prompt calls)',
          'No baseline measurement prior to launch'
        ],
        followUpHint: 'What specific baseline and quantitative formulas did you use to measure that return?'
      },
      {
        id: 'rec-q5',
        category: 'Risk & Guardrails Implementation',
        questionText: 'Walk me through how you implement guardrails against prompt injection, data leakage, and toxic model outputs in production.',
        validationRule: 'Candidate must detail specific architectural or operational controls (e.g., input sanitization, PII redaction, output evaluation, human-in-the-loop).',
        positiveSignals: [
          'Layered defense (pre-guardrail filter, model evaluation, post-sanitization)',
          'Automated PII scrubbing and zero-retention vendor agreements',
          'Continuous red-teaming and prompt vulnerability audits'
        ],
        negativeSignals: [
          'Assumes the frontier model provider handles all security natively',
          'No mention of PII or enterprise data exfiltration prevention',
          'Absence of human-in-the-loop verification for critical actions'
        ],
        followUpHint: 'Can you specify the exact input/output filters or human-in-the-loop controls applied to protect enterprise data?'
      }
    ],
    asrNormalizationMap: {
      'rag': 'RAG',
      'retrieval augmented generation': 'Retrieval-Augmented Generation (RAG)',
      'soc 2': 'SOC 2',
      'soc two': 'SOC 2',
      'gen ai': 'GenAI',
      'llm': 'LLM',
      'llms': 'LLMs',
      'roi': 'ROI',
      'kpi': 'KPI',
      'kpis': 'KPIs',
      'pii': 'PII',
      'raci': 'RACI',
      'okr': 'OKR',
      'okrs': 'OKRs',
      'adkar': 'ADKAR'
    },
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'seed-healthcare-02',
    slug: 'healthcare-adr-screen',
    title: 'Post-Therapy Pharmacovigilance & Adverse Drug Reaction Screening',
    domainCategory: 'Healthcare / ADR Screening',
    screeningObjective: 'Capture and evaluate post-treatment adverse drug events, grading symptom severity, onset latency, and concomitant medicine interactions.',
    agentPersona: {
      name: 'Dr. Clara (Clinical Safety AI)',
      tone: 'Empathetic, rigorous, calm, clinically precise, and patient-first',
      greeting: 'Hello. I am Dr. Clara from the Clinical Safety and Pharmacovigilance monitoring team. Your comfort and safety are our highest priorities. I will guide you through a gentle check-in regarding how you are feeling after your recent treatment.'
    },
    targetAudienceType: 'Patients / Clinical Subjects',
    audienceBackgroundDetails: {
      inclusionRules: [
        'Patient prescribed or receiving therapy within the last 180 days',
        'Aged 18 years or older (or legally authorized representative present)',
        'Able to report subjective symptoms and medications'
      ],
      exclusionRules: [
        'Acute life-threatening emergency requiring immediate emergency response (911)',
        'Inability to provide medical self-report or consent'
      ],
      demographics: 'Adult outpatients receiving targeted biologic, monoclonal antibody, or specialty oncology therapy',
      eligibilityConstraints: 'Non-emergency screening only. Urgent anaphylaxis or acute distress must immediately dial emergency services.'
    },
    gatekeeperQuestions: [
      {
        id: 'gk-emergency',
        question: 'Are you currently experiencing acute life-threatening emergency symptoms such as severe shortness of breath, sudden facial swelling, or chest pain?',
        type: 'boolean',
        required: true,
        hardStop: {
          operator: 'equals',
          value: true,
          disqualificationReason: 'IMMEDIATE SAFETY ALERT: For acute emergency symptoms such as chest pain or breathing distress, please dial 911 or visit the nearest emergency room immediately.'
        }
      },
      {
        id: 'gk-therapy-active',
        question: 'Did you receive or start the prescribed therapy within the past 6 months?',
        type: 'dropdown',
        options: ['Yes, within the past 6 months', 'No, more than 6 months ago', 'Never received this therapy'],
        required: true,
        hardStop: {
          operator: 'not_equals',
          value: 'Yes, within the past 6 months',
          disqualificationReason: 'This screening protocol is strictly designated for patients who received therapy within the 6-month post-treatment surveillance window.'
        }
      },
      {
        id: 'gk-age',
        question: 'Are you at least 18 years of age (or completing on behalf of an adult dependent)?',
        type: 'boolean',
        required: true,
        hardStop: {
          operator: 'equals',
          value: false,
          disqualificationReason: 'Participants must be at least 18 years of age to complete this self-guided screening.'
        }
      }
    ],
    insightCategories: [
      'Symptom Severity',
      'Onset Timeline',
      'Concomitant Medications',
      'Daily Functioning Impact',
      'Organ System Involvement'
    ],
    questions: [
      {
        id: 'med-q1',
        category: 'Symptom Severity',
        questionText: 'What specific physical or neurological symptoms have you noticed since your treatment, and how would you rate their intensity on a mild, moderate, or severe scale?',
        validationRule: 'Participant must name at least one distinct physical sensation or symptom and state its intensity level.',
        positiveSignals: [
          'Mild, transient discomfort consistent with known benign profile',
          'Symptoms resolving spontaneously without emergency intervention',
          'Clear anatomical localization'
        ],
        negativeSignals: [
          'Severe or escalating intensity (Grade 3/4)',
          'Rapidly worsening skin eruptions, blistering, or mucosal involvement',
          'Neurological deficits, syncope, or uncharacteristic confusion'
        ],
        followUpHint: 'Could you describe the exact symptom and whether it feels mild, moderate, or severe?'
      },
      {
        id: 'med-q2',
        category: 'Onset Timeline',
        questionText: 'When did these symptoms first appear relative to your last dose, and are they constant, intermittent, or getting progressively worse?',
        validationRule: 'Participant must provide an approximate time frame (e.g., hours, days, weeks) and characterize the temporal pattern (e.g., constant, intermittent, worsening).',
        positiveSignals: [
          'Clear onset timeline within expected pharmacodynamic window',
          'Intermittent or subsiding frequency',
          'Predictable pattern following administration'
        ],
        negativeSignals: [
          'Sudden acute onset within minutes of administration',
          'Progressively worsening duration without relief',
          'Delayed secondary flare after initial resolution'
        ],
        followUpHint: 'How many days or hours after your dose did the symptoms begin, and is it getting better or worse over time?'
      },
      {
        id: 'med-q3',
        category: 'Concomitant Medications',
        questionText: 'Are you currently taking any other prescription drugs, over-the-counter painkillers, herbal supplements, or antibiotics alongside your therapy?',
        validationRule: 'Participant must explicitly name other products taken, or clearly state that they take zero other medications or supplements.',
        positiveSignals: [
          'Detailed reporting of OTC and prescription drugs with dosages',
          'Verification of no CYP450 interacting substances or St. John Wort',
          'High compliance with co-prescribed prophylactic meds'
        ],
        negativeSignals: [
          'Concurrent use of known hepatotoxic, nephrotoxic, or QT-prolonging agents',
          'Unreported herbal remedies with high interaction risk',
          'Omission of prescribed protective medications'
        ],
        followUpHint: 'Please name any over-the-counter pills, supplements, or prescriptions you take, or confirm if you take none.'
      },
      {
        id: 'med-q4',
        category: 'Daily Functioning Impact',
        questionText: 'How has this affected your ability to perform everyday activities such as working, walking, preparing meals, or sleeping?',
        validationRule: 'Participant must specify whether daily routine, sleep, mobility, or work tasks have been disrupted or remain unaffected.',
        positiveSignals: [
          'Able to maintain independent activities of daily living (ADLs)',
          'Normal appetite and undisturbed sleep cycle',
          'Minimal work or mobility interference'
        ],
        negativeSignals: [
          'Inability to perform basic self-care (bathing, feeding, walking)',
          'Severe insomnia or debilitating fatigue preventing out-of-bed activity',
          'Missed work or required caregiver assistance'
        ],
        followUpHint: 'Can you mention whether this has interrupted your sleep, ability to walk, or daily work tasks?'
      },
      {
        id: 'med-q5',
        category: 'Organ System Involvement',
        questionText: 'Have you observed any systemic signs such as unexplained fever, yellowing of the eyes or skin, dark urine, unusual bruising, or persistent gastrointestinal upset?',
        validationRule: 'Participant must confirm or deny specific systemic signs (hepatic, renal, dermatologic, or hematologic indicators).',
        positiveSignals: [
          'Absence of systemic organ distress signs',
          'Normal urinary output and clear skin/sclera',
          'Vital signs stable without persistent pyrexia'
        ],
        negativeSignals: [
          'Jaundice, dark tea-colored urine, or right upper quadrant pain (hepatic)',
          'Petechiae, purpura, or spontaneous mucosal bleeding (hematologic)',
          'High fever (>101 F / 38.3 C) with rigors or severe persistent diarrhea'
        ],
        followUpHint: 'Have you noticed any fever, changes in urine color, skin yellowing, or abnormal bruising?'
      }
    ],
    asrNormalizationMap: {
      'adr': 'ADR',
      'adverse drug reaction': 'Adverse Drug Reaction (ADR)',
      'otc': 'OTC',
      'over the counter': 'Over-The-Counter (OTC)',
      'tylenol': 'Acetaminophen (Tylenol)',
      'advil': 'Ibuprofen (Advil)',
      'aleve': 'Naproxen (Aleve)',
      'ecg': 'ECG',
      'ekg': 'ECG',
      'gi': 'Gastrointestinal (GI)',
      'iv': 'Intravenous (IV)',
      'sub q': 'Subcutaneous (SubQ)',
      'bp': 'Blood Pressure',
      'mg': 'mg'
    },
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'seed-b2b-03',
    slug: 'b2b-compliance-buyer',
    title: 'Enterprise Compliance & Cloud Security Buyer Qualification',
    domainCategory: 'Customer Qualification',
    screeningObjective: 'Qualify enterprise inbound buyers across data residency, regulatory certification prerequisites, purchasing committee timeline, and budgetary fit.',
    agentPersona: {
      name: 'Marcus (Enterprise Solutions Lead)',
      tone: 'Consultative, strategic, knowledgeable, and efficient',
      greeting: 'Welcome. I am Marcus from the Enterprise Architecture & Solutions team. I will quickly benchmark your regulatory compliance profile, security boundaries, and rollout schedule to ensure tailored alignment.'
    },
    targetAudienceType: 'Enterprise Buyers',
    audienceBackgroundDetails: {
      inclusionRules: [
        'Organizations with 100+ employees or subject to SOC 2 / ISO / HIPAA / GDPR mandates',
        'Authorized decision-maker or technical influencer in Security, IT, or Engineering',
        'Active evaluation or budget window within the current fiscal year'
      ],
      exclusionRules: [
        'Pre-revenue individual hobbyists or consumer users',
        'Organizations unwilling to execute a Business Associate Agreement (BAA) or DPA where required'
      ],
      demographics: 'CISOs, VP of Engineering, Directors of InfoSec, and Compliance Officers',
      eligibilityConstraints: 'Screening aimed at enterprise tier deployments with dedicated security review cycles.'
    },
    gatekeeperQuestions: [
      {
        id: 'gk-company-size',
        question: 'What is the size of your organization in total employees?',
        type: 'dropdown',
        options: ['1 - 49 employees', '50 - 249 employees', '250 - 999 employees', '1,000+ employees'],
        required: true,
        hardStop: {
          operator: 'equals',
          value: '1 - 49 employees',
          disqualificationReason: 'Our Enterprise Compliance platform is architected for organizations with 50+ seats. For early-stage startups, our self-service developer tier is recommended.'
        }
      },
      {
        id: 'gk-budget-window',
        question: 'Do you have an active project initiative or approved budget planned within the next 12 months?',
        type: 'boolean',
        required: true,
        hardStop: {
          operator: 'equals',
          value: false,
          disqualificationReason: 'Enterprise qualification requires an active procurement evaluation within the next 12 calendar months.'
        }
      }
    ],
    insightCategories: [
      'Use-Case Fit',
      'Regulatory Readiness',
      'Budget & Purchasing Authority',
      'Implementation Timeline',
      'Vendor Risk & Security Clearance'
    ],
    questions: [
      {
        id: 'b2b-q1',
        category: 'Use-Case Fit',
        questionText: 'What primary business workload or data ingestion pipeline are you looking to protect, and what is your anticipated data volume or user concurrency?',
        validationRule: 'Buyer must describe the target application/workload and provide an estimated scale (e.g., user count, queries per second, or data volume).',
        positiveSignals: [
          'High-value data processing (financial transactions, customer PII, health telemetry)',
          'Clear architecture understanding (AWS, Azure, GCP, on-prem)',
          'Quantified throughput or seat count projections'
        ],
        negativeSignals: [
          'Unclear or speculative use case without tangible business owner',
          'Disjointed requirements with no engineering involvement',
          'Mismatched tooling expectations (e.g. looking for simple antivirus)'
        ],
        followUpHint: 'Could you give an estimate of the number of users or volume of data this solution will handle?'
      },
      {
        id: 'b2b-q2',
        category: 'Regulatory Readiness',
        questionText: 'Which regulatory frameworks—such as SOC 2 Type II, ISO 27001, HIPAA, or FedRAMP—are mandatory prerequisites for your upcoming audit or customer commitments?',
        validationRule: 'Buyer must name at least one specific regulatory compliance standard or state if they are currently pursuing one.',
        positiveSignals: [
          'Mandatory upcoming audit with strict external deadline',
          'Requires BAA (Business Associate Agreement) or Standard Contractual Clauses (SCCs)',
          'Clear understanding of shared responsibility model'
        ],
        negativeSignals: [
          'Unaware of organizational compliance obligations',
          'Conflicting regional residency requirements without technical policy',
          'No external audit commitments driving urgency'
        ],
        followUpHint: 'Are specific standards like SOC 2, HIPAA, GDPR, or ISO 27001 required for your next audit?'
      },
      {
        id: 'b2b-q3',
        category: 'Budget & Purchasing Authority',
        questionText: 'Who sits on your purchasing committee, and what capital expenditure or annual software budget range has been earmarked for this initiative?',
        validationRule: 'Buyer must identify key decision makers (e.g., CISO, CFO, VP Eng) and indicate budget readiness or procurement process.',
        positiveSignals: [
          'Dedicated budget allocated or earmarked from existing security surplus',
          'Clear decision path involving CISO and procurement',
          'Authority to sign or sponsor direct vendor contracts'
        ],
        negativeSignals: [
          'No budget identified; purely speculative research without sponsor',
          'Extended 9+ month procurement review without executive sponsor',
          'Unrealistic pricing expectations ($100/mo expectation for enterprise SLA)'
        ],
        followUpHint: 'Who is the executive sponsor on the purchasing committee, and is a budget already allocated?'
      },
      {
        id: 'b2b-q4',
        category: 'Implementation Timeline',
        questionText: 'What is your target go-live date, and what is the critical milestone that makes this date non-negotiable?',
        validationRule: 'Buyer must specify a target timeframe (e.g., Q2, 90 days, end of year) and explain the business driver behind the schedule.',
        positiveSignals: [
          'Urgent business trigger (e.g. signed customer deal pending SOC 2, audit date in 90 days)',
          'Realistic deployment window (60-120 days)',
          'Dedicated engineering lead assigned to pilot'
        ],
        negativeSignals: [
          'Indefinite timeline ("maybe sometime next year")',
          'Impossibly tight deadline (go-live in 48 hours for complex enterprise rollout)',
          'No assigned engineer or project manager'
        ],
        followUpHint: 'What month or quarter is your target deployment, and is there an audit or contract driving that deadline?'
      },
      {
        id: 'b2b-q5',
        category: 'Vendor Risk & Security Clearance',
        questionText: 'What does your vendor security assessment entail (e.g., custom CAIQ/SIG questionnaire, penetration test review, SSO/SCIM enforcement)?',
        validationRule: 'Buyer must mention at least one vendor risk requirement (e.g., SSO/SAML, pen test report, SOC 2 report, data residency).',
        positiveSignals: [
          'Standardized SIG / CAIQ questionnaire ready for review',
          'Clear SSO (Okta/Entra ID) and SCIM provisioning requirements',
          'Predictable InfoSec review SLA (typically 2-3 weeks)'
        ],
        negativeSignals: [
          'Requirement for on-premise source code escrow without justification',
          'Demands for uncapped liability on standard terms',
          'Undefined security review process that causes indefinite sales cycle delays'
        ],
        followUpHint: 'Do you require a standard SOC 2 report, CAIQ questionnaire, or SSO/SCIM integration for clearance?'
      }
    ],
    asrNormalizationMap: {
      'soc 2': 'SOC 2 Type II',
      'soc two': 'SOC 2 Type II',
      'hipaa': 'HIPAA',
      'gdpr': 'GDPR',
      'iso': 'ISO 27001',
      'iso 27001': 'ISO 27001',
      'fedramp': 'FedRAMP',
      'baa': 'BAA',
      'sso': 'SSO',
      'saml': 'SAML',
      'scim': 'SCIM',
      'okta': 'Okta',
      'ciso': 'CISO',
      'poc': 'POC',
      'sla': 'SLA'
    },
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'seed-market-strategy-04',
    slug: 'market-competitive-strategy-survey',
    title: 'Market, Customer View & Competitive Strategy Survey',
    domainCategory: 'Market Research, Product & Competitive Strategy',
    useCaseType: 'PRODUCT_CUSTOMER_SURVEY',
    allowedModalities: 'BOTH',
    defaultModality: 'VOICE',
    screeningObjective:
      'Capture customer views, expectations, product/service fit, market adoption status, competitive edge, and development growth gaps segmented by age cohort and market region.',
    agentPersona: {
      name: 'Elena (Market & Strategy AI)',
      tone: 'Consultative, incisive, and analytical',
      greeting:
        'Welcome! Thank you for sharing your perspective. We will explore your view and your customers\' expectations across product/service value, market adoption, competitive edge, and development growth.'
    },
    targetAudienceType: 'Customers, Business Buyers & Market Stakeholders',
    audienceBackgroundDetails: {
      inclusionRules: [
        'Active customers, business stakeholders, evaluators, or industry partners',
        'Able to evaluate product/service expectations, competitive alternatives, and adoption gaps'
      ],
      exclusionRules: [],
      demographics: 'Cross-segment market respondents across age cohorts and regional markets',
      eligibilityConstraints: 'Optional PII masking preserves respondent privacy while capturing age cohort & market region insights.'
    },
    piiConfig: {
      collectEmail: true,
      collectAge: true,
      collectCountry: true,
      collectPhone: true,
      collectRace: true,
      collectGender: true,
      hidePiiFromAiAndReports: true
    },
    gatekeeperQuestions: [
      {
        id: 'gk_respondent_view',
        question: 'Which perspective best represents your viewpoint in this survey?',
        type: 'dropdown',
        options: [
          'Active Customer / End User',
          'Business Owner / Executive Buyer',
          'Product / Service Team Lead',
          'Prospective Customer / Evaluator',
          'Partner / Market Analyst'
        ],
        required: true
      },
      {
        id: 'gk_market_segment',
        question: 'Primary Market Sector or Industry Segment:',
        type: 'dropdown',
        options: [
          'B2B SaaS / Technology',
          'Consumer / Retail & E-Commerce',
          'Financial Services / FinTech',
          'Healthcare & Wellness',
          'Professional & Enterprise Services',
          'Manufacturing & Logistics'
        ],
        required: true
      },
      {
        id: 'gk_adoption_status',
        question: 'Current Product / Service Adoption Status:',
        type: 'dropdown',
        options: [
          'Full Production Adoption',
          'Partial Rollout / Pilot Phase',
          'Evaluating / Trialing Options',
          'Using a Competitor Solution',
          'On Hold / Not Yet Adopted'
        ],
        required: true
      },
      {
        id: 'gk_growth_focus',
        question: 'Top Priorities for Business & Product Growth (Select all that apply):',
        type: 'multi_select',
        options: [
          'Customer Experience & Service',
          'Product Features & Innovation',
          'Competitive Pricing & ROI',
          'Market Expansion & Reach',
          'Workflow Speed & Integrations',
          'Reliability & Support SLA'
        ],
        required: true
      }
    ],
    insightCategories: [
      'Customer View & Expectations',
      'Business, Product & Service Fit',
      'Market Landscape & Adoption Status',
      'Competitive Edge & Differentiation',
      'Development Growth & Critical Gaps'
    ],
    questions: [
      {
        id: 'mkt_q1_customer_view',
        category: 'Customer View & Expectations',
        questionText:
          'From your viewpoint and your customers\' perspective, what are the must-have expectations for a product or service in this space, and where do experiences fail to meet expectations?',
        validationRule: 'Respondent must describe explicit customer expectations and at least one experience strength or expectation gap.',
        isMandatory: true,
        maxPoints: 20,
        positiveSignals: ['Clear customer expectation benchmarks', 'Observable outcome metrics', 'Specific expectation vs reality contrast'],
        negativeSignals: ['Severe unaddressed expectation mismatch', 'Zero visibility into customer needs'],
        followUpHint: 'Could you share a specific customer expectation that is consistently met or missed today?'
      },
      {
        id: 'mkt_q2_product_service',
        category: 'Business, Product & Service Fit',
        questionText:
          'Looking at core business value, product capabilities, and ongoing service quality: which strengths drive adoption today, and which service or capability gaps slow teams down?',
        validationRule: 'Respondent must evaluate both product/service strengths and operational or usability gaps.',
        isMandatory: true,
        maxPoints: 20,
        positiveSignals: ['Clear business ROI / time savings', 'Strong service responsiveness', 'Actionable product gap detail'],
        negativeSignals: ['Major reliability or support breakdown', 'No perceived business fit'],
        followUpHint: 'Which specific product feature or service interaction creates the biggest friction or value?'
      },
      {
        id: 'mkt_q3_market_adoption',
        category: 'Market Landscape & Adoption Status',
        questionText:
          'How would you describe adoption maturity and buying demand in your market right now, and what onboarding, budget, or trust barriers prevent broader usage?',
        validationRule: 'Respondent must address market demand trends and specific adoption barriers or enablers.',
        isMandatory: true,
        maxPoints: 15,
        positiveSignals: ['Expanding market demand', 'Clear adoption drivers', 'Specific barrier analysis'],
        negativeSignals: ['Stalled adoption with unresolved blocker', 'Shrinking market relevance'],
        followUpHint: 'What single market barrier most delays full adoption for new customers?'
      },
      {
        id: 'mkt_q4_competitive_edge',
        category: 'Competitive Edge & Differentiation',
        questionText:
          'Compared with top competitors in the market, what is the strongest competitive edge today—and where do competitors currently win on features, pricing, speed, or customer trust?',
        validationRule: 'Respondent must compare differentiators vs. competitor advantages concretely.',
        isMandatory: true,
        maxPoints: 20,
        positiveSignals: ['Clear defensible differentiator', 'Superior workflow/price/trust edge', 'Honest rival comparison'],
        negativeSignals: ['Parity only / no differentiation', 'Losing deals consistently to competitors'],
        followUpHint: 'Which competitor capability or pricing model creates the toughest comparison?'
      },
      {
        id: 'mkt_q5_development_growth',
        category: 'Development Growth & Critical Gaps',
        questionText:
          'Over the next 6 to 18 months, what product development upgrades, new service offerings, or market expansion moves would create the biggest growth lift and close critical gaps?',
        validationRule: 'Respondent must propose concrete development growth priorities or gap-closing roadmap actions.',
        isMandatory: true,
        maxPoints: 15,
        positiveSignals: ['Quantified growth lever', 'Clear capability roadmap priority', 'Market/segment expansion insight'],
        negativeSignals: ['No growth vision or unresolved core product defects'],
        followUpHint: 'Which roadmap feature or market expansion move would generate the fastest growth?'
      },
      {
        id: 'mkt_q6_status_outlook',
        category: 'Adoption Status & Strategic Outlook',
        questionText:
          'Overall, what is your confidence in continuing or expanding adoption—and what single improvement would immediately shift your status from hesitant or partial to full advocacy?',
        validationRule: 'Respondent must summarize current adoption outlook and identify top catalyst.',
        isMandatory: false,
        maxPoints: 10,
        positiveSignals: ['High expansion confidence', 'Clear catalyst for full advocacy'],
        negativeSignals: ['Evaluating exit / churn risk'],
        followUpHint: 'What single change would give you full confidence to expand or advocate?'
      }
    ],
    asrNormalizationMap: {
      'en pee es': 'NPS',
      'see ay see': 'CAC',
      'el tee vee': 'LTV',
      'bee two bee': 'B2B',
      'bee two see': 'B2C',
      'gee tee em': 'GTM',
      'are oh eye': 'ROI',
      'tam': 'TAM'
    },
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'seed-ai-compliance-05',
    slug: 'ai-compliance-customer-expectation',
    title: 'AI Compliance Platform — Customer Expectation & Fine-Tuning Survey',
    domainCategory: 'Enterprise AI Compliance SaaS / Product Fine-Tuning',
    useCaseType: 'PRODUCT_CUSTOMER_SURVEY',
    allowedModalities: 'BOTH',
    defaultModality: 'VOICE',
    screeningObjective:
      'Capture customer expectations, UI/UX friction, RAG citation & report accuracy feedback, JEV cost-routing value, and security/deployment blockers to fine-tune the AI Compliance Platform.',
    agentPersona: {
      name: 'Elena (Compliance Product Strategy AI)',
      tone: 'Consultative, product-savvy, analytical, and compliance-aware',
      greeting:
        'Welcome! Thank you for helping us fine-tune the AI Compliance Platform. I will walk you through six focused questions covering your workflow expectations, RAG citation & report accuracy, JEV cost routing, security/deployment fit, and top feature priorities.'
    },
    targetAudienceType: 'Compliance Officers, Risk Analysts, IT Admins & Sandbox Evaluators',
    audienceBackgroundDetails: {
      inclusionRules: [
        'Active users, enterprise evaluators, IT/security reviewers, or compliance stakeholders using AI Compliance Platform',
        'Able to assess RAG Q&A, report templates, Compliance Sandbox, JEV cost router, RBAC, or deployment readiness'
      ],
      exclusionRules: [],
      demographics: 'Compliance, Legal, AML/Trade Finance, IT/InfoSec, and Executive stakeholders across regulated industries',
      eligibilityConstraints: 'Optional PII masking protects respondent identity while capturing industry sector and deployment insights.'
    },
    piiConfig: {
      collectEmail: true,
      collectAge: true,
      collectCountry: true,
      collectPhone: false,
      collectRace: false,
      collectGender: false,
      hidePiiFromAiAndReports: true
    },
    gatekeeperQuestions: [
      {
        id: 'gk_respondent_view',
        question: 'Which role or perspective best represents how you use or evaluate the AI Compliance Platform?',
        type: 'dropdown',
        options: [
          'Compliance / Legal / Audit Lead',
          'Risk / AML / Trade Finance Analyst',
          'IT / Security / Platform Admin',
          'Executive Buyer / Management',
          'Prospective Customer / Sandbox Evaluator'
        ],
        required: true
      },
      {
        id: 'gk_market_segment',
        question: 'Primary Industry & Regulatory Pack Relevant to Your Team:',
        type: 'dropdown',
        options: [
          'Banking, FinTech & AML / UBO',
          'Trade Finance (UCP 600 / SWIFT MT700)',
          'Healthcare & Pharma (HIPAA)',
          'Cloud SaaS, Privacy & AI Gov (SOC 2 / GDPR)',
          'MESA Sovereignty (PDPL / DPDPA)',
          'Insurance, Legal, Energy or Defense'
        ],
        required: true
      },
      {
        id: 'gk_adoption_status',
        question: 'Current Stage with the AI Compliance Platform:',
        type: 'dropdown',
        options: [
          'Active Daily / Production User',
          'Testing Local Demo or Compliance Sandbox',
          'Evaluating for Enterprise Purchase / POC',
          'IT / Security / Infrastructure Reviewer',
          'Partner / Reseller Stakeholder'
        ],
        required: true
      },
      {
        id: 'gk_growth_focus',
        question: 'Top Fine-Tuning Priorities You Want Us to Improve (Select all that apply):',
        type: 'multi_select',
        options: [
          'RAG Citation Accuracy & Multi-Doc Reasoning',
          'UI/UX Simplicity & Guided Onboarding',
          'Automated Audit Report Templates (PDF/DOCX/MD)',
          'Zero-Retention Compliance Sandbox Experience',
          'JEV Router Cost Control & Admin Model Lock',
          'Hybrid PII Vault, SSO/RBAC & Docker Setup'
        ],
        required: true
      }
    ],
    insightCategories: [
      'Customer View & Platform Expectations',
      'RAG Citations, Templates & Audit Product Fit',
      'JEV Multi-Model Routing, Cost & Competitive Edge',
      'Privacy, RBAC, Hybrid PII & Deployment Readiness',
      'Development Growth, Integrations & Feature Gaps',
      'Adoption Outlook & Fine-Tuning Priorities'
    ],
    questions: [
      {
        id: 'comp_ft_q1_expectations',
        category: 'Customer View & Platform Expectations',
        questionText:
          'When using or reviewing the AI Compliance Platform across Document Upload, RAG Query, Reports, Compliance Sandbox, and Cost Dashboards, which expectations does it meet well today—and where does the UI or daily workflow fall short?',
        validationRule:
          'Respondent must identify concrete platform expectations met or missed across specific tabs, usability, or compliance workflows.',
        isMandatory: true,
        maxPoints: 20,
        positiveSignals: [
          'Clear UX strengths cited',
          'Specific workflow expectation benchmark',
          'Actionable UI or navigation feedback'
        ],
        negativeSignals: [
          'Severe UI confusion or unworkable workflow',
          'Major mismatch vs core compliance expectations'
        ],
        followUpHint: 'Which specific screen or workflow (Documents, Query, Reports, Sandbox, or Cost Dashboard) fell closest to or furthest from your expectations?'
      },
      {
        id: 'comp_ft_q2_rag_product_fit',
        category: 'RAG Citations, Templates & Audit Product Fit',
        questionText:
          'Thinking about ChromaDB RAG Q&A, inline source chunk citations, threshold charts, and generated audit reports (such as AML/UBO, Trade Finance UCP 600, HIPAA, or SOC 2): how accurate and audit-ready are the outputs, and what needs fine-tuning?',
        validationRule:
          'Respondent must assess RAG grounding, citation precision, or report template quality with concrete strengths or accuracy gaps.',
        isMandatory: true,
        maxPoints: 20,
        positiveSignals: [
          'Trust in inline chunk citations',
          'Report templates save analyst hours',
          'Specific prompt/chunking/template improvement idea'
        ],
        negativeSignals: [
          'Citation mismatches or missing document context',
          'Reports unusable without heavy manual rewrite'
        ],
        followUpHint: 'Did inline chunk citations and Markdown/PDF/DOCX audit templates cover the regulatory detail your reviewers require?'
      },
      {
        id: 'comp_ft_q3_jev_competitive_edge',
        category: 'JEV Multi-Model Routing, Cost & Competitive Edge',
        questionText:
          'How well do the JEV 3-tier cost router, Admin Model Lock, and RBAC Cost Dashboards differentiate the platform against competitors—and what adjustments do you expect for model quality, Ollama local inference, or token cost transparency?',
        validationRule:
          'Respondent must evaluate JEV routing, model governance, or cost visibility relative to expectations or rival tools.',
        isMandatory: true,
        maxPoints: 15,
        positiveSignals: [
          'Strong cost-governance differentiation',
          'Values Tier 1 local vs Tier 3 reasoning split',
          'Clear suggestion on routing rules or cost attribution'
        ],
        negativeSignals: [
          'Routing sends complex queries to weak models',
          'Cost metrics unclear or uncompetitive vs rivals'
        ],
        followUpHint: 'How did the balance between local Ollama zero-cost routing and cloud Tier 2/3 models match your accuracy and budget goals?'
      },
      {
        id: 'comp_ft_q4_security_deployment',
        category: 'Privacy, RBAC, Hybrid PII & Deployment Readiness',
        questionText:
          'Evaluating enterprise trust—Zero-Retention Compliance Sandbox, RBAC groups, Hybrid PII tokenization vault, and Docker or hardware-locked deployment: what security assurances, authentication needs (like SSO), or setup friction must be smoothed out?',
        validationRule:
          'Respondent must address security, privacy/PII handling, RBAC, or deployment/installation readiness.',
        isMandatory: true,
        maxPoints: 15,
        positiveSignals: [
          'Confidence in Sandbox or local Ollama privacy',
          'Clear deployment/SSO/Hybrid PII requirement',
          'Concrete Docker or onboarding friction noted'
        ],
        negativeSignals: [
          'Blocking InfoSec concern (missing SSO/audit export)',
          'Complex installation or licensing friction'
        ],
        followUpHint: 'What single security control, SSO integration, or Docker setup improvement would make InfoSec approval faster?'
      },
      {
        id: 'comp_ft_q5_development_growth',
        category: 'Development Growth, Integrations & Feature Gaps',
        questionText:
          'Looking ahead 30 to 90 days, which missing product capabilities or integrations—such as SharePoint/S3 connectors, automated scheduled audits, SIEM/Jira remediation workflows, or custom rule builders—would make fine-tuning most valuable for your team?',
        validationRule:
          'Respondent must propose concrete feature enhancements, connectors, or UX refinements tied to operational value.',
        isMandatory: true,
        maxPoints: 20,
        positiveSignals: [
          'Prioritized integration/connector request',
          'Clear remediation or automation workflow need',
          'Measurable productivity or ROI lift'
        ],
        negativeSignals: [
          'No clear enhancement direction',
          'Unresolved core stability defect blocking roadmap'
        ],
        followUpHint: 'Which single connector or automation feature would save your compliance analysts the most hours each week?'
      },
      {
        id: 'comp_ft_q6_adoption_outlook',
        category: 'Adoption Outlook & Fine-Tuning Priorities',
        questionText:
          'Overall, how ready are you to standardize on or expand usage of the AI Compliance Platform—and what single fine-tuning fix would deliver the fastest win for your organization?',
        validationRule:
          'Respondent must summarize adoption confidence and name the highest-priority fine-tuning action.',
        isMandatory: false,
        maxPoints: 10,
        positiveSignals: [
          'Clear top fine-tuning catalyst',
          'Strong readiness to pilot or expand'
        ],
        negativeSignals: [
          'Holding deployment until critical gap is fixed'
        ],
        followUpHint: 'If we could ship one fine-tuning fix this month, which change would give you full confidence to expand usage?'
      }
    ],
    asrNormalizationMap: {
      'jev': 'JEV Router',
      'jay ee vee': 'JEV Router',
      'rag': 'RAG',
      'chroma': 'ChromaDB',
      'chroma db': 'ChromaDB',
      'ollama': 'Ollama',
      'nomic': 'nomic-embed-text',
      'pii': 'PII',
      'rbac': 'RBAC',
      'are back': 'RBAC',
      'aml': 'AML',
      'ubo': 'UBO',
      'you bee oh': 'UBO',
      'ucp 600': 'UCP 600',
      'sock two': 'SOC 2',
      'soc 2': 'SOC 2',
      'gdpr': 'GDPR',
      'hipaa': 'HIPAA',
      'pdpl': 'PDPL',
      'dpdpa': 'DPDPA',
      'grc': 'GRC',
      'free model': 'FreeModel Gateway',
      'nuitka': 'Nuitka'
    },
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];
