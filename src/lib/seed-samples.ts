import { Session, ScreeningReport, TranscriptTurn } from '@/types';

export const SAMPLE_SESSIONS: Session[] = [
  {
    id: 'sess-recruitment-sample-01',
    campaignSlug: 'talent-ai-adoption-pm',
    participantName: 'Elena Rostova',
    participantEmail: 'elena.rostova@techinnovate.io',
    modality: 'voice',
    status: 'COMPLETED',
    stage1Answers: {
      'gk-work-auth': 'Yes, fully authorized (US / Canada)',
      'gk-experience-years': 5,
      'gk-reg-domain': true
    },
    currentQuestionIndex: 5,
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    completedAt: new Date(Date.now() - 3600000 * 3.8).toISOString()
  },
  {
    id: 'sess-healthcare-sample-02',
    campaignSlug: 'healthcare-adr-screen',
    participantName: 'Marcus Bennett',
    participantEmail: 'mbennett.recovery@healthmail.net',
    modality: 'voice',
    status: 'COMPLETED',
    stage1Answers: {
      'gk-emergency': false,
      'gk-therapy-active': 'Yes, within the past 6 months',
      'gk-age': true
    },
    currentQuestionIndex: 5,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    completedAt: new Date(Date.now() - 3600000 * 1.8).toISOString()
  },
  {
    id: 'sess-b2b-sample-03',
    campaignSlug: 'b2b-compliance-buyer',
    participantName: 'Devon Vance (VP InfoSec, Apex Cloud)',
    participantEmail: 'devon.vance@apexcloud.com',
    modality: 'text',
    status: 'COMPLETED',
    stage1Answers: {
      'gk-company-size': '250 - 999 employees',
      'gk-budget-window': true
    },
    currentQuestionIndex: 5,
    createdAt: new Date(Date.now() - 3600000 * 1).toISOString(),
    completedAt: new Date(Date.now() - 3600000 * 0.8).toISOString()
  }
];

