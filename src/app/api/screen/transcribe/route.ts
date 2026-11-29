import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio") as Blob | null;
    const questionText = formData.get("question") as string || "";

    if (!audioFile) {
      return NextResponse.json({ error: "No audio file received" }, { status: 400 });
    }

    const buffer = Buffer.from(await audioFile.arrayBuffer());
    const base64Audio = buffer.toString("base64");
    const mimeType = audioFile.type || "audio/webm";

    // Use Gemini audio transcription if GEMINI_API_KEY available
    if (process.env.GEMINI_API_KEY) {
      try {
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [
            {
              parts: [
                {
                  inlineData: {
                    mimeType: mimeType.split(";")[0],
                    data: base64Audio
                  }
                },
                {
                  text: `Please transcribe exactly what the speaker says in this audio clip. The speaker is answering this screening question: "${questionText}". Return ONLY the raw transcript text, with no explanations or timestamps.`
                }
              ]
            }
          ]
        });

        const transcript = response.text?.trim() || "";
        if (transcript) {
          return NextResponse.json({ transcript });
        }
      } catch (geminiErr) {
        console.warn("Gemini audio transcription fallback:", geminiErr);
      }
    }

    // If no API key or audio was silent/unintelligible, return empty transcript so system does not invent answers
    return NextResponse.json({
      transcript: "",
      message: "No clear speech detected in recording. Please speak clearly into your microphone or type your answer."
    });
  } catch (error: any) {
    console.error("Transcribe API error:", error);
    return NextResponse.json({ error: error.message || "Failed to transcribe" }, { status: 500 });
  }
}
