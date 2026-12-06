import { NextRequest, NextResponse } from "next/server";
import { getEffectiveAIConfigForOwner } from "@/lib/ai-client";
import { SUPPORTED_MODELS } from "@/types/models";
import { getAuthenticatedUser } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
    }
    const body = await req.json().catch(() => ({}));
    const config = await getEffectiveAIConfigForOwner(actor.isSuperAdmin ? undefined : actor.id);
    const modelId = body.modelId || config.selectedModelId;
    const modelMeta = SUPPORTED_MODELS.find((m) => m.id === modelId) || SUPPORTED_MODELS[0];

    const testPrompt = "Hello! Please return a JSON object with: { \"status\": \"connected\", \"provider\": \"" + modelMeta.provider + "\" }";

    // 1. Google Gemini
    if (modelMeta.provider === "google") {
      const apiKey = body.apiKey || config.apiKeys.google || process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return NextResponse.json({
          success: false,
          error: "No Google Gemini API key configured. Please enter an API key starting with AIzaSy..."
        });
      }
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelMeta.id}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: testPrompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.1 }
        })
      });
      const latencyMs = Date.now() - startTime;
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        return NextResponse.json({
          success: false,
          latencyMs,
          error: errJson.error?.message || `Google API returned status ${res.status} (${res.statusText})`
        });
      }
      return NextResponse.json({
        success: true,
        latencyMs,
        modelUsed: modelMeta.name,
        provider: "Google AI",
        message: `Successfully connected to ${modelMeta.name}! Latency: ${latencyMs}ms`
      });
    }

    // 2. OpenAI
    if (modelMeta.provider === "openai") {
      const apiKey = body.apiKey || config.apiKeys.openai || process.env.OPENAI_API_KEY;
      if (!apiKey) {
        return NextResponse.json({
          success: false,
          error: "No OpenAI API key configured. Please enter an API key starting with sk-..."
        });
      }
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: modelMeta.id,
          messages: [{ role: "user", content: testPrompt }],
          response_format: { type: "json_object" },
          temperature: modelMeta.id.startsWith("o1") ? undefined : 0.1
        })
      });
      const latencyMs = Date.now() - startTime;
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        return NextResponse.json({
          success: false,
          latencyMs,
          error: errJson.error?.message || `OpenAI API returned status ${res.status} (${res.statusText})`
        });
      }
      return NextResponse.json({
        success: true,
        latencyMs,
        modelUsed: modelMeta.name,
        provider: "OpenAI",
        message: `Successfully connected to ${modelMeta.name}! Latency: ${latencyMs}ms`
      });
    }

    // 3. Groq (Meta Llama)
    if (modelMeta.provider === "groq") {
      const apiKey = body.apiKey || config.apiKeys.groq || process.env.GROQ_API_KEY;
      if (!apiKey) {
        return NextResponse.json({
          success: false,
          error: "No Groq API key configured. Please enter an API key starting with gsk_..."
        });
      }
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: modelMeta.id,
          messages: [{ role: "user", content: testPrompt }],
          response_format: { type: "json_object" },
          temperature: 0.1
        })
      });
      const latencyMs = Date.now() - startTime;
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        return NextResponse.json({
          success: false,
          latencyMs,
          error: errJson.error?.message || `Groq API returned status ${res.status} (${res.statusText})`
        });
      }
      return NextResponse.json({
        success: true,
        latencyMs,
        modelUsed: modelMeta.name,
        provider: "Groq (Meta Llama)",
        message: `Successfully connected to ${modelMeta.name}! Latency: ${latencyMs}ms`
      });
    }

    // 4. Anthropic & FreeModel Gateway
    const isFreeModel = modelMeta.provider === "freemodel" || (body.apiKey || config.apiKeys.anthropic || config.apiKeys.freemodel || "").startsWith("fm_");
    if (isFreeModel) {
      const apiKey = body.apiKey || config.apiKeys.freemodel || config.apiKeys.anthropic || process.env.FREEMODEL_API_KEY;
      if (!apiKey) {
        return NextResponse.json({
          success: false,
          error: "No FreeModel API key configured. Please enter your key starting with fm_..."
        });
      }
      const modelName = modelMeta.provider === "freemodel" ? modelMeta.id : "claude-haiku-5.5";
      const res = await fetch("https://freemodel.in/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: modelName,
          messages: [{ role: "user", content: testPrompt }],
          response_format: { type: "json_object" }
        })
      });
      const latencyMs = Date.now() - startTime;
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        return NextResponse.json({
          success: false,
          latencyMs,
          error: errJson.error?.message || `FreeModel Gateway returned status ${res.status} (${res.statusText})`
        });
      }
      return NextResponse.json({
        success: true,
        latencyMs,
        modelUsed: `${modelMeta.name}`,
        provider: "FreeModel Gateway",
        message: `Successfully connected to ${modelMeta.name} via FreeModel! Latency: ${latencyMs}ms`
      });
    }

    if (modelMeta.provider === "anthropic") {
      const apiKey = body.apiKey || config.apiKeys.anthropic || process.env.ANTHROPIC_API_KEY;
      if (!apiKey) {
        return NextResponse.json({
          success: false,
          error: "No Anthropic API key configured. Please enter an API key starting with sk-ant-..."
        });
      }
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: modelMeta.id,
          messages: [{ role: "user", content: testPrompt }],
          max_tokens: 100,
          temperature: 0.1
        })
      });
      const latencyMs = Date.now() - startTime;
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        return NextResponse.json({
          success: false,
          latencyMs,
          error: errJson.error?.message || `Anthropic API returned status ${res.status} (${res.statusText})`
        });
      }
      return NextResponse.json({
        success: true,
        latencyMs,
        modelUsed: modelMeta.name,
        provider: "Anthropic",
        message: `Successfully connected to ${modelMeta.name}! Latency: ${latencyMs}ms`
      });
    }

    // 5. Local Ollama
    if (modelMeta.provider === "ollama") {
      const baseUrl = body.apiKey || config.apiKeys.ollamaBaseUrl || "http://localhost:11434";
      try {
        const res = await fetch(`${baseUrl}/api/tags`, { method: "GET" });
        const latencyMs = Date.now() - startTime;
        if (!res.ok) {
          return NextResponse.json({
            success: false,
            latencyMs,
            error: `Ollama returned status ${res.status} at ${baseUrl}. Ensure Ollama daemon is running.`
          });
        }
        const json = await res.json().catch(() => ({}));
        const availableModels = (json.models || []).map((m: any) => m.name).join(", ");
        return NextResponse.json({
          success: true,
          latencyMs,
          modelUsed: modelMeta.name,
          provider: "Local Ollama",
          message: `Connected to local Ollama (${baseUrl})! Available models: ${availableModels || "None"}. Latency: ${latencyMs}ms`
        });
      } catch (err: any) {
        return NextResponse.json({
          success: false,
          latencyMs: Date.now() - startTime,
          error: `Could not connect to Ollama at ${baseUrl}: ${err.message}. Make sure 'ollama serve' is running locally.`
        });
      }
    }

    return NextResponse.json({
      success: false,
      error: `Unsupported provider: ${modelMeta.provider}`
    });
  } catch (e: any) {
    return NextResponse.json({
      success: false,
      error: e.message || "Failed to test model connection."
    }, { status: 500 });
  }
}