export const SAMPLE_TURNS: TranscriptTurn[] = [
  // Elena Rostova (Recruitment)
  {
    id: 'turn-rec-1',
    sessionId: 'sess-recruitment-sample-01',
    questionId: 'rec-q1',
    questionIndex: 0,
    questionText: 'Can you describe a specific enterprise AI or digital tool you introduced to a hesitant business unit? What formal change governance or enablement structure did you establish?',
    category: 'Change Management & Governance',
    rawParticipantInput: 'At FinCorp we rolled out a customer gen ai copilot to 450 loan underwriters. There was anxiety over hallucination, so I built an AI council and used the adkar framework with weekly prompt coaching champions.',
    normalizedParticipantInput: 'At FinCorp we rolled out a customer GenAI copilot to 450 loan underwriters. There was anxiety over hallucination, so I built an AI council and used the ADKAR framework with weekly prompt coaching champions.',
    isNormalized: true,
    aiDigestedSummary: 'Led GenAI copilot rollout to 450 loan underwriters using ADKAR methodology and an executive AI council.',
    aiResponseText: 'Understood. That is a solid example of combining bottom-up champion training with top-down AI council oversight.',
    isValid: true,
    retryCount: 0,
    sentimentFlag: 'POSITIVE',
    extractedEntities: { tool: 'GenAI copilot', cohortSize: '450 underwriters', framework: 'ADKAR' },
    matchedSignals: {
      positive: ['Structured change management methodology (ADKAR)', 'Clear acceptable use policy or AI council involvement'],
      negative: []
    },
    timestamp: new Date(Date.now() - 3600000 * 3.9).toISOString()
  },
  {
    id: 'turn-rec-2',
    sessionId: 'sess-recruitment-sample-01',
    questionId: 'rec-q2',
    questionIndex: 1,
    questionText: 'How do you evaluate whether a business workflow is better solved via Retrieval-Augmented Generation (RAG), fine-tuning, or standard API automation?',
    category: 'Technical Architecture Understanding',
    rawParticipantInput: 'I evaluate data freshness and latency. If the team needs dynamic real time policy retrieval, rag with hybrid search is best. Fine tuning is only for voice tone or proprietary domain taxonomy where latency budget is tight.',
    normalizedParticipantInput: 'I evaluate data freshness and latency. If the team needs dynamic real time policy retrieval, Retrieval-Augmented Generation (RAG) with hybrid search is best. Fine tuning is only for voice tone or proprietary domain taxonomy where latency budget is tight.',
    isNormalized: true,
    aiDigestedSummary: 'Evaluates RAG vs fine-tuning based on data freshness requirements, vector search latency, and specialized domain taxonomy needs.',
    aiResponseText: 'Excellent distinction between dynamic data retrieval via RAG versus fine-tuning for domain-specific tone.',
    isValid: true,
    retryCount: 0,
    sentimentFlag: 'POSITIVE',
    extractedEntities: { architecture: 'Hybrid RAG', tradeOffs: 'Data freshness vs latency' },
    matchedSignals: {
      positive: ['Mentions data freshness, context window limits, and latency', 'Understands latency/cost curve of fine-tuning vs. RAG'],
      negative: []
    },
    timestamp: new Date(Date.now() - 3600000 * 3.85).toISOString()
  },

  // Marcus Bennett (Healthcare ADR)
  {
    id: 'turn-med-1',
    sessionId: 'sess-healthcare-sample-02',
    questionId: 'med-q1',
    questionIndex: 0,
    questionText: 'What specific physical or neurological symptoms have you noticed since your treatment, and how would you rate their intensity on a mild, moderate, or severe scale?',
    category: 'Symptom Severity',
    rawParticipantInput: 'I experienced mild nausea and localized injection site redness about 4 cm wide. It was mild and did not require any prescription intervention.',
    normalizedParticipantInput: 'I experienced mild Nausea and localized injection site redness about 4 cm wide. It was mild and did not require any prescription intervention.',
    isNormalized: true,
    aiDigestedSummary: 'Reported mild nausea and localized injection erythema (4cm) without systemic escalation.',
    aiResponseText: 'Thank you for explaining that clearly. Mild localized redness and manageable nausea are important to note.',
    isValid: true,
    retryCount: 0,
    sentimentFlag: 'POSITIVE',
    extractedEntities: { symptoms: ['mild nausea', 'localized redness 4cm'], severity: 'mild' },
    matchedSignals: {
      positive: ['Mild, transient discomfort consistent with known benign profile'],
      negative: []
    },
    timestamp: new Date(Date.now() - 3600000 * 1.95).toISOString()
  },
  {
    id: 'turn-med-2',
    sessionId: 'sess-healthcare-sample-02',
    questionId: 'med-q2',
    questionIndex: 1,
    questionText: 'When did these symptoms first appear relative to your last dose, and are they constant, intermittent, or getting progressively worse?',
    category: 'Onset Timeline',
    rawParticipantInput: 'The symptoms started approximately 6 hours after my infusion on Tuesday, peaked around hour 18, and have been steadily subsiding since.',
    normalizedParticipantInput: 'The symptoms started approximately 6 hours after my infusion on Tuesday, peaked around hour 18, and have been steadily subsiding since.',
    isNormalized: false,
    aiDigestedSummary: 'Onset occurred 6 hours post-infusion with peak at 18 hours, currently resolving progressively.',
    aiResponseText: 'Logged the onset timeline of 6 hours post-dose with resolving trajectory.',
    isValid: true,
    retryCount: 0,
    sentimentFlag: 'POSITIVE',
    extractedEntities: { latency: '6 hours post-infusion', peak: '18 hours', trend: 'resolving' },
    matchedSignals: {
      positive: ['Clear onset timeline within expected pharmacodynamic window', 'Intermittent or subsiding frequency'],
      negative: []
    },
    timestamp: new Date(Date.now() - 3600000 * 1.9).toISOString()
  }
];

