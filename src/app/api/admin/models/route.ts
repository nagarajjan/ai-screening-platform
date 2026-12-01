import { NextRequest, NextResponse } from "next/server";
import { getAdminAIConfig, saveAdminAIConfig } from "@/lib/ai-client";
import { SUPPORTED_MODELS } from "@/types/models";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ success: false, error: "Administrator authentication required" }, { status: 401 });
    }
    const config = getAdminAIConfig();

    // Mask API keys for security in UI responses (e.g. sk-...abcd)
    const maskedKeys: Record<string, string> = {};
    for (const [provider, key] of Object.entries(config.apiKeys || {})) {
      if (!key) {
        maskedKeys[provider] = "";
      } else if (provider === "ollamaBaseUrl") {
        maskedKeys[provider] = key;
      } else if (key.length <= 8) {
        maskedKeys[provider] = "••••••••";
      } else {
        maskedKeys[provider] = `${key.slice(0, 4)}••••${key.slice(-4)}`;
      }
    }

    return NextResponse.json({
      success: true,
      supportedModels: SUPPORTED_MODELS,
      selectedModelId: config.selectedModelId,
      temperature: config.temperature,
      maskedKeys,
      hasActiveKey: {
        google: !!config.apiKeys.google || !!process.env.GEMINI_API_KEY,
        openai: !!config.apiKeys.openai || !!process.env.OPENAI_API_KEY,
        anthropic: !!config.apiKeys.anthropic || !!process.env.ANTHROPIC_API_KEY,
        groq: !!config.apiKeys.groq || !!process.env.GROQ_API_KEY,
        ollama: true,
        freemodel: !!config.apiKeys.freemodel || (config.apiKeys.anthropic || "").startsWith("fm_")
      },
      updatedAt: config.updatedAt
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ success: false, error: "Administrator authentication required" }, { status: 401 });
    }
    const body = await req.json();
    const { selectedModelId, apiKeys, temperature } = body;

    const current = getAdminAIConfig();
    const updatedKeys = { ...current.apiKeys };

    // Only update provided non-masked keys
    if (apiKeys) {
      for (const [k, v] of Object.entries(apiKeys)) {
        if (typeof v === "string" && !v.includes("••••")) {
          (updatedKeys as any)[k] = v.trim();
        }
      }
    }

    const saved = saveAdminAIConfig({
      selectedModelId: selectedModelId || current.selectedModelId,
      apiKeys: updatedKeys,
      temperature: temperature !== undefined ? temperature : current.temperature
    });

    return NextResponse.json({
      success: true,
      message: "AI configuration updated successfully",
      selectedModelId: saved.selectedModelId,
      updatedAt: saved.updatedAt
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
