"use client";

import React, { useState, useRef, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Mic,
  MicOff,
  Send,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Volume2,
  FileText,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Compass,
  MessageSquare,
  Award,
  FastForward,
  UserCheck,
  ExternalLink
} from "lucide-react";

export interface GatekeeperField {
  id: string;
  label: string;
  type: "select" | "multi_select" | "boolean" | "numeric" | "regex_text";
  options?: string[];
  placeholder?: string;
  required?: boolean;
  hard_stop?: boolean;
  hard_stop_operator?:
    | "equals"
    | "not_equals"
    | "includes"
    | "not_includes"
    | "greater_than"
    | "less_than"
    | "matches_regex";
  hard_stop_value?: any;
  disqualify_reason?: string;
}

/**
 * Evaluates whether a Stage 1 Gatekeeper response violates a configured hard-stop rule.
 * Respects explicit `hard_stop_operator` + `hard_stop_value` (e.g. `equals: true` for emergency triggers)
 * and falls back safely to `boolean === false` when no explicit rule value is provided.
 */
function evaluateGatekeeperHardStop(field: GatekeeperField, val: any): boolean {
  if (!field.hard_stop) return false;
  if (val === undefined || val === null || val === "") return false;

  const operator =
    field.hard_stop_operator ||
    (field.type === "boolean" ? "equals" : "not_equals");

  const targetValue =
    field.hard_stop_value !== undefined
      ? field.hard_stop_value
      : field.type === "boolean"
      ? false
      : undefined;

  if (targetValue === undefined) return false;

  switch (operator) {
    case "equals":
      return val === targetValue;
    case "not_equals":
      return val !== targetValue;
    case "less_than": {
      const n = Number(val);
      return !Number.isNaN(n) && n < Number(targetValue);
    }
    case "greater_than": {
      const n = Number(val);
      return !Number.isNaN(n) && n > Number(targetValue);
    }
    case "includes":
      return Array.isArray(val)
        ? val.includes(targetValue)
        : String(val).toLowerCase().includes(String(targetValue).toLowerCase());
    case "not_includes":
      return Array.isArray(val)
        ? !val.includes(targetValue)
        : !String(val).toLowerCase().includes(String(targetValue).toLowerCase());
    case "matches_regex":
      try {
        return new RegExp(String(targetValue)).test(String(val));
      } catch {
        return false;
      }
    default:
      return false;
  }
}

export interface InsightQuestion {
  id: string;
  insight_category: string;
  question: string;
  validation_rule: string;
  positive_signals: string[];
  negative_signals: string[];
  isMandatory?: boolean;
  maxPoints?: number;
  scoringRubric?: {
    fullCreditCriteria: string;
    partialCreditCriteria: string;
    zeroCreditCriteria: string;
  };
}

export interface CampaignBlueprint {
  campaign_id: string;
  slug: string;
  use_case_type?: string;
  domain_category: string;
  audience_type: string;
  title: string;
  objective: string;
  audience_background?: string;
  allowed_modalities?: 'BOTH' | 'VOICE_ONLY' | 'TEXT_ONLY';
  default_modality?: 'VOICE' | 'TEXT';
  agent_persona: {
    name: string;
    tone: string;
    greeting: string;
  };
  stage_1_gatekeeper: GatekeeperField[];
  insight_criteria: InsightQuestion[];
  asr_normalization_map?: Record<string, string>;
  total_max_points?: number;
  pii_config?: {
    collectEmail?: boolean;
    collectAge?: boolean;
    collectCountry?: boolean;
    collectPhone?: boolean;
    collectRace?: boolean;
    collectGender?: boolean;
    hidePiiFromAiAndReports?: boolean;
  };
  assigned_model_id?: string;
  ollama_model_tag?: string;
  ollama_base_url?: string;
}

interface DigestedNote {
  questionId: string;
  insightCategory: string;
  questionText: string;
  rawInput: string;
  normalizedInput: string;
  appliedCorrections: Array<{ from: string; to: string }>;
  digestedSummary: string;
  extractedEntities: string[];
  sentimentFlag:
    | "POSITIVE"
    | "NEUTRAL"
    | "NEGATIVE_RISK"
    | "NEEDS_VERIFICATION";
  matchedPositiveSignals: string[];
  matchedNegativeSignals: string[];
  pointsAwarded?: number;
  maxPoints?: number;
  scoringExplanation?: string;
  isMandatory?: boolean;
  candidateComments?: string;
  audioDataUrl?: string;
}