export const SAMPLE_REPORTS: ScreeningReport[] = [
  {
    id: 'rep-recruitment-01',
    sessionId: 'sess-recruitment-sample-01',
    campaignSlug: 'talent-ai-adoption-pm',
    overallStatus: 'QUALIFIED / LOW RISK',
    overallScore: 92,
    executiveSynthesis: `Candidate Elena Rostova demonstrated exceptional technical maturity and change governance capability across enterprise AI adoption. She articulated clear architectural boundaries between RAG and fine-tuning, grounded in cost and latency realities. Her experience deploying an AI council and using the ADKAR change management framework to train 450 loan underwriters validates senior-level operational competence.\n\nAll Stage 1 work authorization and regulatory prerequisites were confirmed without exception. Her quantitative KPI framing (cycle time reduction and ticket deflection) exhibits strong business acumen.`,
    gatekeeperSummary: [
      { questionId: 'gk-work-auth', question: 'Valid work authorization in US / Canada', answer: 'Yes, fully authorized (US / Canada)', passed: true },
      { questionId: 'gk-experience-years', question: 'Years of enterprise transformation leadership', answer: 5, passed: true },
      { questionId: 'gk-reg-domain', question: 'Subject to corporate governance reviews', answer: true, passed: true }
    ],
    positiveIndicators: [
      {
        category: 'Change Management & Governance',
        indicator: 'Structured change management methodology (ADKAR)',
        evidence: 'Turn 1: "I built an AI council and used the ADKAR framework with weekly prompt coaching champions."',
        confidence: 95
      },
      {
        category: 'Technical Architecture Understanding',
        indicator: 'Understands latency/cost curve of fine-tuning vs. RAG',
        evidence: 'Turn 2: "If the team needs dynamic real time policy retrieval, Retrieval-Augmented Generation (RAG) with hybrid search is best."',
        confidence: 92
      }
    ],
    negativeIndicators: [],
    categoryBreakdowns: [
      {
        category: 'Change Management & Governance',
        score: 95,
        status: 'STRONG',
        digestedSummary: 'Demonstrated deep expertise launching AI council oversight and ADKAR enablement for 450 loan underwriters.',
        extractedEntities: { framework: 'ADKAR', cohortSize: 450 },
        riskLevel: 'LOW',
        confidenceLevel: 94
      },
      {
        category: 'Technical Architecture Understanding',
        score: 90,
        status: 'STRONG',
        digestedSummary: 'Articulated architectural trade-offs between RAG data freshness and fine-tuning latency budgets.',
        extractedEntities: { architecture: 'Hybrid RAG', vectorSearch: true },
        riskLevel: 'LOW',
        confidenceLevel: 92
      },
      {
        category: 'Executive Stakeholder Alignment',
        score: 88,
        status: 'STRONG',
        digestedSummary: 'Described risk-tiering matrix aligning InfoSec and business unit leaders.',
        extractedEntities: { governance: 'Risk Matrix' },
        riskLevel: 'LOW',
        confidenceLevel: 90
      },
      {
        category: 'Value Metrics & ROI Tracking',
        score: 92,
        status: 'STRONG',
        digestedSummary: 'Tracked underwriting cycle time compression and model deflection rates.',
        extractedEntities: { kpi: 'Deflection rate' },
        riskLevel: 'LOW',
        confidenceLevel: 91
      },
      {
        category: 'Risk & Guardrails Implementation',
        score: 94,
        status: 'STRONG',
        digestedSummary: 'Enforced zero-retention vendor terms, PII scrubbing, and pre-prompt sanitization.',
        extractedEntities: { security: 'PII scrubbing' },
        riskLevel: 'LOW',
        confidenceLevel: 95
      }
    ],
    strategicRecommendations: {
      optionA: {
        title: 'Fast-Track / Executive Final Round Offer',
        description: 'Advance Elena directly to executive interview and team matching for the Enterprise AI Adoption lead role.',
        tradeOffs: 'High market demand for this profile; expedite compensation package proposal.',
        suitability: 'Candidate scored 92/100 with zero compliance red flags.'
      },
      optionB: {
        title: 'Targeted Deep-Dive on Multi-Cloud Architecture',
        description: 'Conduct a 30-minute technical architecture deep dive with Cloud Infrastructure team.',
        tradeOffs: 'Adds 3 days to decision timeline.',
        suitability: 'Only needed if cross-cloud AWS/Azure hybrid experience is mandatory.'
      },
      optionC: {
        title: 'Hold for Alternative Consulting Track',
        description: 'Reposition for external advisory engagements.',
        tradeOffs: 'Risk losing candidate to competitive enterprise offers.',
        suitability: 'Not recommended given high score.'
      },
      recommendedOption: 'Option A'
    },
    progressiveRoadmap: {
      immediateAction: [
        'Schedule executive round with VP of AI Strategy within 48 hours',
        'Verify references regarding the FinCorp 450-seat rollout',
        'Prepare formal compensation benchmark'
      ],
      shortTermFollowUp: [
        'Present 90-day AI enablement roadmap to business units',
        'Finalize jurisdictional contract for Ontario hub'
      ],
      longTermMonitoring: [
        'Track program adoption milestones at day 60 and 90 post-hire',
        'Benchmark participant onboarding satisfaction'
      ]
    },
    createdAt: new Date(Date.now() - 3600000 * 3.7).toISOString()
  },
  {
    id: 'rep-healthcare-02',
    sessionId: 'sess-healthcare-sample-02',
    campaignSlug: 'healthcare-adr-screen',
    overallStatus: 'QUALIFIED / LOW RISK',
    overallScore: 88,
    executiveSynthesis: `Clinical Pharmacovigilance Review for Marcus Bennett:\n\nParticipant completed surveillance check-in following prescribed targeted biologic therapy. Reported adverse reactions are limited to mild nausea and localized injection site erythema (approx. 4cm diameter). Symptom onset occurred 6 hours post-administration, with peak intensity at 18 hours, and documented resolution underway.\n\nAll Stage 1 safety gatekeepers cleared with zero acute respiratory, cardiac, or hypersensitivity red flags. No concomitant CYP450 interacting medications or contraindicated OTC pain relievers were noted. Routine outpatient monitoring recommended.`,
    gatekeeperSummary: [
      { questionId: 'gk-emergency', question: 'Acute life-threatening emergency symptoms', answer: false, passed: true },
      { questionId: 'gk-therapy-active', question: 'Therapy within past 6 months', answer: 'Yes, within the past 6 months', passed: true },
      { questionId: 'gk-age', question: 'At least 18 years of age', answer: true, passed: true }
    ],
    positiveIndicators: [
      {
        category: 'Symptom Severity',
        indicator: 'Mild, transient discomfort consistent with known benign profile',
        evidence: 'Turn 1: "I experienced mild Nausea and localized injection site redness about 4 cm wide."',
        confidence: 94
      },
      {
        category: 'Onset Timeline',
        indicator: 'Predictable onset and resolving trajectory',
        evidence: 'Turn 2: "started approximately 6 hours after my infusion on Tuesday... steadily subsiding since."',
        confidence: 90
      }
    ],
    negativeIndicators: [],
    categoryBreakdowns: [
      {
        category: 'Symptom Severity',
        score: 88,
        status: 'STRONG',
        digestedSummary: 'Grade 1 mild nausea and localized erythema without ulceration or systemic fever.',
        extractedEntities: { erythema: '4cm', grade: 'Grade 1' },
        riskLevel: 'LOW',
        confidenceLevel: 92
      },
      {
        category: 'Onset Timeline',
        score: 92,
        status: 'STRONG',
        digestedSummary: 'Consistent with drug absorption pharmacokinetic curve (peak 18h, resolving by 48h).',
        extractedEntities: { onset: '6 hours' },
        riskLevel: 'LOW',
        confidenceLevel: 91
      },
      {
        category: 'Concomitant Medications',
        score: 90,
        status: 'STRONG',
        digestedSummary: 'Zero contraindicated medications, herbal extracts, or hepatotoxic substances.',
        extractedEntities: { interactionRisk: 'None' },
        riskLevel: 'LOW',
        confidenceLevel: 95
      },
      {
        category: 'Daily Functioning Impact',
        score: 85,
        status: 'ADEQUATE',
        digestedSummary: 'Independent daily activities maintained; appetite and sleep intact.',
        extractedEntities: { ADL: 'Preserved' },
        riskLevel: 'LOW',
        confidenceLevel: 89
      },
      {
        category: 'Organ System Involvement',
        score: 92,
        status: 'STRONG',
        digestedSummary: 'No jaundice, hematuria, skin eruptions, or mucosal involvement.',
        extractedEntities: { systemicStatus: 'Unremarkable' },
        riskLevel: 'LOW',
        confidenceLevel: 94
      }
    ],
    strategicRecommendations: {
      optionA: {
        title: 'Standard Follow-Up / Outpatient Maintenance',
        description: 'Maintain current biologic regimen without dose alteration. Document benign reactogenicity in pharmacovigilance registry.',
        tradeOffs: 'Standard clinical monitoring cadence.',
        suitability: 'Indicated for Grade 1 self-resolving symptoms.'
      },
      optionB: {
        title: 'Targeted Nurse Telehealth Check at 7 Days',
        description: 'Schedule a 10-minute telehealth confirmation call at Day 7 post-infusion to confirm complete resolution of erythema.',
        tradeOffs: 'Minor nursing coordinator time allocation.',
        suitability: 'Reassures patient and confirms cutaneous resolution.'
      },
      optionC: {
        title: 'Escalate to Treating Oncologist / Dose Reduction',
        description: 'Halt upcoming dose and convene adverse event review.',
        tradeOffs: 'Interruption of therapeutic efficacy.',
        suitability: 'Not indicated at current Grade 1 status.'
      },
      recommendedOption: 'Option A'
    },
    progressiveRoadmap: {
      immediateAction: [
        'Log reactogenicity record in clinical registry with Grade 1 classification',
        'Provide patient with standard cutaneous care instructions (cold compress)'
      ],
      shortTermFollowUp: [
        'Check-in call at Day 7 post-administration',
        'Review patient portal log for any secondary cutaneous changes'
      ],
      longTermMonitoring: [
        'Re-evaluate prior to next scheduled dosing cycle in 21 days',
        'Compile cohort safety report for safety review board'
      ]
    },
    createdAt: new Date(Date.now() - 3600000 * 1.7).toISOString()
  }
];
