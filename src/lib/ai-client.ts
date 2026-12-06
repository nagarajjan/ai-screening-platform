import fs from 'fs';
import path from 'path';
import { AdminAIConfig, DEFAULT_AI_CONFIG, SUPPORTED_MODELS } from '@/types/models';
import { getKvConfigBlob, setKvConfigBlob } from '@/lib/db';
import { decryptSecretJson, encryptSecretJson } from '@/lib/admin-auth';

const PROJECT_CONFIG_PATH = path.join(process.cwd(), 'data', 'ai-config.json');
const TMP_CONFIG_PATH = '/tmp/ai-screening-ai-config.json';
const PROJECT_USER_CONFIG_PATH = path.join(process.cwd(), 'data', 'user-ai-configs.json');
const TMP_USER_CONFIG_PATH = '/tmp/ai-screening-user-ai-configs.json';

declare global {
  // eslint-disable-next-line no-var
  var __aiScreeningConfigCache: AdminAIConfig | undefined;
  // eslint-disable-next-line no-var
  var __aiScreeningUserConfigCache: Record<string, AdminAIConfig> | undefined;
}

function getActivePath(projectPath: string, tmpPath: string): string {
  if (process.env.VERCEL === '1') return tmpPath;
  try {
    const dir = path.dirname(projectPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
    return projectPath;
  } catch {
    return tmpPath;
  }
}

function normalizeUserConfigMap(rawMap: Record<string, any>): Record<string, AdminAIConfig> {
  const out: Record<string, AdminAIConfig> = {};
  for (const [uid, entry] of Object.entries(rawMap || {})) {
    const decoded = typeof entry === 'string' ? decryptSecretJson<AdminAIConfig>(entry) : (entry as AdminAIConfig);
    if (decoded && typeof decoded === 'object') {
      out[uid] = {
        selectedModelId: decoded.selectedModelId || DEFAULT_AI_CONFIG.selectedModelId,
        temperature: decoded.temperature ?? DEFAULT_AI_CONFIG.temperature,
        apiKeys: { ...(decoded.apiKeys || {}) },
        updatedAt: decoded.updatedAt || new Date().toISOString(),
      };
    }
  }
  return out;
}

function readLocalUserConfigMap(): Record<string, AdminAIConfig> {
  if (globalThis.__aiScreeningUserConfigCache) {
    return globalThis.__aiScreeningUserConfigCache;
  }
  for (const candidate of [TMP_USER_CONFIG_PATH, PROJECT_USER_CONFIG_PATH]) {
    try {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(fs.readFileSync(candidate, 'utf-8'));
        const map = normalizeUserConfigMap(parsed);
        globalThis.__aiScreeningUserConfigCache = map;
        return map;
      }
    } catch {
      // fallback
    }
  }
  globalThis.__aiScreeningUserConfigCache = {};
  return {};
}

function writeLocalUserConfigMap(map: Record<string, AdminAIConfig>): void {
  globalThis.__aiScreeningUserConfigCache = map;
  const encryptedRecord: Record<string, string> = {};
  for (const [uid, cfg] of Object.entries(map)) {
    encryptedRecord[uid] = encryptSecretJson(cfg);
  }
  const targetPath = getActivePath(PROJECT_USER_CONFIG_PATH, TMP_USER_CONFIG_PATH);
  try {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(targetPath, JSON.stringify(encryptedRecord, null, 2), 'utf-8');
  } catch (e) {
    console.warn(`Failed to write user ai configs to ${targetPath}:`, e);
  }
}

// Get stored global admin AI configuration (Sync baseline)
export function getAdminAIConfig(): AdminAIConfig {
  if (globalThis.__aiScreeningConfigCache) {
    return globalThis.__aiScreeningConfigCache;
  }

  for (const candidatePath of [TMP_CONFIG_PATH, PROJECT_CONFIG_PATH]) {
    try {
      if (fs.existsSync(candidatePath)) {
        const raw = fs.readFileSync(candidatePath, 'utf-8');
        const parsed = JSON.parse(raw);
        const merged: AdminAIConfig = {
          ...DEFAULT_AI_CONFIG,
          ...parsed,
          apiKeys: {
            ...DEFAULT_AI_CONFIG.apiKeys,
            ...(parsed.apiKeys || {}),
            google: parsed.apiKeys?.google || process.env.GEMINI_API_KEY || '',
            openai: parsed.apiKeys?.openai || process.env.OPENAI_API_KEY || '',
            anthropic: parsed.apiKeys?.anthropic || process.env.ANTHROPIC_API_KEY || '',
            groq: parsed.apiKeys?.groq || process.env.GROQ_API_KEY || '',
            freemodel: parsed.apiKeys?.freemodel || process.env.FREEMODEL_API_KEY || DEFAULT_AI_CONFIG.apiKeys.freemodel || '',
          }
        };
        globalThis.__aiScreeningConfigCache = merged;
        return merged;
      }
    } catch (e) {
      console.warn(`Could not read stored ai-config at ${candidatePath}:`, e);
    }
  }
  return DEFAULT_AI_CONFIG;
}

