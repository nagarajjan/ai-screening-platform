import { NextRequest, NextResponse } from "next/server";
import { getEffectiveAIConfigForOwner } from "@/lib/ai-client";
import { getCampaignBySlug, getSessionById } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio") as Blob | null;
    const questionText = (formData.get("question") as string) || "";
    const sessionId = (formData.get("sessionId") as string) || "";
    const campaignSlug = (formData.get("campaignSlug") as string) || "";

    if (!audioFile) {
      return NextResponse.json({ error: "No audio file received" }, { status: 400 });
    }

    const session = sessionId ? await getSessionById(sessionId) : null;
    const slug = campaignSlug || session?.campaignSlug || "";
    const campaign = slug ? await getCampaignBySlug(slug) : null;
    const config = await getEffectiveAIConfigForOwner(campaign?.ownerUserId || session?.ownerUserId);
    const geminiKey = config.apiKeys.google || process.env.GEMINI_API_KEY;
    const groqKey = config.apiKeys.groq || process.env.GROQ_API_KEY;
    const openaiKey = config.apiKeys.openai || process.env.OPENAI_API_KEY;

    // 1. Try Gemini REST API audio transcription if key available
    if (geminiKey) {
      try {
        const buffer = Buffer.from(await audioFile.arrayBuffer());
        const base64Audio = buffer.toString("base64");
        const mimeType = (audioFile.type || "audio/webm").split(";")[0];

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { inlineData: { mimeType, data: base64Audio } },
                    {
                      text: `Please transcribe exactly what the speaker says in this audio clip. The speaker is answering this screening question: "${questionText}". Return ONLY the raw transcript text, with no explanations or timestamps.`,
                    },
                  ],
                },
              ],
            }),
          }
        );

        if (response.ok) {
          const data = await response.json();
          const transcript = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
          if (transcript) {
            return NextResponse.json({ transcript, provider: "gemini" });
          }
        }
      } catch (geminiErr) {
        console.warn("Gemini audio transcription fallback:", geminiErr);
      }
    }

    // 2. Try Groq Whisper if key available
    if (groqKey) {
      try {
        const fd = new FormData();
        fd.append("file", audioFile, "recording.webm");
        fd.append("model", "whisper-large-v3-turbo");
        const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
          method: "POST",
          headers: { Authorization: `Bearer ${groqKey}` },
          body: fd,
        });
        if (res.ok) {
          const data = await res.json();
          const transcript = data.text?.trim() || "";
          if (transcript) {
            return NextResponse.json({ transcript, provider: "groq" });
          }
        }
      } catch (groqErr) {
        console.warn("Groq audio transcription fallback:", groqErr);
      }
    }

    // 3. Try OpenAI Whisper if key available
    if (openaiKey) {
      try {
        const fd = new FormData();
        fd.append("file", audioFile, "recording.webm");
        fd.append("model", "whisper-1");
        const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
          method: "POST",
          headers: { Authorization: `Bearer ${openaiKey}` },
          body: fd,
        });
        if (res.ok) {
          const data = await res.json();
          const transcript = data.text?.trim() || "";
          if (transcript) {
            return NextResponse.json({ transcript, provider: "openai" });
          }
        }
      } catch (openaiErr) {
        console.warn("OpenAI audio transcription fallback:", openaiErr);
      }
    }

    const hasSttKey = Boolean(geminiKey || groqKey || openaiKey);
    return NextResponse.json({
      transcript: "",
      reason: hasSttKey ? "empty_audio" : "no_stt_provider",
      message: hasSttKey
        ? "No clear speech detected in recording. Please speak clearly or type your answer."
        : "Voice audio recorded. Live speech-to-text requires Chrome/Edge/Safari browser dictation or a Gemini/OpenAI/Groq API key.",
    });
  } catch (error: any) {
    console.error("Transcribe API error:", error);
    return NextResponse.json({ error: error.message || "Failed to transcribe" }, { status: 500 });
  }
}
