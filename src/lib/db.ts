import fs from 'fs';
import path from 'path';
import { Campaign, Session, TranscriptTurn, ScreeningReport } from '@/types';
import { SEED_CAMPAIGNS } from './seed-data';
import { SAMPLE_SESSIONS, SAMPLE_TURNS, SAMPLE_REPORTS } from './seed-samples';

interface DatabaseSchema {
  campaigns: Campaign[];
  sessions: Session[];
  transcriptTurns: TranscriptTurn[];
  reports: ScreeningReport[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const SEEDS_DIR = path.join(DATA_DIR, 'seeds');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function loadFileSeeds(): { campaigns: Campaign[]; sessions: Session[]; reports: ScreeningReport[] } {
  const loadedCampaigns: Campaign[] = [];
  const loadedSessions: Session[] = [];
  const loadedReports: ScreeningReport[] = [];

  if (fs.existsSync(SEEDS_DIR)) {
    const files = fs.readdirSync(SEEDS_DIR).filter(f => f.endsWith('.json'));
    for (const f of files) {
      try {
        const fullPath = path.join(SEEDS_DIR, f);
        const content = fs.readFileSync(fullPath, 'utf-8');
        const json = JSON.parse(content);

        if (json.campaign) {
          const c = json.campaign;
          const mappedCampaign: Campaign = {
            id: c.campaign_id || `camp-${c.slug}`,
            slug: c.slug,
            title: c.title,
            domainCategory: c.domain_category,
            screeningObjective: c.objective,
            agentPersona: c.agent_persona,
            targetAudienceType: c.audience_type,
            audienceBackgroundDetails: {
              inclusionRules: [],
              exclusionRules: [],
              demographics: c.audience_background || '',
              eligibilityConstraints: ''
            },
            gatekeeperQuestions: (c.stage_1_gatekeeper || []).map((gk: any) => ({
              id: gk.id,
              question: gk.label || gk.question,
              type: gk.type === 'select' ? 'dropdown' : gk.type,
              options: gk.options,
              placeholder: gk.placeholder,
              required: true,
              hardStop: gk.hard_stop ? {
                operator: gk.type === 'boolean' ? 'equals' : 'not_equals',
                value: gk.type === 'boolean' ? false : (gk.options?.[0] || ''),
                disqualificationReason: gk.disqualify_reason || 'Criteria not met.'
              } : undefined
            })),
            insightCategories: Array.from(new Set((c.insight_criteria || []).map((q: any) => q.insight_category))),
            questions: (c.insight_criteria || []).map((q: any) => ({
              id: q.id,
              category: q.insight_category,
              questionText: q.question,
              validationRule: q.validation_rule,
              positiveSignals: q.positive_signals || [],
              negativeSignals: q.negative_signals || [],
              isMandatory: q.is_mandatory !== undefined ? q.is_mandatory : (q.isMandatory !== undefined ? q.isMandatory : true),
              maxPoints: q.max_points !== undefined ? q.max_points : (q.maxPoints !== undefined ? q.maxPoints : 25),
              scoringRubric: q.scoring_rubric || q.scoringRubric,
              followUpHint: 'Could you share specific details and outcomes?'
            })),
            useCaseType: c.use_case_type,
            totalMaxPoints: c.total_max_points,
            descriptionContext: c.description_context,
            participantRoster: c.participant_roster,
            asrNormalizationMap: c.asr_normalization_map || {},
            status: 'active',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          loadedCampaigns.push(mappedCampaign);

          // If sample completed report exists
          if (json.sample_completed_report) {
            const rep = json.sample_completed_report;
            const repSessionId = rep.session_id || 'sample-leader-001';

            loadedSessions.push({
              id: repSessionId,
              campaignSlug: c.slug,
              participantName: rep.candidate_name || 'Nagarajan',
              participantEmail: 'nagarajan.lead@example.com',
              modality: 'voice',
              status: 'COMPLETED',
              stage1Answers: {
                region_eligibility: 'Singapore / APAC',
                leadership_tenure: true,
                work_mode: ['Full-Time / Direct', 'Hybrid'],
                comp_expectation: 185000
              },
              currentQuestionIndex: mappedCampaign.questions.length,
              createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
              completedAt: new Date(Date.now() - 3600000 * 4.8).toISOString()
            });

            loadedReports.push({
              id: `rep_${repSessionId}`,
              sessionId: repSessionId,
              campaignSlug: c.slug,
              overallStatus: 'QUALIFIED / LOW RISK',
              overallScore: rep.overall_score || 91,
              executiveSynthesis: rep.executive_summary || '',
              gatekeeperSummary: [
                { questionId: 'region', question: 'Region Eligibility', answer: 'Singapore / APAC', passed: true },
                { questionId: 'tenure', question: '5+ years leading cross-functional AI adoption', answer: true, passed: true },
                { questionId: 'work_mode', question: 'Preferred Engagement & Work Model', answer: 'Full-Time / Direct, Hybrid', passed: true }
              ],
              positiveIndicators: (rep.positive_indicators || []).map((p: any) => {
                if (typeof p === 'string') {
                  return {
                    category: 'Core Competency',
                    indicator: p,
                    evidence: p,
                    confidence: 94
                  };
                }
                return {
                  category: p.category || 'Core Competency',
                  indicator: p.title || p.indicator,
                  evidence: p.evidence,
                  confidence: 94
                };
              }),
              negativeIndicators: (rep.negative_indicators_and_gaps || []).map((n: any) => {
                if (typeof n === 'string') {
                  return {
                    category: 'Human Verification',
                    indicator: n,
                    evidence: n,
                    riskLevel: 'LOW' as const
                  };
                }
                return {
                  category: 'Human Verification',
                  indicator: n.title || n.indicator,
                  evidence: n.detail || n.evidence,
                  riskLevel: (n.severity === 'HIGH' ? 'HIGH' : 'LOW') as any
                };
              }),
              categoryBreakdowns: (rep.category_insights || []).map((cat: any) => ({
                category: cat.category,
                score: cat.score,
                status: 'STRONG' as const,
                digestedSummary: cat.digested_summary || cat.digested_narrative,
                extractedEntities: { metrics: cat.key_entities_and_metrics || [] },
                riskLevel: 'LOW' as const,
                confidenceLevel: 92
              })),
              strategicRecommendations: {
                optionA: {
                  title: rep.strategic_options?.[0]?.option_label || rep.strategic_options?.[0]?.option_title || 'Option A: Fast-Track to Executive Panel',
                  description: rep.strategic_options?.[0]?.rationale || '',
                  tradeOffs: 'Expedite offer cycle.',
                  suitability: rep.strategic_options?.[0]?.fit || rep.strategic_options?.[0]?.fit_tag || 'Best Fit'
                },
                optionB: {
                  title: rep.strategic_options?.[1]?.option_label || rep.strategic_options?.[1]?.option_title || 'Option B: 20-Minute Targeted Governance Deep-Dive',
                  description: rep.strategic_options?.[1]?.rationale || '',
                  tradeOffs: 'Brief 20-minute alignment.',
                  suitability: rep.strategic_options?.[1]?.fit || rep.strategic_options?.[1]?.fit_tag || 'Conditional'
                },
                optionC: {
                  title: rep.strategic_options?.[2]?.option_label || rep.strategic_options?.[2]?.option_title || 'Option C: Principal Advisor / Fractional Track',
                  description: rep.strategic_options?.[2]?.rationale || '',
                  tradeOffs: 'Advisory fallback.',
                  suitability: rep.strategic_options?.[2]?.fit || rep.strategic_options?.[2]?.fit_tag || 'Alternative'
                },
                recommendedOption: 'Option A'
              },
              progressiveRoadmap: {
                immediateAction: (rep.progressive_roadmap?.[0]?.objectives || [rep.progressive_roadmap?.[0]?.action]).filter(Boolean),
                shortTermFollowUp: (rep.progressive_roadmap?.[1]?.objectives || [rep.progressive_roadmap?.[1]?.action]).filter(Boolean),
                longTermMonitoring: (rep.progressive_roadmap?.[2]?.objectives || [rep.progressive_roadmap?.[2]?.action]).filter(Boolean)
              },
              createdAt: new Date().toISOString()
            });
          }
        }
      } catch (e) {
        console.warn(`Error reading seed file ${f}:`, e);
      }
    }
  }

  return { campaigns: loadedCampaigns, sessions: loadedSessions, reports: loadedReports };
}

function ensureDatabase(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const { campaigns: fileCampaigns, sessions: fileSessions, reports: fileReports } = loadFileSeeds();

  const allSeedCampaigns = [...SEED_CAMPAIGNS];
  fileCampaigns.forEach(fc => {
    if (!allSeedCampaigns.some(c => c.slug.toLowerCase() === fc.slug.toLowerCase())) {
      allSeedCampaigns.push(fc);
    }
  });

  const allSeedSessions = [...SAMPLE_SESSIONS];
  fileSessions.forEach(fsess => {
    if (!allSeedSessions.some(s => s.id === fsess.id)) {
      allSeedSessions.push(fsess);
    }
  });

  const allSeedReports = [...SAMPLE_REPORTS];
  fileReports.forEach(frep => {
    if (!allSeedReports.some(r => r.sessionId === frep.sessionId)) {
      allSeedReports.push(frep);
    }
  });

  if (!fs.existsSync(DB_FILE)) {
    const initialData: DatabaseSchema = {
      campaigns: allSeedCampaigns,
      sessions: allSeedSessions,
      transcriptTurns: SAMPLE_TURNS,
      reports: allSeedReports
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    return initialData;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    
    let needsUpdate = false;
    // Merge any new file seeds
    allSeedCampaigns.forEach(c => {
      if (!parsed.campaigns.some(pc => pc.slug.toLowerCase() === c.slug.toLowerCase())) {
        parsed.campaigns.push(c);
        needsUpdate = true;
      }
    });

    allSeedSessions.forEach(s => {
      if (!parsed.sessions.some(ps => ps.id === s.id)) {
        parsed.sessions.push(s);
        needsUpdate = true;
      }
    });

    allSeedReports.forEach(r => {
      if (!parsed.reports.some(pr => pr.sessionId === r.sessionId)) {
        parsed.reports.push(r);
        needsUpdate = true;
      }
    });

    // Auto-sync: Ensure every report in reports has a matching session
    parsed.reports.forEach(r => {
      if (!parsed.sessions.some(s => s.id === r.sessionId)) {
        parsed.sessions.unshift({
          id: r.sessionId,
          campaignSlug: r.campaignSlug || 'ai-adoption-leader-2026',
          participantName: r.candidateName || 'Candidate',
          participantEmail: '',
          modality: 'voice',
          status: r.overallStatus === 'DISQUALIFIED' ? 'DISQUALIFIED' : 'COMPLETED',
          stage1Answers: {},
          currentQuestionIndex: 0,
          createdAt: r.createdAt || new Date().toISOString(),
          completedAt: r.createdAt || new Date().toISOString()
        });
        needsUpdate = true;
      }
    });

    if (needsUpdate) {
      saveDatabase(parsed);
    }
    return parsed;
  } catch (err) {
    console.error('Error reading db.json, reinitializing with seeds', err);
    const fallback: DatabaseSchema = {
      campaigns: allSeedCampaigns,
      sessions: allSeedSessions,
      transcriptTurns: SAMPLE_TURNS,
      reports: allSeedReports
    };
    saveDatabase(fallback);
    return fallback;
  }
}

function saveDatabase(data: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_FILE);
}

// Campaign Operations
export function getAllCampaigns(): Campaign[] {
  const db = ensureDatabase();
  return db.campaigns;
}

export function getCampaignBySlug(slug: string): Campaign | null {
  const db = ensureDatabase();
  return db.campaigns.find(c => c.slug.toLowerCase() === slug.toLowerCase()) || null;
}

export function saveCampaign(campaign: Campaign): Campaign {
  const db = ensureDatabase();
  const existingIdx = db.campaigns.findIndex(c => c.slug.toLowerCase() === campaign.slug.toLowerCase() || c.id === campaign.id);
  
  if (existingIdx >= 0) {
    db.campaigns[existingIdx] = {
      ...campaign,
      updatedAt: new Date().toISOString()
    };
  } else {
    db.campaigns.unshift({
      ...campaign,
      createdAt: campaign.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }
  
  saveDatabase(db);
  return campaign;
}

export function deleteCampaign(slug: string): boolean {
  const db = ensureDatabase();
  const initialLength = db.campaigns.length;
  db.campaigns = db.campaigns.filter(c => c.slug.toLowerCase() !== slug.toLowerCase());
  if (db.campaigns.length !== initialLength) {
    saveDatabase(db);
    return true;
  }
  return false;
}

// Session Operations
export function getAllSessions(campaignSlug?: string): Session[] {
  const db = ensureDatabase();
  let list = db.sessions;
  if (campaignSlug) {
    list = list.filter(s => s.campaignSlug.toLowerCase() === campaignSlug.toLowerCase());
  }
  return [...list].sort((a, b) => {
    const timeA = new Date(a.completedAt || a.createdAt).getTime();
    const timeB = new Date(b.completedAt || b.createdAt).getTime();
    return timeB - timeA;
  });
}

export function getSessionById(id: string): Session | null {
  const db = ensureDatabase();
  return db.sessions.find(s => s.id === id) || null;
}

export function saveSession(session: Session): Session {
  const db = ensureDatabase();
  const existingIdx = db.sessions.findIndex(s => s.id === session.id);
  if (existingIdx >= 0) {
    db.sessions[existingIdx] = session;
  } else {
    db.sessions.unshift(session);
  }
  saveDatabase(db);
  return session;
}

// Transcript Operations
export function getTranscriptTurns(sessionId: string): TranscriptTurn[] {
  const db = ensureDatabase();
  return db.transcriptTurns
    .filter(t => t.sessionId === sessionId)
    .sort((a, b) => (a.questionIndex - b.questionIndex || a.timestamp.localeCompare(b.timestamp)));
}

export function saveTranscriptTurn(turn: TranscriptTurn): TranscriptTurn {
  const db = ensureDatabase();
  db.transcriptTurns.push(turn);
  saveDatabase(db);
  return turn;
}

// Report Operations
export function getAllReports(): ScreeningReport[] {
  const db = ensureDatabase();
  return db.reports;
}

export function getReportBySessionId(sessionId: string): ScreeningReport | null {
  const db = ensureDatabase();
  return db.reports.find(r => r.sessionId === sessionId) || null;
}

export function saveScreeningReport(report: ScreeningReport): ScreeningReport {
  const db = ensureDatabase();
  const existingIdx = db.reports.findIndex(r => r.sessionId === report.sessionId || r.id === report.id);
  if (existingIdx >= 0) {
    db.reports[existingIdx] = report;
  } else {
    db.reports.unshift(report);
  }

  // Ensure matching session exists and is marked completed
  const sessIdx = db.sessions.findIndex(s => s.id === report.sessionId);
  if (sessIdx < 0) {
    db.sessions.unshift({
      id: report.sessionId,
      campaignSlug: report.campaignSlug || 'ai-adoption-leader-2026',
      participantName: report.candidateName || 'Candidate',
      participantEmail: '',
      modality: 'voice',
      status: report.overallStatus === 'DISQUALIFIED' ? 'DISQUALIFIED' : 'COMPLETED',
      stage1Answers: {},
      currentQuestionIndex: 0,
      createdAt: report.createdAt || new Date().toISOString(),
      completedAt: report.createdAt || new Date().toISOString()
    });
  } else {
    db.sessions[sessIdx].status = report.overallStatus === 'DISQUALIFIED' ? 'DISQUALIFIED' : 'COMPLETED';
    db.sessions[sessIdx].completedAt = report.createdAt || new Date().toISOString();
  }

  saveDatabase(db);
  return report;
}