export default function ScreeningRunner({
  campaign,
}: {
  campaign: CampaignBlueprint;
}) {
  const searchParams = useSearchParams();
  const participantName = searchParams?.get("name") || "";
  const participantEmail = searchParams?.get("email") || "";
  const participantRole = searchParams?.get("role") || "";
  const invitedSessionId = searchParams?.get("sid") || "";
  const modeParam = searchParams?.get("mode")?.toUpperCase();

  const sessionIdRef = useRef<string>(
    invitedSessionId || `INTV-${Date.now().toString().slice(-6)}`
  );

  const [phase, setPhase] = useState<
    "GATEKEEPER" | "MODALITY" | "INTERVIEW" | "DISQUALIFIED" | "COMPILING" | "SUBMITTED"
  >("GATEKEEPER");
  const [completedInterviewId, setCompletedInterviewId] = useState<string>("");
  const [completedTimestamp, setCompletedTimestamp] = useState<string>("");
  const [gatekeeperData, setGatekeeperData] = useState<Record<string, any>>({});
  const [disqualifyReason, setDisqualifyReason] = useState<string>("");
  const [gatekeeperError, setGatekeeperError] = useState<string>("");
  const [tosAccepted, setTosAccepted] = useState(false);

  // Participant PII Intake & Anonymization State (Privacy-by-design: never require age or profile demographics in hiring)
  const isEmploymentScreening =
    campaign.use_case_type === "CANDIDATE_INTERVIEW" ||
    /talent|recruit|hiring|leadership|candidate/i.test(campaign.domain_category || "");
  const piiSettings = campaign.pii_config || {
    collectEmail: true,
    collectAge: !isEmploymentScreening,
    collectCountry: true,
    collectPhone: false,
    collectRace: false,
    collectGender: false,
    hidePiiFromAiAndReports: true,
  };
  const showAgeField = !isEmploymentScreening && piiSettings.collectAge === true;
  const showRaceField = !isEmploymentScreening && piiSettings.collectRace === true;
  const showGenderField = !isEmploymentScreening && piiSettings.collectGender === true;
  const [intakeName, setIntakeName] = useState(participantName);
  const [intakeEmail, setIntakeEmail] = useState(participantEmail);
  const [intakeAge, setIntakeAge] = useState("");
  const [intakeCountry, setIntakeCountry] = useState("");
  const [intakePhone, setIntakePhone] = useState("");
  const [intakeRace, setIntakeRace] = useState("");
  const [intakeGender, setIntakeGender] = useState("");
  const [hidePiiRequested, setHidePiiRequested] = useState(
    piiSettings.hidePiiFromAiAndReports !== false
  );
  const [candidatePreferredModality, setCandidatePreferredModality] = useState<"VOICE" | "TEXT">(
    modeParam === "VOICE" ? "VOICE" : modeParam === "TEXT" ? "TEXT" : (campaign.default_modality || "TEXT")
  );
  const [modality, setModality] = useState<"TEXT" | "VOICE">(
    modeParam === "VOICE" ? "VOICE" : modeParam === "TEXT" ? "TEXT" : (campaign.default_modality || "TEXT")
  );

  // Stage 2 Interview State
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [messages, setMessages] = useState<
    Array<{ role: "agent" | "user"; text: string; badge?: string }>
  >([]);
  const [inputText, setInputText] = useState("");
  const [commentsText, setCommentsText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micErrorMsg, setMicErrorMsg] = useState<string>("");
  const [speechStatusMsg, setSpeechStatusMsg] = useState<string>("");
  const [isAudioConnecting, setIsAudioConnecting] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<any>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const mimeTypeRef = useRef<string>("audio/webm");
  const recordedAudioDataUrlRef = useRef<string | undefined>(undefined);
  const timerIntervalRef = useRef<any>(null);
  const shouldListenRef = useRef(false);
  const modalityRef = useRef<"TEXT" | "VOICE">(modality);
  const committedTextRef = useRef<string>("");
  const latestTranscriptRef = useRef<string>("");
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const srRestartCountRef = useRef<number>(0);
  const speechSessionGenRef = useRef<number>(0);
  const isSubmittingTurnRef = useRef<boolean>(false);
  const [digestedNotes, setDigestedNotes] = useState<DigestedNote[]>([]);
  const [showNotesSidebar, setShowNotesSidebar] = useState(true);

  const recognitionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    modalityRef.current = modality;
  }, [modality]);

  useEffect(() => {
    return () => {
      // Cleanup audio resources on unmount
      shouldListenRef.current = false;
      try { recognitionRef.current?.abort(); } catch (_) {}
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
        }
      } catch (_) {}
      audioStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      try { audioCtxRef.current?.close(); } catch (_) {}
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (isListening) {
      setRecordingSeconds(0);
      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isListening]);

  // Text-to-Speech helper for Voice mode (uses ref + optional force flag to prevent stale closures)
  const speakText = (text: string, forceVoice = false) => {
    if ((!forceVoice && modalityRef.current !== "VOICE") || typeof window === "undefined" || !window.speechSynthesis) return;
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.02;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech synthesis error", e);
    }
  };

  const cleanupAudioMeter = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setAudioLevel(0);
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch (_) {}
      audioCtxRef.current = null;
    }
  };

  const startAudioMeter = (stream: MediaStream) => {
    try {
      const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!shouldListenRef.current) {
          setAudioLevel(0);
          return;
        }
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
        const avg = sum / dataArray.length;
        setAudioLevel(Math.min(100, Math.round(avg * 2.2)));
        animFrameRef.current = requestAnimationFrame(tick);
      };
      animFrameRef.current = requestAnimationFrame(tick);
    } catch (err) {
      console.warn("Audio meter unavailable:", err);
    }
  };

  // Start Web Speech API synchronously inside user click gesture
  const startSpeechRecognition = (isMobileDevice: boolean): boolean => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechStatusMsg("Recording voice clip (live speech-to-text is not supported in this browser; audio is being captured and you can also type below).");
      return false;
    }

    const myGen = ++speechSessionGenRef.current;

    const launchCycle = (): boolean => {
      if (myGen !== speechSessionGenRef.current || !shouldListenRef.current) return false;
      try {
        if (recognitionRef.current) {
          try {
            recognitionRef.current.onresult = null;
            recognitionRef.current.onerror = null;
            recognitionRef.current.onend = null;
            recognitionRef.current.abort();
          } catch (_) {}
        }
        const recognition = new SpeechRecognition();
        recognition.lang = "en-US";
        recognition.interimResults = true;
        // continuous=true on Android Chrome is unreliable; single-utterance mode + fresh instance restart works cleanly
        recognition.continuous = !isMobileDevice;

        let cycleUncommitted = "";

        recognition.onresult = (event: any) => {
          if (myGen !== speechSessionGenRef.current) return;
          srRestartCountRef.current = 0;

          if (isMobileDevice) {
            let cycleFinal = "";
            let cycleInterim = "";
            for (let i = 0; i < event.results.length; i++) {
              const phrase = event.results[i][0]?.transcript || "";
              if (event.results[i].isFinal) {
                cycleFinal += (cycleFinal ? " " : "") + phrase.trim();
              } else {
                cycleInterim += (cycleInterim ? " " : "") + phrase.trim();
              }
            }
            cycleUncommitted = [cycleFinal, cycleInterim].filter(Boolean).join(" ").trim();
            const preview = [committedTextRef.current.trim(), cycleUncommitted]
              .filter(Boolean)
              .join(" ");
            latestTranscriptRef.current = preview;
            setInputText(preview);
          } else {
            let newlyFinal = "";
            let interim = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const phrase = event.results[i][0]?.transcript || "";
              if (event.results[i].isFinal) {
                newlyFinal += phrase;
              } else {
                interim += phrase;
              }
            }
            if (newlyFinal) {
              const base = committedTextRef.current.trim();
              committedTextRef.current = base ? `${base} ${newlyFinal.trim()}` : newlyFinal.trim();
              cycleUncommitted = "";
            } else {
              cycleUncommitted = interim.trim();
            }
            const preview = [committedTextRef.current.trim(), cycleUncommitted]
              .filter(Boolean)
              .join(" ");
            latestTranscriptRef.current = preview;
            setInputText(preview);
          }
        };

        recognition.onerror = (e: any) => {
          if (myGen !== speechSessionGenRef.current) return;
          const errCode = e?.error || "unknown";
          console.warn("Live speech recognizer warning:", errCode);
          if (errCode === "no-speech" || errCode === "aborted") {
            return;
          }
          if (errCode === "not-allowed" || errCode === "service-not-allowed") {
            setMicErrorMsg("Microphone or speech recognition permission was denied by the browser. Click the site lock icon in the address bar to Allow Microphone.");
            shouldListenRef.current = false;
            setIsListening(false);
          } else if (errCode === "audio-capture") {
            if (audioStreamRef.current) {
              try {
                if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
                  mediaRecorderRef.current.stop();
                }
                audioStreamRef.current.getTracks().forEach((t) => t.stop());
                audioStreamRef.current = null;
                cleanupAudioMeter();
              } catch (_) {}
            }
            setSpeechStatusMsg("Switched to direct Speech-to-Text mode for microphone compatibility.");
          } else if (errCode === "network") {
            setSpeechStatusMsg("Browser speech-to-text network service interrupted; please check connectivity or type below.");
          }
        };

        recognition.onend = () => {
          if (myGen !== speechSessionGenRef.current) return;
          if (cycleUncommitted) {
            const base = committedTextRef.current.trim();
            committedTextRef.current = base ? `${base} ${cycleUncommitted}` : cycleUncommitted;
            latestTranscriptRef.current = committedTextRef.current;
            setInputText(committedTextRef.current);
            cycleUncommitted = "";
          }

          if (shouldListenRef.current && srRestartCountRef.current < 25) {
            srRestartCountRef.current += 1;
            setTimeout(() => {
              if (myGen === speechSessionGenRef.current && shouldListenRef.current) {
                launchCycle();
              }
            }, isMobileDevice ? 120 : 150);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
        return true;
      } catch (srErr) {
        console.warn("Live Web Speech init error:", srErr);
        return false;
      }
    };

    const started = launchCycle();
    if (started) {
      setSpeechStatusMsg(
        isMobileDevice
          ? "Live mobile voice-to-text active — speak naturally, then tap Done."
          : "Live voice-to-text listening active — speak naturally."
      );
    }
    return started;
  };

  // Resilient Audio Listener: Exclusive SpeechRecognition on mobile (avoids Android mic lock conflict); Dual-pipeline on desktop
  const startListening = async () => {
    if (typeof window === "undefined") return;
    setMicErrorMsg("");
    setSpeechStatusMsg("");

    if (!window.isSecureContext) {
      setMicErrorMsg("Voice recording requires a secure HTTPS connection.");
      return;
    }

    // Stop AI speech output immediately so speakers don't echo into the microphone
    try { window.speechSynthesis?.cancel(); } catch (_) {}

    const isMobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

    committedTextRef.current = inputText;
    latestTranscriptRef.current = inputText;
    shouldListenRef.current = true;
    srRestartCountRef.current = 0;
    audioChunksRef.current = [];
    recordedAudioDataUrlRef.current = undefined;
    if (recordedAudioUrl) {
      URL.revokeObjectURL(recordedAudioUrl);
      setRecordedAudioUrl(null);
    }

    setIsAudioConnecting(true);

    // Step 1: Start SpeechRecognition synchronously inside user click gesture!
    const srStarted = startSpeechRecognition(isMobileDevice);

    // On mobile browsers (especially Android Chrome), getUserMedia steals exclusive mic access from SpeechRecognition.
    // Keep SpeechRecognition exclusive on mobile when supported; only open MediaRecorder on desktop or as fallback.
    if (isMobileDevice && srStarted) {
      setIsListening(true);
      setIsAudioConnecting(false);
      return;
    }

    // Step 2: Request MediaStream for MediaRecorder audio backup & live visual level meter
    let streamStarted = false;
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        // If user already pressed stop while awaiting permission prompt
        if (!shouldListenRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          setIsAudioConnecting(false);
          return;
        }

        audioStreamRef.current = stream;
        startAudioMeter(stream);

        if (typeof MediaRecorder !== "undefined") {
          const preferredTypes = [
            "audio/webm;codecs=opus",
            "audio/webm",
            "audio/mp4",
            "audio/ogg;codecs=opus",
            "audio/ogg",
          ];
          const chosenType = preferredTypes.find((t) => {
            try { return MediaRecorder.isTypeSupported(t); } catch { return false; }
          }) || "";
          mimeTypeRef.current = chosenType || "audio/webm";

          const recorder = chosenType ? new MediaRecorder(stream, { mimeType: chosenType }) : new MediaRecorder(stream);
          mimeTypeRef.current = recorder.mimeType || mimeTypeRef.current;
          recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
              audioChunksRef.current.push(e.data);
            }
          };
          recorder.start(250);
          mediaRecorderRef.current = recorder;
          streamStarted = true;
        }
      } catch (err: any) {
        console.warn("MediaRecorder / getUserMedia error:", err);
        if (!srStarted) {
          shouldListenRef.current = false;
          setIsListening(false);
          setIsAudioConnecting(false);
          if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
            setMicErrorMsg("Microphone access was denied. Please click the lock/camera icon in your browser's address bar and set Microphone to Allow.");
          } else if (err?.name === "NotFoundError" || err?.name === "DevicesNotFoundError") {
            setMicErrorMsg("No microphone hardware detected on this device. You can type your answer below or switch to Text mode.");
          } else {
            setMicErrorMsg("Microphone could not be accessed: " + (err?.message || String(err)));
          }
          return;
        }
      }
    } else if (!srStarted) {
      shouldListenRef.current = false;
      setIsListening(false);
      setIsAudioConnecting(false);
      setMicErrorMsg("Microphone recording is not supported in this browser. Please open in Chrome/Edge/Safari or type your answer below.");
      return;
    }

    if (srStarted || streamStarted) {
      setIsListening(true);
    }
    setIsAudioConnecting(false);
  };

  const stopListening = async (): Promise<string> => {
    shouldListenRef.current = false;
    setIsListening(false);
    setIsAudioConnecting(false);
    cleanupAudioMeter();

    // Stop live speech recognition and allow a brief flush window for final mobile utterances
    if (recognitionRef.current) {
      const activeRec = recognitionRef.current;
      try {
        activeRec.stop();
        await new Promise((r) => setTimeout(r, 220));
      } catch (e) {
        console.warn("Error stopping recognition:", e);
      }
      // Invalidate session generation & detach handlers so late SpeechRecognition callbacks cannot leak into next question
      speechSessionGenRef.current += 1;
      try {
        activeRec.onresult = null;
        activeRec.onerror = null;
        activeRec.onend = null;
        activeRec.abort();
      } catch (_) {}
      recognitionRef.current = null;
    } else {
      speechSessionGenRef.current += 1;
    }

    // Properly await MediaRecorder.onstop so all audio chunks flush before creating Blob
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      await new Promise<void>((resolve) => {
        const recorder = mediaRecorderRef.current;
        const timeout = setTimeout(resolve, 1200);
        recorder.onstop = () => {
          clearTimeout(timeout);
          resolve();
        };
        try {
          recorder.stop();
        } catch {
          clearTimeout(timeout);
          resolve();
        }
      });
    }

    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }

    let transcribedText = "";
    if (audioChunksRef.current.length > 0) {
      const audioBlob = new Blob(audioChunksRef.current, { type: mimeTypeRef.current || "audio/webm" });
      if (audioBlob.size > 0) {
        const objUrl = URL.createObjectURL(audioBlob);
        setRecordedAudioUrl(objUrl);

        // Save compact audio data URL if small (< 220 KB) so report retains playable audio
        if (audioBlob.size <= 220 * 1024) {
          try {
            const dataUrl = await new Promise<string>((res) => {
              const reader = new FileReader();
              reader.onloadend = () => res(typeof reader.result === "string" ? reader.result : "");
              reader.readAsDataURL(audioBlob);
            });
            if (dataUrl) recordedAudioDataUrlRef.current = dataUrl;
          } catch (_) {}
        }

        // If live SpeechRecognition captured nothing, try backend /api/screen/transcribe
        if (!latestTranscriptRef.current.trim() && !committedTextRef.current.trim() && !inputText.trim()) {
          try {
            const formData = new FormData();
            const mime = (audioBlob.type || mimeTypeRef.current || "audio/webm").toLowerCase();
            const ext = mime.includes("mp4") ? "mp4" : mime.includes("ogg") ? "ogg" : "webm";
            formData.append("audio", audioBlob, `recording.${ext}`);
            const activeQ = campaign.insight_criteria[currentQIndex];
            formData.append("question", activeQ?.question || "");
            formData.append("sessionId", sessionIdRef.current);
            formData.append("campaignSlug", campaign.slug);

            const res = await fetch("/api/screen/transcribe", {
              method: "POST",
              body: formData
            });
            const data = await res.json();
            if (data.transcript) {
              transcribedText = data.transcript;
              committedTextRef.current = data.transcript;
              latestTranscriptRef.current = data.transcript;
              setInputText(data.transcript);
            } else if (data.message) {
              setSpeechStatusMsg(data.message);
            }
          } catch (transcribeErr) {
            console.warn("Background audio transcription error:", transcribeErr);
          }
        }
      }
    }

    return transcribedText;
  };

  // Toggle SpeechRecognition
  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  // Stage 1 Validation & Session State Tracking (IN_PROGRESS or DISQUALIFIED)
  const handleGatekeeperSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGatekeeperError("");

    for (const field of campaign.stage_1_gatekeeper || []) {
      const val = gatekeeperData[field.id];
      const isMissing =
        val === undefined ||
        val === null ||
        val === "" ||
        (Array.isArray(val) && val.length === 0);
      if (isMissing && (field.required !== false || field.hard_stop)) {
        setGatekeeperError(`Please answer "${field.label}" before continuing.`);
        return;
      }
    }

    let hardStopReason: string | null = null;
    for (const field of campaign.stage_1_gatekeeper || []) {
      const val = gatekeeperData[field.id];
      if (evaluateGatekeeperHardStop(field, val)) {
        hardStopReason =
          field.disqualify_reason ||
          "Your profile does not match the mandatory eligibility criteria for this screening.";
        break;
      }
    }

    const intakePayload = {
      displayName: intakeName || participantName || "",
      email: intakeEmail || participantEmail || "",
      age: intakeAge,
      country: intakeCountry,
      phone: intakePhone || undefined,
      race: intakeRace || undefined,
      gender: intakeGender || undefined,
      hidePiiRequested,
    };

    // Persist session state without blocking the synchronous mobile tap gesture for voice TTS
    const persistSessionPromise = fetch("/api/screen/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: sessionIdRef.current,
        campaignSlug: campaign.slug,
        participantName: intakeName || participantName || "Participant",
        participantEmail: intakeEmail || participantEmail || "",
        participantRole: participantRole || "",
        participantIntake: intakePayload,
        modality: candidatePreferredModality.toLowerCase(),
        stage1Answers: gatekeeperData,
        disqualified: Boolean(hardStopReason),
        disqualificationReason: hardStopReason || undefined,
      }),
    }).catch((sessErr) => {
      console.warn("Could not update session status:", sessErr);
    });

    if (hardStopReason) {
      await persistSessionPromise;
      setDisqualifyReason(hardStopReason);
      setPhase("DISQUALIFIED");
      return;
    }

    // Start interview synchronously inside the user tap so mobile browsers allow voice TTS playback
    startInterview(candidatePreferredModality);
    void persistSessionPromise;
  };

  // Start Stage 2 Conversation
  const startInterview = (selectedMode: "TEXT" | "VOICE") => {
    modalityRef.current = selectedMode;
    setModality(selectedMode);
    setPhase("INTERVIEW");
    const firstQuestion = campaign.insight_criteria?.[0] || {
      id: "q1",
      insight_category: "General Competency",
      question: "Could you walk me through your background?",
      validation_rule: "Detail background",
      positive_signals: [],
      negative_signals: []
    };
    const greetingPrefix = !hidePiiRequested && intakeName ? `Welcome ${intakeName}! ` : "Welcome! ";
    const intro = `${greetingPrefix}${campaign.agent_persona.greeting}\n\nLet's begin with **${firstQuestion.insight_category}**: ${firstQuestion.question}`;
    setMessages([{ role: "agent", text: intro }]);
    if (selectedMode === "VOICE") {
      speakText(intro.replace(/\*\*/g, ""), true);
    }
  };

  // Handle Skipping an Optional Question
  const handleSkipQuestion = async () => {
    if (isProcessing || isSubmittingTurnRef.current) return;
    isSubmittingTurnRef.current = true;
    speechSessionGenRef.current += 1;
    try {
      const activeQuestion = campaign.insight_criteria[currentQIndex];
      if (activeQuestion.isMandatory !== false) return; // Cannot skip mandatory question

      const skippedNote: DigestedNote = {
        questionId: activeQuestion.id,
        insightCategory: activeQuestion.insight_category,
        questionText: activeQuestion.question,
        rawInput: "[Question Skipped by Participant]",
        normalizedInput: "[Question Skipped by Participant]",
        appliedCorrections: [],
        digestedSummary: "Participant chose to skip this optional question.",
        extractedEntities: [],
        sentimentFlag: "NEUTRAL",
        matchedPositiveSignals: [],
        matchedNegativeSignals: [],
        pointsAwarded: 0,
        maxPoints: activeQuestion.maxPoints || 25,
        scoringExplanation: "Optional question was skipped; 0 points recorded.",
        isMandatory: false
      };

      const nextNotes = [
        ...digestedNotes.filter((n) => n.questionId !== skippedNote.questionId),
        skippedNote,
      ];
      setDigestedNotes(nextNotes);
      committedTextRef.current = "";
      latestTranscriptRef.current = "";
      setInputText("");
      setCommentsText("");
      audioChunksRef.current = [];
      recordedAudioDataUrlRef.current = undefined;

      const nextIndex = currentQIndex + 1;
      if (nextIndex < campaign.insight_criteria.length) {
        const nextQ = campaign.insight_criteria[nextIndex];
        const nextQuestionMsg = `Question ${nextIndex + 1} of ${campaign.insight_criteria.length}:\n\n**${nextQ.insight_category}**\n${nextQ.question}`;
        setCurrentQIndex(nextIndex);
        setMessages((prev) => [
          ...prev,
          { role: "agent", text: nextQuestionMsg, badge: `Question ${nextIndex + 1}` },
        ]);
        speakText(nextQ.question);
      } else {
        const closingMsg = `You have completed all screening questions. Compiling your executive report now...`;
        setMessages((prev) => [
          ...prev,
          { role: "agent", text: closingMsg, badge: "Completed" },
        ]);
        speakText(closingMsg);
        await compileAndRedirect(nextNotes);
      }
    } finally {
      isSubmittingTurnRef.current = false;
    }
  };

  // Handle Answer Submission (Stop mic & flush audio -> Normalize -> Validate -> Digest)
  const handleSendTurn = async () => {
    if (isProcessing || isSubmittingTurnRef.current) return;
    isSubmittingTurnRef.current = true;
    try {
      // First cleanly stop microphone & flush any buffered MediaRecorder audio
      let fallbackTranscript = "";
      if (isListening) {
        fallbackTranscript = await stopListening();
      } else {
        speechSessionGenRef.current += 1;
      }

      let userMessage = (
        inputText ||
        latestTranscriptRef.current ||
        committedTextRef.current ||
        fallbackTranscript
      ).trim();

      // Strip accidental speech recognition echo of system pleasantries
      const cleanedMessage = userMessage
        .replace(/^(understood[.,!]?\s*)?(thank you for (detailing|sharing|noting|clarifying)[^.!?]*[.!?]\s*)/i, "")
        .replace(/^(i have captured your key points[^.!?]*[.!?]\s*)/i, "")
        .trim();
      if (cleanedMessage) {
        userMessage = cleanedMessage;
      }

      // If audio was recorded cleanly (even in a browser without SpeechRecognition), still let candidate know or submit text
      if (!userMessage) {
        if (recordedAudioDataUrlRef.current || audioChunksRef.current.length > 0) {
          setMicErrorMsg("Voice audio was recorded, but live speech-to-text returned empty text in this browser. Please type a brief written answer below before clicking Done.");
        } else {
          setMicErrorMsg("Please click 'Start Speaking (Mic)' to record your answer or type your answer in the box below before clicking Done.");
        }
        return;
      }

      speechSessionGenRef.current += 1;
      committedTextRef.current = "";
      latestTranscriptRef.current = "";
      audioChunksRef.current = [];
      const turnComments = commentsText.trim();
      setInputText("");
      setCommentsText("");
      const capturedAudioUrl = recordedAudioDataUrlRef.current;
      recordedAudioDataUrlRef.current = undefined;
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
        setRecordedAudioUrl(null);
      }
      const activeQuestion = campaign.insight_criteria[currentQIndex];

      const updatedHistory = [
        ...messages,
        { role: "user" as const, text: turnComments ? `${userMessage}\n\n[Comments: ${turnComments}]` : userMessage },
      ];
      setMessages(updatedHistory);
      setIsProcessing(true);

      try {
        const res = await fetch("/api/screen/turn", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            domainCategory: campaign.domain_category,
            audienceType: campaign.audience_type,
            objective: campaign.objective,
            agentPersona: campaign.agent_persona,
            question: activeQuestion,
            campaignSlug: campaign.slug,
            sessionId: sessionIdRef.current,
            questionIndex: currentQIndex,
            userInput: turnComments ? `${userMessage} (Additional Comments: ${turnComments})` : userMessage,
            asrNormalizationMap: campaign.asr_normalization_map,
            assignedModelId: campaign.assigned_model_id,
            ollamaModelTag: campaign.ollama_model_tag,
            ollamaBaseUrl: campaign.ollama_base_url,
            priorHistory: updatedHistory,
          }),
        });

        const data = await res.json();

        if (!data.is_valid) {
          // Stay on same question and ask targeted follow-up
          const followUpMsg = data.assistant_reply || data.aiResponseText || "Could you provide a few more details on that point?";
          setMessages((prev) => [
            ...prev,
            {
              role: "agent",
              text: followUpMsg,
              badge: "Clarification Requested",
            },
          ]);
          speakText(followUpMsg);
        } else {
          // Validated & Digested: Replace any existing note for this questionId so questions never duplicate
          const newNote: DigestedNote = {
            questionId: activeQuestion.id,
            insightCategory: activeQuestion.insight_category,
            questionText: activeQuestion.question,
            rawInput: userMessage,
            normalizedInput: data.normalizedInput || userMessage,
            appliedCorrections: data.appliedCorrections || [],
            digestedSummary: data.digested_summary || "Validated response recorded.",
            extractedEntities: data.extracted_entities || [],
            sentimentFlag: data.sentiment_flag || "POSITIVE",
            matchedPositiveSignals: data.matched_positive_signals || [],
            matchedNegativeSignals: data.matched_negative_signals || [],
            pointsAwarded: data.points_awarded ?? activeQuestion.maxPoints ?? 25,
            maxPoints: activeQuestion.maxPoints ?? 25,
            scoringExplanation: data.scoring_explanation,
            isMandatory: activeQuestion.isMandatory !== false,
            ...(turnComments ? { candidateComments: turnComments } : {}),
            ...(capturedAudioUrl ? { audioDataUrl: capturedAudioUrl } : {})
          };
          const nextNotes = [
            ...digestedNotes.filter((n) => n.questionId !== newNote.questionId),
            newNote,
          ];
          setDigestedNotes(nextNotes);

          const nextIndex = currentQIndex + 1;
          if (nextIndex < campaign.insight_criteria.length) {
            const nextQ = campaign.insight_criteria[nextIndex];
            const nextQuestionMsg = `Question ${nextIndex + 1} of ${campaign.insight_criteria.length}:\n\n**${nextQ.insight_category}**\n${nextQ.question}`;
            setCurrentQIndex(nextIndex);
            setMessages((prev) => [
              ...prev,
              {
                role: "agent",
                text: nextQuestionMsg,
                badge: `Question ${nextIndex + 1}`,
              },
            ]);
            // Speak ONLY the question text clearly
            speakText(nextQ.question);
          } else {
            // Final Question Completed -> Compile Report
            const closingMsg = `You have completed all screening questions. Compiling your executive report now...`;
            setMessages((prev) => [
              ...prev,
              { role: "agent", text: closingMsg, badge: "Completed" },
            ]);
            speakText(closingMsg);
            await compileAndRedirect(nextNotes);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsProcessing(false);
      }
    } finally {
      isSubmittingTurnRef.current = false;
    }
  };

  const compileAndRedirect = async (finalNotes: DigestedNote[]) => {
    setPhase("COMPILING");
    const sessionId = sessionIdRef.current || `INTV-${Date.now().toString().slice(-6)}`;
    const nowIso = new Date().toISOString();
    const currentModality = modalityRef.current.toLowerCase() as "voice" | "text";

    try {
      await fetch("/api/report/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          campaign,
          modality: currentModality,
          candidateName: intakeName || participantName || undefined,
          candidateEmail: intakeEmail || participantEmail || undefined,
          candidateRole: participantRole || undefined,
          participantIntake: {
            displayName: intakeName || participantName || "",
            email: intakeEmail || participantEmail || "",
            age: intakeAge,
            country: intakeCountry,
            phone: intakePhone || undefined,
            race: intakeRace || undefined,
            gender: intakeGender || undefined,
            hidePiiRequested,
          },
          gatekeeperResponses: gatekeeperData,
          gatekeeperPassed: true,
          digestedTurns: finalNotes.map((n, idx) => ({
            turnIndex: idx + 1,
            ...n,
            timestamp: new Date().toISOString(),
          })),
        }),
      });

      setCompletedInterviewId(sessionId);
      setCompletedTimestamp(nowIso);
      setPhase("SUBMITTED");
    } catch (e) {
      console.error("Compilation error:", e);
      setCompletedInterviewId(sessionId);
      setCompletedTimestamp(nowIso);
      setPhase("SUBMITTED");
    }
  };

  if (phase === "SUBMITTED") {
    return (
      <div className="max-w-2xl mx-auto mt-12 glass-panel p-8 sm:p-10 rounded-3xl border border-emerald-500/30 text-center space-y-6 shadow-2xl">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
            Interview Submitted Successfully
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Thank you{participantName ? `, ${participantName}` : ""}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
            Your responses have been recorded and securely transmitted to the <strong>Administrator and Management Team</strong> for evaluation.
          </p>
        </div>

        {/* Interview Details Card for Candidate Reference */}
        <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 text-left space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-850 pb-2">
            Interview Confirmation & Tracking Details
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Interview Reference ID</span>
              <span className="text-indigo-300 font-mono font-bold text-sm">{completedInterviewId}</span>
            </div>

            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Completed Timestamp</span>
              <span className="text-slate-300">{new Date(completedTimestamp).toLocaleString()}</span>
            </div>

            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Assessment Title</span>
              <span className="text-slate-200 font-medium">{campaign.title}</span>
            </div>

            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Interview Modality</span>
              <span className="text-cyan-400 font-semibold uppercase">{modality} Interview</span>
            </div>
          </div>
        </div>

        {/* Security & Confidentiality Notice */}
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-left flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-400 leading-relaxed">
            <strong className="text-slate-200">Administrator-Only Review:</strong> Detailed evaluation scores, diagnostic reports, and analytics are restricted exclusively to authorized Administrators for verification. You may save your <strong>Interview Reference ID</strong> for correspondence and close this window now.
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(completedInterviewId);
              alert("Interview Reference ID copied to clipboard!");
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1.5"
          >
            <span>Copy Interview Reference ID</span>
          </button>
        </div>
      </div>
    );
  }

  if (phase === "DISQUALIFIED") {
    return (
      <div className="max-w-xl mx-auto mt-16 p-8 bg-slate-900 border border-amber-500/30 rounded-2xl shadow-lg text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
        <h2 className="text-xl font-bold text-white">
          Screening Concluded
        </h2>
        <p className="text-sm text-slate-300">{disqualifyReason}</p>
        <p className="text-xs text-slate-500">
          Thank you for your time. You may now close this browser window.
        </p>
      </div>
    );
  }

  if (phase === "COMPILING") {
    return (
      <div className="max-w-xl mx-auto mt-20 p-10 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl text-center space-y-4">
        <Loader2 className="w-10 h-10 text-indigo-400 animate-spin mx-auto" />
        <h2 className="text-lg font-bold text-white">Compiling Analytical Insight Report...</h2>
        <p className="text-xs text-slate-400">
          Synthesizing rubric scorecards, category insights, and strategic roadmap.
        </p>
      </div>
    );
  }

  if (phase === "GATEKEEPER") {
    return (
      <form onSubmit={handleGatekeeperSubmit} className="max-w-2xl mx-auto glass-panel p-6 sm:p-8 rounded-3xl space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              {campaign.domain_category} • {campaign.audience_type}
            </span>
            {participantName && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5" /> {participantName}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-white">{campaign.title}</h1>
          <p className="text-xs text-slate-300 leading-relaxed">{campaign.objective}</p>
        </div>

        {/* TOP PARTICIPANT INTAKE & PII PRIVACY SHIELD */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/85 border border-indigo-500/30 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Participant Information & PII Privacy</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
              PII Protected
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-300 block">
                Full Name or Alias <span className="text-slate-500 font-normal">(Optional if anonymous)</span>
              </label>
              <input
                type="text"
                value={intakeName}
                onChange={(e) => setIntakeName(e.target.value)}
                placeholder="e.g., Alex Morgan or Participant Alias"
                className="w-full bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {piiSettings.collectEmail !== false && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 block">
                  Email Address <span className="text-rose-400">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={intakeEmail}
                  onChange={(e) => setIntakeEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            {showAgeField && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 block">
                  Age / Bracket <span className="text-slate-500 font-normal">(Optional)</span>
                </label>
                <input
                  type="number"
                  min={18}
                  max={120}
                  value={intakeAge}
                  onChange={(e) => setIntakeAge(e.target.value)}
                  placeholder="Optional (e.g., 35)"
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            {piiSettings.collectCountry !== false && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 block">
                  Jurisdiction / Country <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  list="country-suggestions"
                  value={intakeCountry}
                  onChange={(e) => setIntakeCountry(e.target.value)}
                  placeholder="Select or type country..."
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <datalist id="country-suggestions">
                  <option value="United States" />
                  <option value="Singapore" />
                  <option value="United Kingdom" />
                  <option value="Canada" />
                  <option value="India" />
                  <option value="Australia" />
                  <option value="Germany" />
                  <option value="Japan" />
                  <option value="United Arab Emirates" />
                  <option value="Malaysia" />
                </datalist>
              </div>
            )}

            {piiSettings.collectPhone !== false && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 block">
                  Phone Number <span className="text-slate-500 font-normal">(Optional)</span>
                </label>
                <input
                  type="tel"
                  value={intakePhone}
                  onChange={(e) => setIntakePhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            {showRaceField && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 block">
                  Race / Ethnicity <span className="text-slate-500 font-normal">(Optional)</span>
                </label>
                <select
                  value={intakeRace}
                  onChange={(e) => setIntakeRace(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Prefer not to say</option>
                  <option value="Asian">Asian</option>
                  <option value="Black or African Descent">Black or African Descent</option>
                  <option value="Hispanic or Latino">Hispanic or Latino</option>
                  <option value="White or Caucasian">White or Caucasian</option>
                  <option value="Middle Eastern or North African">Middle Eastern or North African</option>
                  <option value="Native / Indigenous">Native / Indigenous</option>
                  <option value="Mixed / Multiracial">Mixed / Multiracial</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            )}

            {showGenderField && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 block">
                  Gender <span className="text-slate-500 font-normal">(Optional)</span>
                </label>
                <select
                  value={intakeGender}
                  onChange={(e) => setIntakeGender(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            )}
          </div>

          {isEmploymentScreening && (
            <div className="p-2.5 rounded-xl bg-indigo-950/30 border border-indigo-500/30 text-[11px] text-indigo-200">
              <strong>Fair Hiring &amp; Data Minimization:</strong> Protected-class attributes (age, race, and gender) are automatically excluded from this recruitment assessment to align with anti-discrimination and data protection principles.
            </div>
          )}

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 cursor-pointer">
            <input
              type="checkbox"
              checked={hidePiiRequested}
              onChange={(e) => setHidePiiRequested(e.target.checked)}
              className="mt-0.5 rounded border-slate-700 text-emerald-500 focus:ring-emerald-500"
            />
            <span className="text-[11px] text-emerald-200 leading-relaxed">
              <strong>Hide My PII (Privacy Masking Active):</strong> Mask my Name, Email, Phone Number, and Race from external AI prompts and shared stakeholder reports. Only an authorized Administrator can verify identity records.
            </span>
          </label>
        </div>

        <div className="space-y-4 pt-2">
          {campaign.stage_1_gatekeeper?.map((field) => (
            <div key={field.id} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <label className="text-xs font-medium text-slate-200 block">{field.label}</label>

              {field.type === "select" && (
                <select
                  required
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-xs text-white"
                  value={gatekeeperData[field.id] || ""}
                  onChange={(e) =>
                    setGatekeeperData({
                      ...gatekeeperData,
                      [field.id]: e.target.value,
                    })
                  }
                >
                  <option value="">Select an option...</option>
                  {field.options?.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              )}

              {field.type === "boolean" && (
                <div className="flex items-center gap-3 pt-1">
                  {[
                    { label: "Yes", val: true },
                    { label: "No", val: false },
                  ].map((choice) => (
                    <button
                      type="button"
                      key={choice.label}
                      onClick={() =>
                        setGatekeeperData({
                          ...gatekeeperData,
                          [field.id]: choice.val,
                        })
                      }
                      className={`flex-1 py-2 rounded-lg text-xs font-semibold border transition-all ${
                        gatekeeperData[field.id] === choice.val
                          ? "bg-indigo-600 text-white border-indigo-500 shadow-sm"
                          : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
              )}

              {field.type === "multi_select" && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {field.options?.map((opt) => {
                    const selected: string[] = gatekeeperData[field.id] || [];
                    const isChecked = selected.includes(opt);
                    return (
                      <button
                        type="button"
                        key={opt}
                        onClick={() => {
                          const next = isChecked
                            ? selected.filter((item) => item !== opt)
                            : [...selected, opt];
                          setGatekeeperData({
                            ...gatekeeperData,
                            [field.id]: next,
                          });
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                          isChecked
                            ? "bg-indigo-500/20 text-indigo-300 border-indigo-400"
                            : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {(field.type === "numeric" || field.type === "regex_text") && (
                <input
                  required
                  type={field.type === "numeric" ? "number" : "text"}
                  placeholder={field.placeholder || ""}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-lg p-2.5 text-xs text-white"
                  value={gatekeeperData[field.id] || ""}
                  onChange={(e) =>
                    setGatekeeperData({
                      ...gatekeeperData,
                      [field.id]: e.target.value,
                    })
                  }
                />
              )}
            </div>
          ))}
        </div>

        {/* Interview Modality Preference (Candidate Selection based on Link) */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <span>Interview Modality Preference</span>
              {modeParam && (
                <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                  Pre-selected via link: {modeParam}
                </span>
              )}
            </label>
            <span className="text-[11px] text-slate-400">Choose how you'll respond</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setCandidatePreferredModality("VOICE");
                setModality("VOICE");
              }}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                candidatePreferredModality === "VOICE"
                  ? "bg-indigo-600/20 border-cyan-400 text-cyan-300 ring-1 ring-cyan-400 shadow-sm"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              <Mic className="w-4 h-4 text-cyan-400" />
              <span>Voice Interview</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCandidatePreferredModality("TEXT");
                setModality("TEXT");
              }}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                candidatePreferredModality === "TEXT"
                  ? "bg-indigo-600/20 border-purple-400 text-purple-300 ring-1 ring-purple-400 shadow-sm"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              <MessageSquare className="w-4 h-4 text-purple-400" />
              <span>Text Chat Interview</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            {candidatePreferredModality === "VOICE"
              ? "Voice mode lets you speak your responses naturally while the AI listens and transcribes with domain term normalization."
              : "Text mode lets you carefully type and review your answers before submitting each turn."}
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800 flex items-start gap-3">
          <input
            type="checkbox"
            id="tos"
            required
            checked={tosAccepted}
            onChange={(e) => setTosAccepted(e.target.checked)}
            className="mt-0.5 rounded border-slate-700 text-indigo-600 focus:ring-indigo-500"
          />
          <label htmlFor="tos" className="text-xs text-slate-300 leading-normal cursor-pointer">
            I consent to participating in this AI screening assessment and agree to structured diagnostic evaluation.
          </label>
        </div>

        {gatekeeperError && (
          <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{gatekeeperError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!tosAccepted}
          className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2"
        >
          <span>Continue to {candidatePreferredModality === "VOICE" ? "Voice Interview" : "Text Chat"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    );
  }

  if (phase === "MODALITY") {
    return (
      <div className="max-w-lg mx-auto glass-panel p-8 rounded-3xl text-center space-y-6">
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto">
          <Sparkles className="w-6 h-6" />
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-bold text-white">Eligibility Confirmed</h2>
          <p className="text-xs text-slate-300">
            You have {campaign.insight_criteria?.length || 4} questions (~5 minutes). Choose how you would like to complete this screening with {campaign.agent_persona.name}:
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <button
            type="button"
            onClick={() => startInterview("VOICE")}
            className="p-5 border border-indigo-500/40 bg-slate-900/60 hover:bg-indigo-600/10 rounded-2xl flex flex-col items-center gap-2 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
              <Mic className="w-5 h-5" />
            </div>
            <div className="text-sm font-bold text-white">Voice Interview</div>
            <div className="text-[11px] text-slate-400">Speak & listen live</div>
          </button>

          <button
            type="button"
            onClick={() => startInterview("TEXT")}
            className="p-5 border border-slate-800 bg-slate-900/60 hover:bg-slate-800/80 rounded-2xl flex flex-col items-center gap-2 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="text-sm font-bold text-white">Text Chat</div>
            <div className="text-[11px] text-slate-400">Type your responses</div>
          </button>
        </div>
      </div>
    );
  }

  const activeQuestion = campaign.insight_criteria[currentQIndex];
  const isQuestionMandatory = activeQuestion?.isMandatory !== false;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Main Conversational Panel (Candidate View — Scoring & Internal Analytics Hidden) */}
      <div className="space-y-4">
        <div className="glass-panel p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 border border-indigo-500/20">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-bold text-white uppercase tracking-wider">
                {campaign.agent_persona.name} • {campaign.title}
              </h2>
              <span
                className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                  isQuestionMandatory
                    ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                    : "bg-slate-800 text-slate-400 border border-slate-700"
                }`}
              >
                {isQuestionMandatory ? "Mandatory" : "Optional"}
              </span>
            </div>
            <p className="text-[11px] text-indigo-300 mt-0.5">
              Question {currentQIndex + 1} of {campaign.insight_criteria.length} •{" "}
              {activeQuestion?.insight_category}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* Live Modality Switcher Toggle */}
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => {
                  if (isListening) stopListening();
                  modalityRef.current = "TEXT";
                  setModality("TEXT");
                }}
                className={`px-2 py-1 rounded text-[10px] font-semibold flex items-center gap-1 transition-colors ${
                  modality === "TEXT"
                    ? "bg-purple-600/30 text-purple-300 border border-purple-500/40"
                    : "text-slate-400 hover:text-white"
                }`}
                title="Switch to Text Chat"
              >
                <MessageSquare className="w-3 h-3" /> Text
              </button>
              <button
                type="button"
                onClick={() => {
                  modalityRef.current = "VOICE";
                  setModality("VOICE");
                }}
                className={`px-2 py-1 rounded text-[10px] font-semibold flex items-center gap-1 transition-colors ${
                  modality === "VOICE"
                    ? "bg-cyan-600/30 text-cyan-300 border border-cyan-500/40"
                    : "text-slate-400 hover:text-white"
                }`}
                title="Switch to Voice Interview"
              >
                <Mic className="w-3 h-3" /> Voice
              </button>
            </div>

            {!isQuestionMandatory && (
              <button
                type="button"
                onClick={handleSkipQuestion}
                disabled={isProcessing}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-400 hover:text-amber-300 hover:border-amber-500/40 flex items-center gap-1 transition-colors"
              >
                <FastForward className="w-3.5 h-3.5" /> Skip Optional
              </button>
            )}
          </div>
        </div>

        {/* INTERVIEW PROGRESS STEPPER (Always shows current question and total questions) */}
        <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-900/90 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between text-xs font-semibold">
            <div className="flex items-center gap-2">
              <span className="text-white font-bold">
                Question {currentQIndex + 1} of {campaign.insight_criteria.length}
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-indigo-400 font-medium">
                {activeQuestion?.insight_category}
              </span>
            </div>
            <span className="text-amber-400 font-mono text-[11px]">
              Progress: {Math.round(((currentQIndex) / campaign.insight_criteria.length) * 100)}% Completed
            </span>
          </div>

          {/* Progress Bar Track */}
          <div className="w-full h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden flex">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-500"
              style={{
                width: `${((currentQIndex + 1) / campaign.insight_criteria.length) * 100}%`,
              }}
            />
          </div>

          {/* Interactive Question Step Pills */}
          <div className="flex items-center gap-1.5 pt-1 overflow-x-auto">
            {campaign.insight_criteria.map((q, idx) => {
              const isDone = idx < currentQIndex;
              const isCurrent = idx === currentQIndex;
              return (
                <div
                  key={q.id || idx}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border transition-all ${
                    isDone
                      ? "bg-emerald-950/40 text-emerald-300 border-emerald-500/40"
                      : isCurrent
                      ? "bg-indigo-950/80 text-white border-indigo-400 ring-1 ring-indigo-400"
                      : "bg-slate-950/40 text-slate-500 border-slate-800"
                  }`}
                >
                  <span>Q{idx + 1}</span>
                  {isDone ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  ) : isCurrent ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  ) : null}
                  <span className="hidden sm:inline font-normal truncate max-w-[90px]">
                    {q.insight_category}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* PROMINENT ON-SCREEN QUESTION BANNER (Spoken by AI & Always Visible) */}
        <div className="glass-panel p-5 rounded-3xl border border-indigo-500/30 bg-slate-900/90 shadow-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Active Question • {activeQuestion?.insight_category}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => speakText(`Regarding ${activeQuestion?.insight_category}: ${activeQuestion?.question}`)}
                className="px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-500/40 text-indigo-300 hover:text-white text-xs flex items-center gap-1.5 transition-colors"
                title="Re-play spoken question audio"
              >
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" /> Re-play Audio
              </button>
            </div>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-white leading-snug">
            "{activeQuestion?.question}"
          </h1>
        </div>

        {/* VOICE INTERVIEW INTERACTIVE PODIUM */}
        {modality === "VOICE" && (
          <div className="glass-panel p-5 rounded-3xl border border-cyan-500/30 bg-slate-950/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${isAudioConnecting ? "bg-amber-400 animate-spin" : isListening ? "bg-rose-500 animate-ping" : "bg-cyan-500"}`} />
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  {isAudioConnecting
                    ? "Connecting to Microphone..."
                    : isListening
                    ? `Recording Active (${recordingSeconds}s)`
                    : "Ready to Record Voice"}
                </span>
                {isListening && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse">
                    LIVE
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400">
                Click <strong>Start Speaking (Mic)</strong> to record, then click <strong>Done</strong>.
              </span>
            </div>

            {/* Live Microphone Volume Meter */}
            {isListening && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-cyan-300/80">
                  <span>{speechStatusMsg || "Microphone active — listening..."}</span>
                  <span className="font-mono">
                    {audioLevel > 0 ? `Signal: ${audioLevel}%` : "Listening Live"}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                  <div
                    className={`h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-75 ${audioLevel === 0 ? "animate-pulse w-full opacity-60" : ""}`}
                    style={audioLevel > 0 ? { width: `${Math.max(4, audioLevel)}%` } : undefined}
                  />
                </div>
              </div>
            )}

            {!isListening && speechStatusMsg && !micErrorMsg && (
              <div className="text-[11px] text-cyan-300/80 bg-cyan-950/30 border border-cyan-800/40 rounded-lg px-3 py-2">
                {speechStatusMsg}
              </div>
            )}

            {/* Error or Help Banner if permission denied */}
            {micErrorMsg && (
              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p>{micErrorMsg}</p>
                  <p className="text-[11px] text-slate-400">
                    Tip: Click the lock/mic icon in your browser URL bar to allow Microphone access, or type your answer directly below.
                  </p>
                </div>
              </div>
            )}

            {/* Live Populated Answer Container */}
            <div className={`p-4 rounded-2xl bg-slate-900/90 border transition-all min-h-[110px] space-y-2 ${isListening ? "border-cyan-500/80 shadow-md shadow-cyan-950/30" : "border-slate-800"}`}>
              <div className="text-[11px] uppercase font-bold text-slate-400 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-cyan-300">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  Your Answer (Live Voice Transcript / Editable):
                </span>
                {inputText && (
                  <button
                    type="button"
                    onClick={() => {
                      committedTextRef.current = "";
                      latestTranscriptRef.current = "";
                      setInputText("");
                    }}
                    className="text-[10px] text-slate-500 hover:text-rose-400"
                  >
                    Clear Text
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                value={inputText}
                onChange={(e) => {
                  committedTextRef.current = e.target.value;
                  latestTranscriptRef.current = e.target.value;
                  setInputText(e.target.value);
                }}
                className="w-full bg-transparent text-sm text-white font-medium focus:outline-none resize-none leading-relaxed"
                placeholder={isListening ? "Listening... speak clearly into your microphone..." : "Click 'Start Speaking (Mic)' to record your voice or type here..."}
              />
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-800/60">
                <span>{inputText.trim() ? `${inputText.trim().split(/\s+/).length} words captured` : "Waiting for speech or text..."}</span>
                <span className="text-slate-400">You can also edit or touch up typed words anytime</span>
              </div>
            </div>

            {/* Playback of Recorded Voice Clip */}
            {recordedAudioUrl && !isListening && (
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-emerald-300 font-semibold">
                  ✓ Voice recording captured
                </span>
                <audio controls src={recordedAudioUrl} className="h-8 max-w-xs" />
              </div>
            )}

            {/* Additional Comments Input (Voice Mode) */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-400 block">
                Additional Comments or Clarifications (Optional):
              </label>
              <input
                type="text"
                value={commentsText}
                onChange={(e) => setCommentsText(e.target.value)}
                placeholder="Add any extra written comments, context, or links for the reviewer..."
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Voice Control Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={toggleListening}
                className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
                  isListening
                    ? "bg-rose-950/60 border-rose-500 text-rose-300 shadow-md shadow-rose-900/20"
                    : "bg-cyan-950/40 border-cyan-600 text-cyan-300 hover:bg-cyan-900/50"
                }`}
              >
                {isListening ? <Mic className="w-4 h-4 text-rose-400 animate-pulse" /> : <MicOff className="w-4 h-4 text-cyan-400" />}
                <span>{isListening ? "Stop & Save Audio" : "Start Speaking (Mic)"}</span>
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleSendTurn}
                className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {currentQIndex === campaign.insight_criteria.length - 1
                    ? "✓ Done & Finish Interview (Generate Report)"
                    : `✓ Done with Question ${currentQIndex + 1} (Next Question)`}
                </span>
              </button>
            </div>
          </div>
        )}

        <div className="glass-panel rounded-3xl p-4 sm:p-6 min-h-[280px] max-h-[380px] overflow-y-auto space-y-4">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
            >
              {m.badge && (
                <span className="text-[10px] font-mono mb-1 px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {m.badge}
                </span>
              )}
              <div
                className={`max-w-[85%] px-4 py-3 rounded-2xl text-xs sm:text-sm whitespace-pre-line ${
                  m.role === "user"
                    ? "bg-indigo-600 text-white rounded-tr-none shadow-md shadow-indigo-600/20"
                    : "bg-slate-900/90 border border-slate-800 text-slate-100 rounded-tl-none"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {isProcessing && (
            <div className="flex items-center gap-2 text-xs text-indigo-400 pl-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Validating and grading your answer against rubrics...</span>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* CANDIDATE'S PREVIOUS SUBMITTED ANSWERS FOR FULL REFERENCE & PROGRESS */}
        {digestedNotes.length > 0 && (
          <div className="glass-panel p-4 rounded-2xl border border-slate-800 bg-slate-950/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Your Submitted Answers for Reference ({digestedNotes.length} completed)</span>
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                {digestedNotes.length} of {campaign.insight_criteria.length} recorded
              </span>
            </div>

            <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
              {digestedNotes.map((note, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-300">
                      Q{idx + 1} • {note.insightCategory}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Recorded
                    </span>
                  </div>
                  <div className="text-slate-400 font-medium">"{note.questionText}"</div>
                  <div className="text-slate-200 bg-slate-950/60 p-2 rounded-lg border border-slate-800/60 leading-relaxed">
                    <strong className="text-cyan-400">Your Answer:</strong> "{note.rawInput}"
                  </div>
                  {note.candidateComments && (
                    <div className="text-slate-300 bg-slate-950/40 p-2 rounded-lg border border-slate-800/40">
                      <strong className="text-indigo-300">Comments:</strong> {note.candidateComments}
                    </div>
                  )}
                  {note.audioDataUrl && (
                    <div className="pt-1">
                      <audio controls src={note.audioDataUrl} className="h-7 max-w-xs" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {modality === "TEXT" && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Type your answer..."
                className="flex-1 p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                value={inputText}
                onChange={(e) => {
                  committedTextRef.current = e.target.value;
                  latestTranscriptRef.current = e.target.value;
                  setInputText(e.target.value);
                }}
                onKeyDown={(e) => e.key === "Enter" && handleSendTurn()}
              />
              <button
                type="button"
                disabled={isProcessing || !inputText.trim()}
                onClick={handleSendTurn}
                className="p-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl shadow-md transition-all shrink-0"
                title="Submit typed answer"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              value={commentsText}
              onChange={(e) => setCommentsText(e.target.value)}
              placeholder="Optional comments or extra notes for this question..."
              className="w-full px-3 py-2 bg-slate-900/60 border border-slate-800/80 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>
        )}
      </div>
    </div>
  );
}
