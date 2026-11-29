"use client";

import React, { useState, useEffect } from "react";
import {
  Cpu,
  Key,
  Check,
  Save,
  Sparkles,
  Server,
  Zap,
  Shield,
  Layers,
  ChevronDown,
  ExternalLink,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { AIModelOption } from "@/types/models";

interface AdminModelSettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AdminModelSettingsModal({ isOpen, onClose }: AdminModelSettingsProps) {
  const [models, setModels] = useState<AIModelOption[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>("gemini-2.5-flash");
  const [apiKeys, setApiKeys] = useState<{
    google?: string;
    openai?: string;
    anthropic?: string;
    groq?: string;
    ollamaBaseUrl?: string;
  }>({});
  const [hasActiveKey, setHasActiveKey] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    fetch("/api/admin/models")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setModels(d.supportedModels || []);
          setSelectedModel(d.selectedModelId);
          setApiKeys({
            google: d.maskedKeys?.google || "",
            openai: d.maskedKeys?.openai || "",
            anthropic: d.maskedKeys?.anthropic || "",
            groq: d.maskedKeys?.groq || "",
            ollamaBaseUrl: d.maskedKeys?.ollamaBaseUrl || "http://localhost:11434"
          });
          setHasActiveKey(d.hasActiveKey || {});
        }
      })
      .catch((err) => console.error("Error loading models:", err));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const res = await fetch("/api/admin/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedModelId: selectedModel,
          apiKeys
        })
      });
      const data = await res.json();
      if (data.success) {
        setSaveSuccess(true);
        setTimeout(() => {
          setSaveSuccess(false);
          onClose();
        }, 1200);
      } else {
        alert(data.error || "Failed to save configuration.");
      }
    } catch (e) {
      console.error(e);
      alert("Error saving AI model settings.");
    } finally {
      setIsSaving(false);
    }
  };

  const selectedModelMeta = models.find((m) => m.id === selectedModel);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-3xl glass-panel border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                AI Model & API Key Configuration
              </h2>
              <p className="text-xs text-slate-400">
                Configure OpenAI, Google Gemini, Meta Llama (Groq), Anthropic Claude, or local Ollama.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 text-sm font-semibold rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {/* ACTIVE PLATFORM MODEL SELECTOR */}
        <div className="space-y-3">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-400" /> Active Platform AI Model
            </span>
            {selectedModelMeta && (
              <span className="text-[11px] font-mono text-indigo-400 bg-indigo-950/60 px-2.5 py-0.5 rounded border border-indigo-500/30">
                Provider: {selectedModelMeta.provider.toUpperCase()}
              </span>
            )}
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1">
            {models.map((m) => {
              const active = selectedModel === m.id;
              const hasKey = hasActiveKey[m.provider];
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedModel(m.id)}
                  className={`p-3.5 rounded-2xl text-left border transition-all ${
                    active
                      ? "bg-indigo-950/80 border-indigo-500 text-white shadow-md ring-1 ring-indigo-500"
                      : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      {m.name}
                      {m.isPopular && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          Popular
                        </span>
                      )}
                    </span>
                    {active && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{m.description}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-2 mt-2 border-t border-slate-800/60">
                    <span>Context: {m.contextWindow}</span>
                    <span className={hasKey ? "text-emerald-400" : "text-amber-400"}>
                      {hasKey ? "● Key Configured" : "○ Needs API Key"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* PROVIDER API KEYS INPUT SECTION */}
        <div className="space-y-4 pt-4 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-cyan-400" /> Provider API Keys & Connection Endpoints
            </h3>
            <span className="text-[11px] text-slate-500">Stored securely in environment config</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Google Gemini Key */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                <span>Google AI (Gemini 2.5 / 3.0)</span>
                {hasActiveKey.google && <span className="text-emerald-400 text-[10px]">Active</span>}
              </label>
              <input
                type="password"
                placeholder="AIzaSy..."
                value={apiKeys.google || ""}
                onChange={(e) => setApiKeys({ ...apiKeys, google: e.target.value })}
                className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>

            {/* OpenAI Key */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                <span>OpenAI (GPT-4o / o1)</span>
                {hasActiveKey.openai && <span className="text-emerald-400 text-[10px]">Active</span>}
              </label>
              <input
                type="password"
                placeholder="sk-proj-..."
                value={apiKeys.openai || ""}
                onChange={(e) => setApiKeys({ ...apiKeys, openai: e.target.value })}
                className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>

            {/* Groq / Llama Key */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                <span>Groq (Meta Llama 3.3 70B & 3.1 8B)</span>
                {hasActiveKey.groq && <span className="text-emerald-400 text-[10px]">Active</span>}
              </label>
              <input
                type="password"
                placeholder="gsk_..."
                value={apiKeys.groq || ""}
                onChange={(e) => setApiKeys({ ...apiKeys, groq: e.target.value })}
                className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>

            {/* Anthropic Claude Key */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                <span>Anthropic (Claude 3.5 Sonnet)</span>
                {hasActiveKey.anthropic && <span className="text-emerald-400 text-[10px]">Active</span>}
              </label>
              <input
                type="password"
                placeholder="sk-ant-..."
                value={apiKeys.anthropic || ""}
                onChange={(e) => setApiKeys({ ...apiKeys, anthropic: e.target.value })}
                className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>

            {/* Local Ollama Endpoint */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                <span>Local Ollama Endpoint (Private On-Prem Llama Inference)</span>
                <span className="text-slate-400 text-[10px]">Default: http://localhost:11434</span>
              </label>
              <input
                type="text"
                placeholder="http://localhost:11434"
                value={apiKeys.ollamaBaseUrl || ""}
                onChange={(e) => setApiKeys({ ...apiKeys, ollamaBaseUrl: e.target.value })}
                className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          <div className="text-xs text-slate-400">
            {saveSuccess ? (
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <Check className="w-4 h-4" /> Model & Keys Saved Successfully!
              </span>
            ) : (
              <span>Platform will use {selectedModelMeta?.name} for screening and analysis.</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-indigo-600/30"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? "Saving..." : "Save & Activate Model"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
