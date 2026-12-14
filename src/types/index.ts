export type UserRole = 'SUPER_ADMIN' | 'USER';

export interface PlatformUser {
  id: string;
  email: string;
  name: string;
  teamName?: string;
  role: UserRole;
  status: 'ACTIVE' | 'DISABLED';
  passwordHash: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUserProfile {
  id: string;
  email: string;
  name: string;
  teamName?: string;
  role: UserRole;
  status: 'ACTIVE' | 'DISABLED';
  createdAt: string;
}

export type DomainCategory =
  | 'Executive & Leadership Talent Screening'
  | 'Candidate Technical & Behavioral Interview'
  | 'Product Development / Design Thinking Survey'
  | 'Customer Discovery & Product Feedback'
  | 'Market Research, Product & Competitive Strategy'
  | 'Healthcare / ADR Screening'
  | 'Financial Compliance & Risk Audit'
  | 'Legal Intake'
  | 'Custom Category';

export type UseCaseType =
  | 'CANDIDATE_INTERVIEW'
  | 'DESIGN_THINKING_SURVEY'
  | 'PRODUCT_CUSTOMER_SURVEY'
  | 'COMPLIANCE_DIAGNOSTIC'
  | 'CUSTOM';

export interface AgentPersona {
  name: string;
  tone: string;
  greeting: string;
}

export interface GatekeeperHardStop {
  operator: 'equals' | 'not_equals' | 'includes' | 'not_includes' | 'greater_than' | 'less_than' | 'matches_regex';
  value: any;
  disqualificationReason: string;
}

export interface GatekeeperQuestion {
  id: string;
  question: string;
  type: 'dropdown' | 'multi_select' | 'boolean' | 'regex_text' | 'numeric';
  options?: string[];
  placeholder?: string;
  required: boolean;
  hardStop?: GatekeeperHardStop;
}

export interface AudienceBackgroundDetails {
  inclusionRules: string[];
  exclusionRules: string[];
  demographics: string;
  eligibilityConstraints: string;
}

export interface ScoringRubric {
  fullCreditCriteria: string;
  partialCreditCriteria: string;
  zeroCreditCriteria: string;
}

export interface ScreeningQuestion {
  id: string;
  category: string;
  questionText: string;
  validationRule: string; // What makes an answer complete before moving on
  positiveSignals: string[];
  negativeSignals: string[];
  followUpHint?: string;
  isMandatory?: boolean; // Optional vs. Mandatory question
  maxPoints?: number; // Configurable grading points (e.g. 10, 20, 25)
  scoringRubric?: ScoringRubric;
}

export interface DescriptionContext {
  type: 'job_description' | 'product_spec' | 'design_thinking_brief' | 'survey_context';
  title?: string;
  text: string;
  fileName?: string;
  uploadedAt?: string;
}

export interface ParticipantRosterItem {
  id: string;
  name: string;
  email: string;
  roleOrCompany?: string;
  status: 'INVITED' | 'COMPLETED' | 'PENDING';
  inviteToken?: string;
  inviteUrl?: string;
}

export interface ParticipantPiiConfig {
  collectEmail: boolean;
  collectAge: boolean;
  collectCountry: boolean;
  collectPhone: boolean;
  collectRace: boolean;
  collectGender?: boolean;
  hidePiiFromAiAndReports: boolean;
}

export interface ParticipantIntakeData {
  displayName?: string;
  email: string;
  age: number | string;
  country: string;
  phone?: string;
  race?: string;
  gender?: string;
  hidePiiRequested: boolean;
}

export interface Campaign {
  id: string;
  slug: string;
  title: string;
  domainCategory: DomainCategory | string;
  customCategory?: string;
  useCaseType?: UseCaseType;
  allowedModalities?: 'BOTH' | 'VOICE_ONLY' | 'TEXT_ONLY';
  defaultModality?: 'VOICE' | 'TEXT';
  screeningObjective: string;
  agentPersona: AgentPersona;
  targetAudienceType: string;
  audienceBackgroundDetails: AudienceBackgroundDetails;
  gatekeeperQuestions: GatekeeperQuestion[];
  insightCategories: string[];
  questions: ScreeningQuestion[];
  asrNormalizationMap: Record<string, string>;
  descriptionContext?: DescriptionContext;
  participantRoster?: ParticipantRosterItem[];
  piiConfig?: ParticipantPiiConfig;
  assignedModelId?: string;
  ollamaModelTag?: string;
  ollamaBaseUrl?: string;
  totalMaxPoints?: number;
  ownerUserId?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerTeam?: string;
  status: 'active' | 'draft' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  id: string;
  campaignSlug: string;
  ownerUserId?: string;
  ownerName?: string;
  ownerTeam?: string;
  participantName?: string;
  participantEmail?: string;
  participantRole?: string;
  modality: 'voice' | 'text';
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'DISQUALIFIED';
  disqualificationReason?: string;
  stage1Answers: Record<string, any>;
  participantIntake?: ParticipantIntakeData;
  currentQuestionIndex: number;
  createdAt: string;
  completedAt?: string;
}

export type SentimentFlag = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE_RISK' | 'NEEDS_VERIFICATION';

export interface TranscriptTurn {
  id: string;
  sessionId: string;
  questionId: string;
  questionIndex: number;
  questionText: string;
  category: string;
  rawParticipantInput: string;
  normalizedParticipantInput: string;
  isNormalized: boolean;
  aiDigestedSummary: string;
  aiResponseText: string;
  isValid: boolean;
  retryCount: number;
  sentimentFlag: SentimentFlag;
  extractedEntities: Record<string, any>;
  matchedSignals: {
    positive: string[];
    negative: string[];
  };
  pointsAwarded?: number;
  maxPoints?: number;
  scoringExplanation?: string;
  candidateComments?: string;
  audioDataUrl?: string;
  timestamp: string;
}

export type OverallStatus =
  | 'QUALIFIED / LOW RISK'
  | 'CONDITIONAL / MODERATE RISK'
  | 'HIGH RISK / ESCALATE'
  | 'DISQUALIFIED'
  | 'HIGHLY_QUALIFIED';

export interface PositiveIndicator {
  category: string;
  indicator: string;
  evidence: string;
  confidence: number; // 0-100
  evidenceStatus?: 'SELF_REPORTED_UNVERIFIED' | 'CORROBORATED' | 'NEEDS_VERIFICATION';
  corroborationPrompt?: string;
}

export interface NegativeIndicator {
  category: string;
  indicator: string;
  evidence: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'VERIFY_ASR';
}

export interface CategoryBreakdown {
  category: string;
  score: number; // 0-100
  status: 'STRONG' | 'ADEQUATE' | 'DEFICIENT' | 'FLAGGED';
  digestedSummary: string;
  extractedEntities: Record<string, any>;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  confidenceLevel: number;
  pointsEarned?: number;
  pointsPossible?: number;
}

export interface RecommendationDimensionImpact {
  dimension: string;
  currentValue: string;
  targetValue: string;
  segmentFocus?: string;
}

export interface DecisionOption {
  title: string;
  description: string;
  tradeOffs: string;
  suitability: string;
  timeline?: string;
  priority?: string;
  owner?: string;
  expectedOutcomeKpi?: string;
  dimensionImpacts?: RecommendationDimensionImpact[];
  recommendedActions?: string[];
}

export interface StrategicRecommendations {
  optionA: DecisionOption;
  optionB: DecisionOption;
  optionC: DecisionOption;
  recommendedOption: 'Option A' | 'Option B' | 'Option C';
}

export interface RoadmapMilestone {
  phase: string;
  timeframe: string;
  owner?: string;
  focusDimensions?: string[];
  targetKpi?: string;
  objectives: string[];
}

export interface ProgressiveRoadmap {
  immediateAction: string[];
  shortTermFollowUp: string[];
  longTermMonitoring: string[];
  horizons?: RoadmapMilestone[];
}

export interface GatekeeperSummaryItem {
  questionId: string;
  question: string;
  answer: any;
  passed: boolean;
  flag?: string;
}

export interface QuestionScorecard {
  questionId: string;
  category: string;
  questionText: string;
  candidateAnswer?: string;
  candidateComments?: string;
  isMandatory: boolean;
  maxPoints: number;
  pointsAwarded: number;
  rubricEvaluation: string;
  scoringExplanation?: string;
  audioDataUrl?: string;
}

export interface AdminVerificationMeta {
  verified: boolean;
  verifiedBy?: string;
  reviewerRole?: string;
  decisionOutcome?:
    | 'CONFIRMED_AFTER_REVIEW'
    | 'MODIFIED_OVERRIDE'
    | 'HOLD_PENDING_CORROBORATION'
    | 'REJECTED_BY_HUMAN';
  humanOverrideScore?: number;
  humanOverrideVerdict?: string;
  attestationChecks?: {
    reviewedVerbatimTranscript: boolean;
    checkedUnverifiedClaims: boolean;
    confirmedLegalCompliance: boolean;
  };
  verifiedAt?: string;
  adminNotes?: string;
  auditTrail?: Array<{
    action: string;
    actorName: string;
    actorRole: string;
    timestamp: string;
    notes?: string;
    scoreOverride?: number;
  }>;
}

export interface ReportInsightFactors {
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
}

export interface ScreeningReport {
  id: string;
  sessionId: string;
  campaignSlug: string;
  ownerUserId?: string;
  ownerName?: string;
  ownerTeam?: string;
  candidateName?: string;
  overallStatus: OverallStatus;
  overallScore: number; // 0-100 (AI Qualitative Rating)
  totalPointsEarned?: number; // Point-based grading
  totalPointsPossible?: number;
  pointsPercentage?: number;
  mandatoryQuestionsCompleted?: number;
  mandatoryQuestionsTotal?: number;
  questionScorecards?: QuestionScorecard[];
  executiveSynthesis: string;
  gatekeeperSummary: GatekeeperSummaryItem[];
  positiveIndicators: PositiveIndicator[];
  negativeIndicators: NegativeIndicator[];
  categoryBreakdowns: CategoryBreakdown[];
  insightFactors?: ReportInsightFactors;
  strategicRecommendations: StrategicRecommendations;
  progressiveRoadmap: ProgressiveRoadmap;
  adminVerification?: AdminVerificationMeta;
  participantIntake?: ParticipantIntakeData;
  modelUsed?: string;
  createdAt: string;
}