export async function getAdminAIConfigAsync(): Promise<AdminAIConfig> {
  try {
    const kvBlob = await getKvConfigBlob('global');
    if (kvBlob) {
      const decoded = decryptSecretJson<AdminAIConfig>(kvBlob);
      if (decoded) {
        const merged: AdminAIConfig = {
          ...DEFAULT_AI_CONFIG,
          ...decoded,
          apiKeys: {
            ...DEFAULT_AI_CONFIG.apiKeys,
            ...(decoded.apiKeys || {}),
            google: decoded.apiKeys?.google || process.env.GEMINI_API_KEY || '',
            openai: decoded.apiKeys?.openai || process.env.OPENAI_API_KEY || '',
            anthropic: decoded.apiKeys?.anthropic || process.env.ANTHROPIC_API_KEY || '',
            groq: decoded.apiKeys?.groq || process.env.GROQ_API_KEY || '',
            freemodel: decoded.apiKeys?.freemodel || process.env.FREEMODEL_API_KEY || DEFAULT_AI_CONFIG.apiKeys.freemodel || '',
          },
        };
        globalThis.__aiScreeningConfigCache = merged;
        return merged;
      }
    }
  } catch {
    // fallback
  }
  return getAdminAIConfig();
}

// Save global admin AI configuration
export function saveAdminAIConfig(config: Partial<AdminAIConfig>): AdminAIConfig {
  const current = getAdminAIConfig();
  const updated: AdminAIConfig = {
    ...current,
    ...config,
    apiKeys: {
      ...current.apiKeys,
      ...(config.apiKeys || {})
    },
    updatedAt: new Date().toISOString()
  };

  globalThis.__aiScreeningConfigCache = updated;

  const targetPath = getActivePath(PROJECT_CONFIG_PATH, TMP_CONFIG_PATH);
  try {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(targetPath, JSON.stringify(updated, null, 2), 'utf-8');
  } catch (e) {
    console.warn(`Failed to save ai-config to ${targetPath}:`, e);
  }

  return updated;
}

export async function saveAdminAIConfigAsync(config: Partial<AdminAIConfig>): Promise<AdminAIConfig> {
  const updated = saveAdminAIConfig(config);
  try {
    await setKvConfigBlob('global', encryptSecretJson(updated));
  } catch (e) {
    console.warn('Failed persisting global ai-config to KV:', e);
  }
  return updated;
}

/**
 * Retrieve a Normal User's isolated personal AI configuration (never exposes global/other users' keys).
 */
export async function getPersonalUserAIConfig(userId: string): Promise<AdminAIConfig> {
  try {
    const kvBlob = await getKvConfigBlob(`user:${userId}`);
    if (kvBlob) {
      const decoded = decryptSecretJson<AdminAIConfig>(kvBlob);
      if (decoded) {
        const clean: AdminAIConfig = {
          selectedModelId: decoded.selectedModelId || DEFAULT_AI_CONFIG.selectedModelId,
          temperature: decoded.temperature ?? DEFAULT_AI_CONFIG.temperature,
          apiKeys: { ...(decoded.apiKeys || {}) },
          updatedAt: decoded.updatedAt || new Date().toISOString(),
        };
        const map = readLocalUserConfigMap();
        map[userId] = clean;
        globalThis.__aiScreeningUserConfigCache = map;
        return clean;
      }
    }
  } catch {
    // fallback
  }

  const localMap = readLocalUserConfigMap();
  if (localMap[userId]) {
    return localMap[userId];
  }
  return {
    selectedModelId: DEFAULT_AI_CONFIG.selectedModelId,
    temperature: DEFAULT_AI_CONFIG.temperature,
    apiKeys: {
      ollamaBaseUrl: 'http://localhost:11434',
    },
    updatedAt: new Date().toISOString(),
  };
}

