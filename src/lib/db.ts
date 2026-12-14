import fs from 'fs';
import path from 'path';
import { Campaign, Session, TranscriptTurn, ScreeningReport, PlatformUser } from '@/types';
import { SEED_CAMPAIGNS } from './seed-data';
import { SAMPLE_SESSIONS, SAMPLE_TURNS, SAMPLE_REPORTS } from './seed-samples';

export type StorageMode = 'cloud_kv' | 'local_disk' | 'ephemeral_tmp';

interface DatabaseSchema {
  campaigns: Campaign[];
  sessions: Session[];
  transcriptTurns: TranscriptTurn[];
  reports: ScreeningReport[];
  users?: PlatformUser[];
  deletedCampaignSlugs?: string[];
  deletedSessionIds?: string[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const SEEDS_DIR = path.join(DATA_DIR, 'seeds');
const BUNDLED_DB_FILE = path.join(DATA_DIR, 'db.json');
const TMP_DATA_DIR = '/tmp/ai-screening-data';
const TMP_DB_FILE = path.join(TMP_DATA_DIR, 'db.json');

declare global {
  // eslint-disable-next-line no-var
  var __aiScreeningMemDb: DatabaseSchema | undefined;
}

function getKvConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/$/, ''), token };
  }
  return null;
}

function isProjectDirWritable(): boolean {
  if (process.env.VERCEL === '1') return false;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.accessSync(DATA_DIR, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

export function getStorageStatus(): { mode: StorageMode; persistedToCloud: boolean; label: string } {
  if (getKvConfig()) {
    return { mode: 'cloud_kv', persistedToCloud: true, label: 'Upstash / Vercel KV Persistent Store' };
  }
  if (isProjectDirWritable()) {
    return { mode: 'local_disk', persistedToCloud: true, label: 'Local / VPS Persistent JSON Store' };
  }
  return {
    mode: 'ephemeral_tmp',
    persistedToCloud: false,
    label: 'Serverless Ephemeral Store (Add Upstash Redis / Vercel KV for cross-device sync)',
  };
}

async function kvCommand<T = any>(args: (string | number)[]): Promise<T | null> {
  const kv = getKvConfig();
  if (!kv) return null;
  try {
    const res = await fetch(kv.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
      cache: 'no-store',
    });
    if (!res.ok) {
      console.warn('KV REST command failed:', res.status, await res.text());
      return null;
    }
    const data = await res.json();
    return data.result ?? null;
  } catch (err) {
    console.warn('KV REST network error:', err);
    return null;
  }
}

function kvHashToList<T>(rawResult: any): T[] {
  if (!rawResult) return [];
  if (Array.isArray(rawResult)) {
    const items: T[] = [];
    for (let i = 1; i < rawResult.length; i += 2) {
      try {
        items.push(JSON.parse(rawResult[i]));
      } catch {
        // skip invalid entry
      }
    }
    return items;
  }
  if (typeof rawResult === 'object') {
    const items: T[] = [];
    for (const val of Object.values(rawResult)) {
      if (typeof val === 'string') {
        try {
          items.push(JSON.parse(val));
        } catch {
          // skip
        }
      }
    }
    return items;
  }
  return [];
}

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
                  return { category: 'Core Competency', indicator: p, evidence: p, confidence: 94 };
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
                  return { category: 'Human Verification', indicator: n, evidence: n, riskLevel: 'LOW' as const };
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

function getSeedDatabase(): DatabaseSchema {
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

  return {
    campaigns: allSeedCampaigns,
    sessions: allSeedSessions,
    transcriptTurns: [...SAMPLE_TURNS],
    reports: allSeedReports,
  };
}

function mergeWithSeeds(parsed: DatabaseSchema, seeds: DatabaseSchema): { data: DatabaseSchema; changed: boolean } {
  let changed = false;
  const deletedSlugs = new Set((parsed.deletedCampaignSlugs || []).map((s) => s.toLowerCase()));
  const deletedSessionIds = new Set(parsed.deletedSessionIds || []);

  seeds.campaigns.forEach(c => {
    const slugLower = c.slug.toLowerCase();
    if (!deletedSlugs.has(slugLower) && !parsed.campaigns.some(pc => pc.slug.toLowerCase() === slugLower)) {
      parsed.campaigns.push(c);
      changed = true;
    }
  });

  seeds.sessions.forEach(s => {
    if (!deletedSessionIds.has(s.id) && !parsed.sessions.some(ps => ps.id === s.id)) {
      parsed.sessions.push(s);
      changed = true;
    }
  });

  seeds.reports.forEach(r => {
    if (!deletedSessionIds.has(r.sessionId) && !parsed.reports.some(pr => pr.sessionId === r.sessionId)) {
      parsed.reports.push(r);
      changed = true;
    }
  });

  parsed.reports.forEach(r => {
    if (!deletedSessionIds.has(r.sessionId) && !parsed.sessions.some(s => s.id === r.sessionId)) {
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
      changed = true;
    }
  });

  return { data: parsed, changed };
}

function getActiveDbPath(): string {
  return isProjectDirWritable() ? BUNDLED_DB_FILE : TMP_DB_FILE;
}

function ensureLocalDatabase(): DatabaseSchema {
  if (globalThis.__aiScreeningMemDb) {
    return globalThis.__aiScreeningMemDb;
  }

  const seeds = getSeedDatabase();
  const activeFile = getActiveDbPath();

  // Prefer active runtime file (/tmp on Vercel or data/db.json locally), then bundled data/db.json
  const readCandidates = activeFile === BUNDLED_DB_FILE
    ? [BUNDLED_DB_FILE]
    : [TMP_DB_FILE, BUNDLED_DB_FILE];

  for (const filePath of readCandidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(raw) as DatabaseSchema;
        const { data, changed } = mergeWithSeeds(parsed, seeds);
        globalThis.__aiScreeningMemDb = data;
        if (changed) {
          saveLocalDatabase(data);
        }
        return data;
      }
    } catch (err) {
      console.warn(`Error reading db at ${filePath}:`, err);
    }
  }

  globalThis.__aiScreeningMemDb = seeds;
  saveLocalDatabase(seeds);
  return seeds;
}

