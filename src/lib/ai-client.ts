import fs from 'fs';
import path from 'path';
import { AdminAIConfig, DEFAULT_AI_CONFIG, SUPPORTED_MODELS } from '@/types/models';

const PROJECT_CONFIG_PATH = path.join(process.cwd(), 'data', 'ai-config.json');
const TMP_CONFIG_PATH = '/tmp/ai-screening-ai-config.json';

declare global {
  // eslint-disable-next-line no-var
  var __aiScreeningConfigCache: AdminAIConfig | undefined;
}

function getActiveConfigPath(): string {
  try {
    const dir = path.dirname(PROJECT_CONFIG_PATH);
    if (fs.existsSync(dir)) {
      fs.accessSync(dir, fs.constants.W_OK);
      return PROJECT_CONFIG_PATH;
    }
  } catch {
    // Read-only deployment filesystem (e.g. Vercel /var/task)
  }
  return TMP_CONFIG_PATH;
}

// Get stored admin AI configuration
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

// Save admin AI configuration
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

  const targetPath = getActiveConfigPath();
  try {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(targetPath, JSON.stringify(updated, null, 2), 'utf-8');
  } catch (e) {
    console.warn(`Failed to save ai-config to ${targetPath}:`, e);
  }

  return updated;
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

// Universal AI Caller dispatching to the configured or campaign-bound provider
export async function callConfiguredAI(
  prompt: string,
  systemInstruction?: string,
  modelOverride?: string,
  ollamaOptions?: { ollamaModelTag?: string; ollamaBaseUrl?: string }
): Promise<{ text: string; modelUsed: string; provider: string } | null> {
  const config = getAdminAIConfig();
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
