export type AIProvider = 'google' | 'openai' | 'anthropic' | 'groq' | 'ollama' | 'freemodel';

export interface AIModelOption {
  id: string;
  name: string;
  provider: AIProvider;
  contextWindow: string;
  description: string;
  isPopular?: boolean;
}

export const SUPPORTED_MODELS: AIModelOption[] = [
  // FreeModel Gateway (Claude & Advanced Reasoning Hub)
  {
    id: 'claude-haiku-5.5',
    name: 'Claude Haiku 5.5 (FreeModel)',
    provider: 'freemodel',
    contextWindow: '1M tokens',
    description: 'Anthropic high-speed reasoning model via FreeModel gateway. Instant responsiveness and deep nuance.',
    isPopular: true
  },
  {
    id: 'deepseek-v4.1-flash-1017',
    name: 'DeepSeek V4.1 Flash (FreeModel)',
    provider: 'freemodel',
    contextWindow: '1M tokens',
    description: 'High-speed reasoning and deep rubric evaluation via FreeModel gateway.',
    isPopular: true
  },
  {
    id: 'grok-4.7',
    name: 'Grok 4.7 (FreeModel)',
    provider: 'freemodel',
    contextWindow: '500k tokens',
    description: 'Latest Grok frontier reasoning model via FreeModel gateway.'
  },
  {
    id: 'gpt-6-luna',
    name: 'GPT-6 Luna (FreeModel)',
    provider: 'freemodel',
    contextWindow: '1M tokens',
    description: 'Next-generation intelligent reasoning model via FreeModel gateway.'
  },

  // Google AI
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'google',
    contextWindow: '1M tokens',
    description: 'Ultra-fast sub-second responses, ideal for real-time live voice interviews and answer digestion.',
    isPopular: true
  },
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    provider: 'google',
    contextWindow: '2M tokens',
    description: 'Deep analytical reasoning for exhaustive executive diagnostic reports and rubric scoring.',
    isPopular: true
  },
  {
    id: 'gemini-3-pro',
    name: 'Gemini 3 Pro (Preview)',
    provider: 'google',
    contextWindow: '2M tokens',
    description: 'Next-gen frontier reasoning model for complex multi-pillar clinical and leadership audits.'
  },

  // OpenAI
  {
    id: 'gpt-4o',
    name: 'GPT-4o (Omni)',
    provider: 'openai',
    contextWindow: '128k tokens',
    description: 'High-speed multimodal flagship for conversational screening, audio nuance, and structured JSON.',
    isPopular: true
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o Mini',
    provider: 'openai',
    contextWindow: '128k tokens',
    description: 'Cost-effective high-throughput model for high-volume customer surveys.'
  },
  {
    id: 'o1',
    name: 'OpenAI o1 Reasoning',
    provider: 'openai',
    contextWindow: '200k tokens',
    description: 'Deliberative reasoning model for deep legal intake, ADR causality analysis, and risk scoring.'
  },

  // Llama (Meta via Groq or Local)
  {
    id: 'llama-3.3-70b-versatile',
    name: 'Meta Llama 3.3 70B (Groq)',
    provider: 'groq',
    contextWindow: '128k tokens',
    description: 'Ultra-fast open-weights model hosted on LPUs (500+ tokens/sec) for conversational interviewing.',
    isPopular: true
  },
  {
    id: 'llama-3.1-8b-instant',
    name: 'Meta Llama 3.1 8B (Groq)',
    provider: 'groq',
    contextWindow: '128k tokens',
    description: 'Blazing fast instant turn validation and ASR acronym normalization.'
  },

  // Anthropic Claude
  {
    id: 'claude-3-5-sonnet',
    name: 'Claude 3.5 Sonnet',
    provider: 'anthropic',
    contextWindow: '200k tokens',
    description: 'Nuanced conversational tone and high-fidelity rubric scorecard evaluation.',
    isPopular: true
  },

  // Ollama (Self-Hosted / Local Private Models)
  {
    id: 'ollama-llama3',
    name: 'Ollama Local — Llama 3 (8B)',
    provider: 'ollama',
    contextWindow: '8k tokens',
    description: '100% private on-premises AI inference for strict compliance & PII isolation.',
    isPopular: true
  },
  {
    id: 'ollama-llama3.2',
    name: 'Ollama Local — Llama 3.2',
    provider: 'ollama',
    contextWindow: '128k tokens',
    description: 'Lightweight local Meta Llama 3.2 via Ollama (localhost:11434).'
  },
  {
    id: 'ollama-qwen2.5',
    name: 'Ollama Local — Qwen 2.5',
    provider: 'ollama',
    contextWindow: '32k tokens',
    description: 'High-accuracy multilingual local reasoning via Ollama.'
  },
  {
    id: 'ollama-mistral',
    name: 'Ollama Local — Mistral 7B',
    provider: 'ollama',
    contextWindow: '32k tokens',
    description: 'Fast structured JSON local model via Ollama.'
  }
];

export interface AdminAIConfig {
  selectedModelId: string;
  apiKeys: {
    google?: string;
    openai?: string;
    anthropic?: string;
    groq?: string;
    ollamaBaseUrl?: string;
    freemodel?: string;
  };
  temperature?: number;
  updatedAt: string;
}

export const DEFAULT_AI_CONFIG: AdminAIConfig = {
  selectedModelId: 'claude-haiku-5.5',
  apiKeys: {
    google: process.env.GEMINI_API_KEY || '',
    openai: process.env.OPENAI_API_KEY || '',
    anthropic: process.env.ANTHROPIC_API_KEY || '',
    groq: process.env.GROQ_API_KEY || '',
    ollamaBaseUrl: 'http://localhost:11434',
    freemodel: process.env.FREEMODEL_API_KEY || ''
  },
  temperature: 0.2,
  updatedAt: new Date().toISOString()
};
