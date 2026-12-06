import { NextRequest, NextResponse } from "next/server";
import {
  getAdminAIConfigAsync,
  getPersonalUserAIConfig,
  saveAdminAIConfigAsync,
  savePersonalUserAIConfig,
} from "@/lib/ai-client";
import { SUPPORTED_MODELS } from "@/types/models";
import { getAuthenticatedUser } from "@/lib/admin-auth";

function maskKeysMap(apiKeys: Record<string, string | undefined>): Record<string, string> {
  const maskedKeys: Record<string, string> = {};
  for (const [provider, key] of Object.entries(apiKeys || {})) {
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
  return maskedKeys;
}

export async function GET() {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
    }

    const isPersonalScope = !actor.isSuperAdmin;
    const config = isPersonalScope
      ? await getPersonalUserAIConfig(actor.id)
      : await getAdminAIConfigAsync();

    const maskedKeys = maskKeysMap(config.apiKeys || {});

    const hasActiveKey = isPersonalScope
      ? {
          google: !!config.apiKeys.google,
          openai: !!config.apiKeys.openai,
          anthropic: !!config.apiKeys.anthropic,
          groq: !!config.apiKeys.groq,
          ollama: true,
          freemodel: !!config.apiKeys.freemodel || (config.apiKeys.anthropic || "").startsWith("fm_"),
        }
      : {
          google: !!config.apiKeys.google || !!process.env.GEMINI_API_KEY,
          openai: !!config.apiKeys.openai || !!process.env.OPENAI_API_KEY,
          anthropic: !!config.apiKeys.anthropic || !!process.env.ANTHROPIC_API_KEY,
          groq: !!config.apiKeys.groq || !!process.env.GROQ_API_KEY,
          ollama: true,
          freemodel:
            !!config.apiKeys.freemodel ||
            !!process.env.FREEMODEL_API_KEY ||
            (config.apiKeys.anthropic || "").startsWith("fm_"),
        };

    return NextResponse.json({
      success: true,
      scope: isPersonalScope ? "personal" : "global",
      ownerName: actor.name,
      ownerEmail: actor.email,
      supportedModels: SUPPORTED_MODELS,
      selectedModelId: config.selectedModelId,
      temperature: config.temperature,
      maskedKeys,
      hasActiveKey,
      updatedAt: config.updatedAt,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json();
    const { selectedModelId, apiKeys, temperature } = body;

    const isPersonalScope = !actor.isSuperAdmin;
    const current = isPersonalScope
      ? await getPersonalUserAIConfig(actor.id)
      : await getAdminAIConfigAsync();

    const updatedKeys = { ...current.apiKeys };

    // Only update provided non-masked keys (empty string clears a personal key intentionally)
    if (apiKeys) {
      for (const [k, v] of Object.entries(apiKeys)) {
        if (typeof v === "string" && !v.includes("••••")) {
          (updatedKeys as any)[k] = v.trim();
        }
      }
    }

    const saved = isPersonalScope
      ? await savePersonalUserAIConfig(actor.id, {
          selectedModelId: selectedModelId || current.selectedModelId,
          apiKeys: updatedKeys,
          temperature: temperature !== undefined ? temperature : current.temperature,
        })
      : await saveAdminAIConfigAsync({
          selectedModelId: selectedModelId || current.selectedModelId,
          apiKeys: updatedKeys,
          temperature: temperature !== undefined ? temperature : current.temperature,
        });

    return NextResponse.json({
      success: true,
      scope: isPersonalScope ? "personal" : "global",
      message: isPersonalScope
        ? "Personal AI model & access tokens saved securely."
        : "Global platform AI configuration updated successfully.",
      selectedModelId: saved.selectedModelId,
      updatedAt: saved.updatedAt,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