export async function savePersonalUserAIConfig(
  userId: string,
  patch: Partial<AdminAIConfig>
): Promise<AdminAIConfig> {
  const current = await getPersonalUserAIConfig(userId);
  const updated: AdminAIConfig = {
    selectedModelId: patch.selectedModelId || current.selectedModelId || DEFAULT_AI_CONFIG.selectedModelId,
    temperature: patch.temperature !== undefined ? patch.temperature : current.temperature,
    apiKeys: {
      ...current.apiKeys,
      ...(patch.apiKeys || {}),
    },
    updatedAt: new Date().toISOString(),
  };

  const map = readLocalUserConfigMap();
  map[userId] = updated;
  writeLocalUserConfigMap(map);

  try {
    await setKvConfigBlob(`user:${userId}`, encryptSecretJson(updated));
  } catch (e) {
    console.warn(`Failed persisting personal AI config for ${userId} to KV:`, e);
  }

  return updated;
}

/**
 * Resolves effective execution config for a campaign owner:
 * personal saved keys take priority; empty keys gracefully fall back to platform global/env config.
 */
export async function getEffectiveAIConfigForOwner(ownerUserId?: string): Promise<AdminAIConfig> {
  const globalCfg = await getAdminAIConfigAsync();
  if (!ownerUserId || ownerUserId === 'super-admin') {
    return globalCfg;
  }

  const personal = await getPersonalUserAIConfig(ownerUserId);
  return {
    selectedModelId: personal.selectedModelId || globalCfg.selectedModelId,
    temperature: personal.temperature ?? globalCfg.temperature,
    apiKeys: {
      google: personal.apiKeys.google || globalCfg.apiKeys.google,
      openai: personal.apiKeys.openai || globalCfg.apiKeys.openai,
      anthropic: personal.apiKeys.anthropic || globalCfg.apiKeys.anthropic,
      groq: personal.apiKeys.groq || globalCfg.apiKeys.groq,
      freemodel: personal.apiKeys.freemodel || globalCfg.apiKeys.freemodel,
      ollamaBaseUrl: personal.apiKeys.ollamaBaseUrl || globalCfg.apiKeys.ollamaBaseUrl,
    },
    updatedAt: personal.updatedAt || globalCfg.updatedAt,
  };
}

