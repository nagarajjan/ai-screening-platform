import fs from 'fs';
import path from 'path';
import { AdminAIConfig, DEFAULT_AI_CONFIG, SUPPORTED_MODELS, AIModelOption } from '@/types/models';

const CONFIG_PATH = path.join(process.cwd(), 'data', 'ai-config.json');

// Get stored admin AI configuration
export function getAdminAIConfig(): AdminAIConfig {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_AI_CONFIG,
        ...parsed,
        apiKeys: {
          ...DEFAULT_AI_CONFIG.apiKeys,
          ...(parsed.apiKeys || {})
        }
      };
    }
  } catch (e) {
    console.warn('Could not read stored ai-config.json:', e);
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

  try {
    const dir = path.dirname(CONFIG_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(updated, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to save ai-config.json:', e);
  }

  return updated;
}

// Universal AI Caller dispatching to the configured provider
export async function callConfiguredAI(
  prompt: string,
  systemInstruction?: string,
  modelOverride?: string
): Promise<{ text: string; modelUsed: string; provider: string } | null> {
  const config = getAdminAIConfig();
  const modelId = modelOverride || config.selectedModelId;
  const modelMeta = SUPPORTED_MODELS.find(m => m.id === modelId) || SUPPORTED_MODELS[0];

  try {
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
    const isFreeModelKey = (config.apiKeys.freemodel || config.apiKeys.anthropic || "").startsWith("fm_");
    if (modelMeta.provider === "freemodel" || (modelMeta.provider === "anthropic" && isFreeModelKey)) {
      const apiKey = config.apiKeys.freemodel || config.apiKeys.anthropic || process.env.FREEMODEL_API_KEY;
      if (apiKey) {
        const modelName = modelMeta.provider === "freemodel" ? modelMeta.id : "claude-haiku-5.5";
        const res = await fetch("https://freemodel.in/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: modelName,
            messages: [
              ...(systemInstruction ? [{ role: "system", content: systemInstruction }] : []),
              { role: "user", content: prompt }
            ],
            response_format: { type: "json_object" },
            temperature: config.temperature ?? 0.2
          })
        });
        if (res.ok) {
          const json = await res.json();
          const text = json.choices?.[0]?.message?.content;
          if (text) return { text, modelUsed: `${modelMeta.name}`, provider: "FreeModel Gateway" };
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

    // 5. Local Ollama Provider (Llama 3 Local)
    if (modelMeta.provider === 'ollama') {
      const baseUrl = config.apiKeys.ollamaBaseUrl || 'http://localhost:11434';
      const res = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3',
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
        if (text) return { text, modelUsed: modelMeta.name, provider: 'Local Ollama (Llama 3)' };
      }
    }
  } catch (err) {
    console.warn(`Universal AI call error for ${modelMeta.name}:`, err);
  }

  return null;
}
