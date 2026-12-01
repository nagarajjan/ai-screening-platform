"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, ShieldCheck, LayoutDashboard, PlusCircle, Lock } from "lucide-react";

export default function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isCandidatePortal = pathname?.startsWith("/screen");
  const isReportPortal = pathname?.startsWith("/report");

  return (
    <>
      {/* Navigation Bar */}
      <header className="sticky top-0 z-50 glass-panel border-b border-slate-800/80 bg-[#090d16]/80 backdrop-blur-md print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {isCandidatePortal ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-lg bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
                  DiagnosticOS
                </span>
                <span className="hidden sm:inline-block ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                  Participant Screening Portal
                </span>
              </div>
            </div>
          ) : (
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-lg bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
                  DiagnosticOS
                </span>
                <span className="hidden sm:inline-block ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  AI Screening Platform
                </span>
              </div>
            </Link>
          )}

          {isCandidatePortal ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Confidential Session • Results Admin-Only</span>
            </div>
          ) : isReportPortal ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] text-indigo-300">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span>Executive Diagnostic Report</span>
            </div>
          ) : (
            <nav className="flex items-center gap-2 sm:gap-4">
              <Link
                href="/owner/dashboard"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
              >
                <LayoutDashboard className="w-4 h-4 text-indigo-400" />
                <span className="hidden sm:inline">Admin Dashboard</span>
                <span className="sm:hidden">Dashboard</span>
              </Link>
              <Link
                href="/owner"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-600/25 hover:from-indigo-500 hover:to-indigo-400 transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create Screening</span>
              </Link>
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/60 bg-[#070a11] py-6 text-center text-xs text-slate-500 no-print print:hidden">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
            <span>DiagnosticOS • Confidential Domain-Category & Audience-Driven Screening Platform</span>
          </div>
          {!isCandidatePortal && !isReportPortal ? (
            <div className="flex items-center gap-4 text-slate-400">
              <Link href="/owner" className="hover:text-indigo-400 transition-colors">Admin Studio</Link>
              <span>•</span>
              <Link href="/owner/dashboard" className="hover:text-indigo-400 transition-colors">Dashboard</Link>
              <span>•</span>
              <span className="text-slate-600">Encrypted Evaluation Engine</span>
            </div>
          ) : (
            <div className="text-slate-500">
              Responses transmitted securely to authorized Administrators
            </div>
          )}
        </div>
      </footer>
    </>
  );
}
