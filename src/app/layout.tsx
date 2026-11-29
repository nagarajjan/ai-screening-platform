import './globals.css';
import Link from 'next/link';
import { Layers, ShieldCheck, Sparkles, LayoutDashboard, PlusCircle, FileText } from 'lucide-react';

export const metadata = {
  title: 'DiagnosticOS - AI Screening & Diagnostic Platform',
  description: 'Generic, domain-category & audience-driven conversational AI screening platform with real-time validation and executive analytical reports.'
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#090d16] text-slate-100 antialiased selection:bg-indigo-500 selection:text-white">
        {/* Navigation Bar */}
        <header className="sticky top-0 z-50 glass-panel border-b border-slate-800/80 bg-[#090d16]/80 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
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

            <nav className="flex items-center gap-2 sm:gap-4">
              <Link
                href="/owner/dashboard"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
              >
                <LayoutDashboard className="w-4 h-4 text-indigo-400" />
                <span className="hidden sm:inline">Owner Dashboard</span>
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
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-800/60 bg-[#070a11] py-6 text-center text-xs text-slate-500 no-print">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              <span>DiagnosticOS • Generic Domain-Category & Audience-Driven Screening Platform</span>
            </div>
            <div className="flex items-center gap-4 text-slate-400">
              <Link href="/owner" className="hover:text-indigo-400 transition-colors">Owner Studio</Link>
              <span>•</span>
              <Link href="/owner/dashboard" className="hover:text-indigo-400 transition-colors">Dashboard</Link>
              <span>•</span>
              <span className="text-slate-600">Gemini Structured Diagnostic Engine</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