async function invokeModel(
  modelId: string,
  prompt: string,
  systemInstruction: string | undefined,
  config: AdminAIConfig,
  ollamaOptions?: { ollamaModelTag?: string; ollamaBaseUrl?: string }
): Promise<{ text: string; modelUsed: string; provider: string } | null> {
  const matchedMeta = SUPPORTED_MODELS.find(m => m.id === modelId);
  const isCustomOllama = modelId.startsWith('ollama-') || modelId.startsWith('ollama:');
  const modelMeta = matchedMeta || (isCustomOllama
    ? {
        id: modelId,
        name: `Ollama (${ollamaOptions?.ollamaModelTag || modelId.replace(/^ollama[:-]/, '')})`,
        provider: 'ollama' as const,
        contextWindow: '32k tokens',
        description: 'Custom Ollama local model',
      }
    : SUPPORTED_MODELS[0]);

  // 1. Google Gemini Provider
  if (modelMeta.provider === 'google') {
    const apiKey = config.apiKeys.google || process.env.GEMINI_API_KEY;
    if (apiKey) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelMeta.id}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
          generationConfig: { responseMimeType: 'application/json', temperature: config.temperature ?? 0.2 }
        })
      });
      if (res.ok) {
        const json = await res.json();
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return { text, modelUsed: modelMeta.name, provider: 'Google AI' };
      }
    }
  }

  // 2. OpenAI Provider (GPT-4o, GPT-4o Mini, o1)
  if (modelMeta.provider === 'openai') {
    const apiKey = config.apiKeys.openai || process.env.OPENAI_API_KEY;
    if (apiKey) {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: modelMeta.id,
          messages: [
            ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
            { role: 'user', content: prompt }
          ],
          response_format: { type: 'json_object' },
          temperature: modelMeta.id.startsWith('o1') ? undefined : (config.temperature ?? 0.2)
        })
      });
      if (res.ok) {
        const json = await res.json();
        const text = json.choices?.[0]?.message?.content;
        if (text) return { text, modelUsed: modelMeta.name, provider: 'OpenAI' };
      }
    }
  }

  // 3. Groq Provider (Meta Llama 3.3 70B, Llama 3.1 8B)
  if (modelMeta.provider === 'groq') {
    const apiKey = config.apiKeys.groq || process.env.GROQ_API_KEY;
    if (apiKey) {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: modelMeta.id,
          messages: [
            ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
            { role: 'user', content: prompt }
          ],
          response_format: { type: 'json_object' },
          temperature: config.temperature ?? 0.2
        })
      });
      if (res.ok) {
        const json = await res.json();
        const text = json.choices?.[0]?.message?.content;
        if (text) return { text, modelUsed: modelMeta.name, provider: 'Groq (Meta Llama)' };
      }
    }
  }

  // 4. Anthropic Claude / FreeModel Gateway Provider
  const isFreeModelKey = (config.apiKeys.freemodel || config.apiKeys.anthropic || process.env.FREEMODEL_API_KEY || '').startsWith('fm_');
  if (modelMeta.provider === 'freemodel' || (modelMeta.provider === 'anthropic' && isFreeModelKey)) {
    const apiKey = config.apiKeys.freemodel || config.apiKeys.anthropic || process.env.FREEMODEL_API_KEY;
    if (apiKey) {
      const modelName = modelMeta.provider === 'freemodel' ? modelMeta.id : 'claude-haiku-5.5';
      const res = await fetch('https://freemodel.in/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: modelName,
          messages: [
            ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
            { role: 'user', content: prompt }
          ],
          response_format: { type: 'json_object' },
          temperature: config.temperature ?? 0.2
        })
      });
      if (res.ok) {
        const json = await res.json();
        const text = json.choices?.[0]?.message?.content;
        if (text) return { text, modelUsed: `${modelMeta.name}`, provider: 'FreeModel Gateway' };
      }
    }
  } else if (modelMeta.provider === 'anthropic') {
    const apiKey = config.apiKeys.anthropic || process.env.ANTHROPIC_API_KEY;
    if (apiKey) {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: modelMeta.id,
          system: systemInstruction || undefined,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 4096,
          temperature: config.temperature ?? 0.2
        })
      });
      if (res.ok) {
        const json = await res.json();
        const text = json.content?.[0]?.text;
        if (text) return { text, modelUsed: modelMeta.name, provider: 'Anthropic' };
      }
    }
  }

  // 5. Local Ollama Provider (Privacy-Preserving Local Inference)
  if (modelMeta.provider === 'ollama') {
    const baseUrl = (ollamaOptions?.ollamaBaseUrl || config.apiKeys.ollamaBaseUrl || process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/$/, '');
    const ollamaModel = ollamaOptions?.ollamaModelTag?.trim() || modelId.replace(/^ollama[:-]/, '') || 'llama3';
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: ollamaModel,
        format: 'json',
        messages: [
          ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
          { role: 'user', content: prompt }
        ],
        stream: false
      })
    });
    if (res.ok) {
      const json = await res.json();
      const text = json.message?.content;
      if (text) return { text, modelUsed: `Ollama (${ollamaModel})`, provider: 'Local Ollama' };
    }
  }

  return null;
}

// Universal AI Caller dispatching to the configured, user-owned, or campaign-bound provider
export async function callConfiguredAI(
  prompt: string,
  systemInstruction?: string,
  modelOverride?: string,
  ollamaOptions?: { ollamaModelTag?: string; ollamaBaseUrl?: string },
  ownerUserId?: string
): Promise<{ text: string; modelUsed: string; provider: string } | null> {
  const config = await getEffectiveAIConfigForOwner(ownerUserId);
  const primaryModelId = modelOverride || config.selectedModelId;

  // If campaign explicitly binds Local Ollama, keep execution strictly local/private (no silent cloud fallback)
  if (primaryModelId.startsWith('ollama-') || primaryModelId.startsWith('ollama:')) {
    try {
      return await invokeModel(primaryModelId, prompt, systemInstruction, config, ollamaOptions);
    } catch (err) {
      console.warn(`Local Ollama call failed for ${primaryModelId}:`, err);
      return null;
    }
  }

  const fallbackOrder = [
    primaryModelId,
    'claude-haiku-5.5',
    'gemini-2.5-flash',
    'gpt-4o-mini',
    'llama-3.3-70b-versatile',
  ];

  const tried = new Set<string>();
  for (const candidateId of fallbackOrder) {
    if (!candidateId || tried.has(candidateId)) continue;
    tried.add(candidateId);
    try {
      const result = await invokeModel(candidateId, prompt, systemInstruction, config, ollamaOptions);
      if (result) return result;
    } catch (err) {
      console.warn(`Universal AI call error for ${candidateId}:`, err);
    }
  }

  return null;
}
