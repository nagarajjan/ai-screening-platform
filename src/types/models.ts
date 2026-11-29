export type AIProvider = 'google' | 'openai' | 'anthropic' | 'groq' | 'ollama';

export interface AIModelOption {
  id: string;
  name: string;
  provider: AIProvider;
  contextWindow: string;
  description: string;
  isPopular?: boolean;
}

export const SUPPORTED_MODELS: AIModelOption[] = [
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

  // Ollama (Self-Hosted / Local Llama)
  {
    id: 'ollama-llama3',
    name: 'Llama 3 (Local Ollama: localhost:11434)',
    provider: 'ollama',
    contextWindow: '8k tokens',
    description: '100% on-premises private AI inference for strict compliance and air-gapped environments.'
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
  };
  temperature?: number;
  updatedAt: string;
}

export const DEFAULT_AI_CONFIG: AdminAIConfig = {
  selectedModelId: 'gemini-2.5-flash',
  apiKeys: {
    google: process.env.GEMINI_API_KEY || '',
    openai: process.env.OPENAI_API_KEY || '',
    anthropic: process.env.ANTHROPIC_API_KEY || '',
    groq: process.env.GROQ_API_KEY || '',
    ollamaBaseUrl: 'http://localhost:11434'
  },
  temperature: 0.2,
  updatedAt: new Date().toISOString()
};