function saveLocalDatabase(data: DatabaseSchema): void {
  globalThis.__aiScreeningMemDb = data;
  const writable = isProjectDirWritable();
  const targetDir = writable ? DATA_DIR : TMP_DATA_DIR;
  const targetFile = writable ? BUNDLED_DB_FILE : TMP_DB_FILE;

  try {
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    const tempPath = `${targetFile}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempPath, targetFile);
  } catch (err) {
    console.warn(`Non-fatal warning saving db to ${targetFile}:`, err);
  }
}

// ==========================================
// Deletion Tombstones (Prevents deleted seed/KV records from reappearing)
// ==========================================
async function getTombstones(): Promise<{ campaigns: Set<string>; sessions: Set<string> }> {
  const localDb = ensureLocalDatabase();
  const campaigns = new Set((localDb.deletedCampaignSlugs || []).map((s) => s.toLowerCase()));
  const sessions = new Set(localDb.deletedSessionIds || []);

  if (getKvConfig()) {
    const [rawC, rawS] = await Promise.all([
      kvCommand<string | null>(['HGET', 'ai_screening:tombstones', 'campaigns']),
      kvCommand<string | null>(['HGET', 'ai_screening:tombstones', 'sessions']),
    ]);
    if (rawC) {
      try {
        const arr = JSON.parse(rawC);
        if (Array.isArray(arr)) arr.forEach((s) => campaigns.add(String(s).toLowerCase()));
      } catch {}
    }
    if (rawS) {
      try {
        const arr = JSON.parse(rawS);
        if (Array.isArray(arr)) arr.forEach((id) => sessions.add(String(id)));
      } catch {}
    }
  }

  return { campaigns, sessions };
}

async function updateTombstones(params: {
  addCampaigns?: string[];
  removeCampaigns?: string[];
  addSessions?: string[];
  removeSessions?: string[];
}): Promise<void> {
  const current = await getTombstones();
  (params.addCampaigns || []).forEach((s) => current.campaigns.add(s.toLowerCase()));
  (params.removeCampaigns || []).forEach((s) => current.campaigns.delete(s.toLowerCase()));
  (params.addSessions || []).forEach((id) => current.sessions.add(id));
  (params.removeSessions || []).forEach((id) => current.sessions.delete(id));

  const campaignArr = Array.from(current.campaigns);
  const sessionArr = Array.from(current.sessions);

  const db = ensureLocalDatabase();
  db.deletedCampaignSlugs = campaignArr;
  db.deletedSessionIds = sessionArr;
  saveLocalDatabase(db);

  if (getKvConfig()) {
    await Promise.all([
      kvCommand(['HSET', 'ai_screening:tombstones', 'campaigns', JSON.stringify(campaignArr)]),
      kvCommand(['HSET', 'ai_screening:tombstones', 'sessions', JSON.stringify(sessionArr)]),
    ]);
  }
}

// ==========================================
// Campaign Operations
// ==========================================
export async function getAllCampaigns(): Promise<Campaign[]> {
  const [localDb, tombstones] = await Promise.all([
    Promise.resolve(ensureLocalDatabase()),
    getTombstones(),
  ]);
  if (getKvConfig()) {
    const raw = await kvCommand(['HGETALL', 'ai_screening:campaigns']);
    const kvItems = kvHashToList<Campaign>(raw);
    const merged = [...kvItems];
    for (const c of localDb.campaigns) {
      if (!merged.some(m => m.slug.toLowerCase() === c.slug.toLowerCase())) {
        merged.push(c);
      }
    }
    return merged.filter((c) => !tombstones.campaigns.has(c.slug.toLowerCase()));
  }
  return localDb.campaigns.filter((c) => !tombstones.campaigns.has(c.slug.toLowerCase()));
}

export async function getCampaignBySlug(slug: string): Promise<Campaign | null> {
  const tombstones = await getTombstones();
  if (tombstones.campaigns.has(slug.toLowerCase())) {
    return null;
  }
  if (getKvConfig()) {
    const raw = await kvCommand<string | null>(['HGET', 'ai_screening:campaigns', slug.toLowerCase()]);
    if (raw) {
      try {
        return JSON.parse(raw) as Campaign;
      } catch {
        // fallback
      }
    }
  }
  const localDb = ensureLocalDatabase();
  return localDb.campaigns.find(c => c.slug.toLowerCase() === slug.toLowerCase()) || null;
}

export async function saveCampaign(campaign: Campaign): Promise<Campaign> {
  const stamped: Campaign = {
    ...campaign,
    createdAt: campaign.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await updateTombstones({ removeCampaigns: [stamped.slug] });

  if (getKvConfig()) {
    await kvCommand(['HSET', 'ai_screening:campaigns', stamped.slug.toLowerCase(), JSON.stringify(stamped)]);
  }

  const db = ensureLocalDatabase();
  const existingIdx = db.campaigns.findIndex(
    c => c.slug.toLowerCase() === stamped.slug.toLowerCase() || c.id === stamped.id
  );
  if (existingIdx >= 0) {
    db.campaigns[existingIdx] = stamped;
  } else {
    db.campaigns.unshift(stamped);
  }
  saveLocalDatabase(db);
  return stamped;
}

export async function deleteSurveysBySessionIds(
  sessionIds: string[]
): Promise<{ deletedCount: number; deletedIds: string[] }> {
  const uniqueIds = Array.from(new Set(sessionIds.map((id) => id.trim()).filter(Boolean)));
  if (uniqueIds.length === 0) {
    return { deletedCount: 0, deletedIds: [] };
  }

  const targetSet = new Set(uniqueIds);
  if (getKvConfig()) {
    await Promise.all([
      kvCommand(['HDEL', 'ai_screening:sessions', ...uniqueIds]),
      kvCommand(['HDEL', 'ai_screening:turns', ...uniqueIds]),
      kvCommand(['HDEL', 'ai_screening:reports', ...uniqueIds]),
    ]);
  }

  const db = ensureLocalDatabase();
  const matchedIds = new Set<string>(uniqueIds);
  db.sessions = db.sessions.filter((s) => !targetSet.has(s.id));
  db.transcriptTurns = db.transcriptTurns.filter((t) => !targetSet.has(t.sessionId));
  db.reports = db.reports.filter((r) => !targetSet.has(r.sessionId));
  saveLocalDatabase(db);

  await updateTombstones({ addSessions: Array.from(matchedIds) });

  return {
    deletedCount: matchedIds.size,
    deletedIds: Array.from(matchedIds),
  };
}

export async function deleteCampaign(
  slug: string,
  options?: { deleteSurveys?: boolean }
): Promise<{ deletedCampaign: boolean; deletedSessionsCount: number }> {
  const slugLower = slug.toLowerCase();
  const [allCampaigns, allSessions, allReports] = await Promise.all([
    getAllCampaigns(),
    getAllSessions(),
    getAllReports(),
  ]);

  const existed = allCampaigns.some((c) => c.slug.toLowerCase() === slugLower);

  if (getKvConfig()) {
    await kvCommand<number>(['HDEL', 'ai_screening:campaigns', slugLower]);
  }
  const db = ensureLocalDatabase();
  const initialLength = db.campaigns.length;
  db.campaigns = db.campaigns.filter((c) => c.slug.toLowerCase() !== slugLower);
  if (db.campaigns.length !== initialLength) {
    saveLocalDatabase(db);
  }

  await updateTombstones({ addCampaigns: [slugLower] });

  let deletedSessionsCount = 0;
  if (options?.deleteSurveys) {
    const associatedIds = Array.from(
      new Set([
        ...allSessions
          .filter((s) => (s.campaignSlug || '').toLowerCase() === slugLower)
          .map((s) => s.id),
        ...allReports
          .filter((r) => (r.campaignSlug || '').toLowerCase() === slugLower)
          .map((r) => r.sessionId),
      ])
    );
    if (associatedIds.length > 0) {
      const res = await deleteSurveysBySessionIds(associatedIds);
      deletedSessionsCount = res.deletedCount;
    }
  }

  return {
    deletedCampaign: existed || db.campaigns.length !== initialLength,
    deletedSessionsCount,
  };
}

// ==========================================
// Session Operations
// ==========================================
export async function getAllSessions(campaignSlug?: string): Promise<Session[]> {
  const [localDb, tombstones] = await Promise.all([
    Promise.resolve(ensureLocalDatabase()),
    getTombstones(),
  ]);
  let list = [...localDb.sessions];

  if (getKvConfig()) {
    const raw = await kvCommand(['HGETALL', 'ai_screening:sessions']);
    const kvSessions = kvHashToList<Session>(raw);
    for (const ks of kvSessions) {
      const idx = list.findIndex(s => s.id === ks.id);
      if (idx >= 0) list[idx] = ks;
      else list.unshift(ks);
    }
  }

  list = list.filter((s) => !tombstones.sessions.has(s.id));

  if (campaignSlug) {
    list = list.filter(s => s.campaignSlug.toLowerCase() === campaignSlug.toLowerCase());
  }
  return list.sort((a, b) => {
    const timeA = new Date(a.completedAt || a.createdAt).getTime();
    const timeB = new Date(b.completedAt || b.createdAt).getTime();
    return timeB - timeA;
  });
}

export async function getSessionById(id: string): Promise<Session | null> {
  const tombstones = await getTombstones();
  if (tombstones.sessions.has(id)) return null;
  if (getKvConfig()) {
    const raw = await kvCommand<string | null>(['HGET', 'ai_screening:sessions', id]);
    if (raw) {
      try {
        return JSON.parse(raw) as Session;
      } catch {
        // fallback
      }
    }
  }
  const db = ensureLocalDatabase();
  return db.sessions.find(s => s.id === id) || null;
}

export async function saveSession(session: Session): Promise<Session> {
  await updateTombstones({ removeSessions: [session.id] });
  if (getKvConfig()) {
    await kvCommand(['HSET', 'ai_screening:sessions', session.id, JSON.stringify(session)]);
  }
  const db = ensureLocalDatabase();
  const existingIdx = db.sessions.findIndex(s => s.id === session.id);
  if (existingIdx >= 0) {
    db.sessions[existingIdx] = session;
  } else {
    db.sessions.unshift(session);
  }
  saveLocalDatabase(db);
  return session;
}

// ==========================================
// Transcript Operations
// ==========================================
function deduplicateTurns(turns: TranscriptTurn[]): TranscriptTurn[] {
  const byQuestion = new Map<string, TranscriptTurn>();
  const sorted = [...turns].sort(
    (a, b) => a.questionIndex - b.questionIndex || a.timestamp.localeCompare(b.timestamp)
  );
  for (const turn of sorted) {
    const key = `${turn.questionIndex}:${turn.questionId || turn.questionText}`;
    const existing = byQuestion.get(key);
    // Prefer latest turn or validated turn over intermediate clarification attempt
    if (!existing || turn.isValid || (!existing.isValid && turn.timestamp >= existing.timestamp)) {
      byQuestion.set(key, {
        ...turn,
        audioDataUrl: turn.audioDataUrl || existing?.audioDataUrl,
        candidateComments: turn.candidateComments || existing?.candidateComments,
      });
    }
  }
  return Array.from(byQuestion.values()).sort((a, b) => a.questionIndex - b.questionIndex);
}

export async function getTranscriptTurns(sessionId: string): Promise<TranscriptTurn[]> {
  const localDb = ensureLocalDatabase();
  const turns = localDb.transcriptTurns.filter(t => t.sessionId === sessionId);

  if (getKvConfig()) {
    const raw = await kvCommand<string | null>(['HGET', 'ai_screening:turns', sessionId]);
    if (raw) {
      try {
        const kvTurns = JSON.parse(raw) as TranscriptTurn[];
        if (Array.isArray(kvTurns) && kvTurns.length > 0) {
          return deduplicateTurns(kvTurns);
        }
      } catch {
        // fallback
      }
    }
  }

  return deduplicateTurns(turns);
}

export async function saveTranscriptTurn(turn: TranscriptTurn): Promise<TranscriptTurn> {
  const db = ensureLocalDatabase();
  const matchIdx = db.transcriptTurns.findIndex(
    (t) =>
      t.sessionId === turn.sessionId &&
      (t.id === turn.id || (t.questionIndex === turn.questionIndex && t.questionId === turn.questionId))
  );
  if (matchIdx >= 0) {
    db.transcriptTurns[matchIdx] = {
      ...db.transcriptTurns[matchIdx],
      ...turn,
      audioDataUrl: turn.audioDataUrl || db.transcriptTurns[matchIdx].audioDataUrl,
      candidateComments: turn.candidateComments || db.transcriptTurns[matchIdx].candidateComments,
    };
  } else {
    db.transcriptTurns.push(turn);
  }
  saveLocalDatabase(db);

  if (getKvConfig()) {
    const existing = await getTranscriptTurns(turn.sessionId);
    const merged = deduplicateTurns([...existing, turn]);
    await kvCommand(['HSET', 'ai_screening:turns', turn.sessionId, JSON.stringify(merged)]);
  }
  return turn;
}

// ==========================================
// Report Operations
// ==========================================
export async function getAllReports(): Promise<ScreeningReport[]> {
  const [localDb, tombstones] = await Promise.all([
    Promise.resolve(ensureLocalDatabase()),
    getTombstones(),
  ]);
  const list = [...localDb.reports];

  if (getKvConfig()) {
    const raw = await kvCommand(['HGETALL', 'ai_screening:reports']);
    const kvReports = kvHashToList<ScreeningReport>(raw);
    for (const kr of kvReports) {
      const idx = list.findIndex(r => r.sessionId === kr.sessionId);
      if (idx >= 0) list[idx] = kr;
      else list.unshift(kr);
    }
  }

  return list.filter((r) => !tombstones.sessions.has(r.sessionId));
}

export async function getReportBySessionId(sessionId: string): Promise<ScreeningReport | null> {
  const tombstones = await getTombstones();
  if (tombstones.sessions.has(sessionId)) return null;
  if (getKvConfig()) {
    const raw = await kvCommand<string | null>(['HGET', 'ai_screening:reports', sessionId]);
    if (raw) {
      try {
        return JSON.parse(raw) as ScreeningReport;
      } catch {
        // fallback
      }
    }
  }
  const db = ensureLocalDatabase();
  return db.reports.find(r => r.sessionId === sessionId) || null;
}

export async function saveScreeningReport(
  report: ScreeningReport,
  sessionMeta?: Partial<Session>
): Promise<ScreeningReport> {
  await updateTombstones({ removeSessions: [report.sessionId] });
  if (getKvConfig()) {
    await kvCommand(['HSET', 'ai_screening:reports', report.sessionId, JSON.stringify(report)]);
  }

  const db = ensureLocalDatabase();
  const existingIdx = db.reports.findIndex(r => r.sessionId === report.sessionId || r.id === report.id);
  if (existingIdx >= 0) {
    db.reports[existingIdx] = report;
  } else {
    db.reports.unshift(report);
  }

  // Ensure matching session exists and is marked completed
  const sessIdx = db.sessions.findIndex(s => s.id === report.sessionId);
  const completedSession: Session = sessIdx >= 0
    ? {
        ...db.sessions[sessIdx],
        ...sessionMeta,
        status: report.overallStatus === 'DISQUALIFIED' ? 'DISQUALIFIED' : 'COMPLETED',
        completedAt: report.createdAt || new Date().toISOString(),
      }
    : {
        id: report.sessionId,
        campaignSlug: report.campaignSlug || sessionMeta?.campaignSlug || 'ai-adoption-leader-2026',
        participantName: report.candidateName || sessionMeta?.participantName || 'Candidate',
        participantEmail: sessionMeta?.participantEmail || '',
        participantRole: sessionMeta?.participantRole || '',
        modality: sessionMeta?.modality || 'voice',
        status: report.overallStatus === 'DISQUALIFIED' ? 'DISQUALIFIED' : 'COMPLETED',
        stage1Answers: sessionMeta?.stage1Answers || {},
        currentQuestionIndex: sessionMeta?.currentQuestionIndex || 0,
        createdAt: report.createdAt || new Date().toISOString(),
        completedAt: report.createdAt || new Date().toISOString(),
      };

  if (sessIdx < 0) {
    db.sessions.unshift(completedSession);
  } else {
    db.sessions[sessIdx] = completedSession;
  }

  if (getKvConfig()) {
    await kvCommand(['HSET', 'ai_screening:sessions', completedSession.id, JSON.stringify(completedSession)]);
  }

  saveLocalDatabase(db);
  return report;
}

// ==========================================
// Multi-User RBAC & Per-User Vault Persistence
// ==========================================
export async function getAllUsers(): Promise<PlatformUser[]> {
  const localDb = ensureLocalDatabase();
  const list = [...(localDb.users || [])];

  if (getKvConfig()) {
    const raw = await kvCommand(['HGETALL', 'ai_screening:users']);
    const kvUsers = kvHashToList<PlatformUser>(raw);
    for (const ku of kvUsers) {
      const idx = list.findIndex((u) => u.id === ku.id || u.email.toLowerCase() === ku.email.toLowerCase());
      if (idx >= 0) list[idx] = ku;
      else list.push(ku);
    }
  }

  return list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function getUserById(id: string): Promise<PlatformUser | null> {
  if (getKvConfig()) {
    const raw = await kvCommand<string | null>(['HGET', 'ai_screening:users', id]);
    if (raw) {
      try {
        return JSON.parse(raw) as PlatformUser;
      } catch {
        // fallback
      }
    }
  }
  const db = ensureLocalDatabase();
  return (db.users || []).find((u) => u.id === id) || null;
}

export async function getUserByEmail(email: string): Promise<PlatformUser | null> {
  const norm = email.trim().toLowerCase();
  const users = await getAllUsers();
  return users.find((u) => u.email.trim().toLowerCase() === norm) || null;
}

export async function saveUser(user: PlatformUser): Promise<PlatformUser> {
  const normalized: PlatformUser = {
    ...user,
    email: user.email.trim().toLowerCase(),
    updatedAt: new Date().toISOString(),
  };

  if (getKvConfig()) {
    await kvCommand(['HSET', 'ai_screening:users', normalized.id, JSON.stringify(normalized)]);
  }

  const db = ensureLocalDatabase();
  if (!db.users) db.users = [];
  const idx = db.users.findIndex(
    (u) => u.id === normalized.id || u.email.toLowerCase() === normalized.email
  );
  if (idx >= 0) {
    db.users[idx] = normalized;
  } else {
    db.users.push(normalized);
  }
  saveLocalDatabase(db);
  return normalized;
}

export async function deleteUser(id: string): Promise<boolean> {
  let deleted = false;
  if (getKvConfig()) {
    const count = await kvCommand<number>(['HDEL', 'ai_screening:users', id]);
    if (count && count > 0) deleted = true;
  }
  const db = ensureLocalDatabase();
  const before = (db.users || []).length;
  db.users = (db.users || []).filter((u) => u.id !== id);
  if (db.users.length !== before) {
    saveLocalDatabase(db);
    deleted = true;
  }
  return deleted;
}

export async function getKvConfigBlob(scopeKey: string): Promise<string | null> {
  if (!getKvConfig()) return null;
  return await kvCommand<string | null>(['HGET', 'ai_screening:ai_configs', scopeKey]);
}

export async function setKvConfigBlob(scopeKey: string, value: string): Promise<void> {
  if (!getKvConfig()) return;
  await kvCommand(['HSET', 'ai_screening:ai_configs', scopeKey, value]);
}
