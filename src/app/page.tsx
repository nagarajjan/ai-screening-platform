import Link from 'next/link';
import { 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  Mic, 
  FileCheck2, 
  Layers, 
  Bot, 
  BrainCircuit, 
  ExternalLink,
  Users,
  Stethoscope,
  Briefcase,
  Building2,
  CheckCircle2,
  Radio
} from 'lucide-react';

export default function HomePage() {
  const seeds = [
    {
      title: 'Talent & Recruitment Screening',
      audience: 'AI Adoption Program Manager Candidates',
      domain: 'Talent & Recruitment',
      slug: 'talent-ai-adoption-pm',
      badgeColor: 'border-purple-500/30 text-purple-400 bg-purple-500/10',
      icon: Briefcase,
      description: 'Screens PM candidates on change governance, technical architecture trade-offs, and ROI metrics with US/Ontario work-auth gatekeeper.',
      agentName: 'Aria (Talent Lead AI)'
    },
    {
      title: 'Post-Therapy Pharmacovigilance & ADR Screening',
      audience: 'Post-Treatment Patients',
      domain: 'Healthcare / ADR Screening',
      slug: 'healthcare-adr-screen',
      badgeColor: 'border-rose-500/30 text-rose-400 bg-rose-500/10',
      icon: Stethoscope,
      description: 'Evaluates adverse drug reactions, symptom grading, latency, and concomitant medicine interactions with emergency hard-stop alerts.',
      agentName: 'Dr. Clara (Clinical Safety AI)'
    },
    {
      title: 'Enterprise Compliance & Security Buyer Qualification',
      audience: 'Enterprise Compliance Buyers',
      domain: 'Customer Qualification',
      slug: 'b2b-compliance-buyer',
      badgeColor: 'border-cyan-500/30 text-cyan-400 bg-cyan-500/10',
      icon: Building2,
      description: 'Qualifies B2B enterprise inbound buyers on regulatory readiness (SOC 2, HIPAA, GDPR), implementation runway, and budget.',
      agentName: 'Marcus (Enterprise Solutions Lead)'
    }
  ];

  return (
    <div className="space-y-12 py-4">
      {/* Hero Section */}
      <div className="relative rounded-3xl p-8 sm:p-12 overflow-hidden border border-indigo-500/20 bg-gradient-to-b from-indigo-950/40 via-slate-900/60 to-slate-950/80 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
            <Radio className="w-3.5 h-3.5 animate-pulse text-indigo-400" />
            <span>Autonomous Conversational Diagnostic Engine</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Generic, Domain-Category & Audience-Driven <span className="bg-gradient-to-r from-indigo-400 via-sky-300 to-indigo-200 bg-clip-text text-transparent">AI Screening</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
            Configure any domain category, specify target audience rules & criteria, and instantly deploy a unique shareable screening link. AI agents listen in voice or text, validate answers against criteria in real time, and compile comprehensive executive diagnostic reports.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/owner"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-indigo-600 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <span>Launch Owner Studio</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/owner/dashboard"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 font-medium text-sm border border-slate-700/80 transition-colors"
            >
              <span>View Analytics Dashboard</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Feature Pillar Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Layers className="w-5 h-5" />
          </div>
          <h3 className="font-semibold text-white text-base">Domain & Audience Agnostic</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Adapts effortlessly to Healthcare ADR, Recruitment, B2B Procurement, Legal Intake, or bespoke domain categories.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="font-semibold text-white text-base">Stage 1 Gatekeepers</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Pre-screens eligibility constraints with automated hard-stop disqualifications before conversational AI activates.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Mic className="w-5 h-5" />
          </div>
          <h3 className="font-semibold text-white text-base">Voice & Text Screener</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Web Speech audio recognition, live waveform visualizer, domain ASR jargon normalization, and silence timeout handling.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <h3 className="font-semibold text-white text-base">5-Section Executive Report</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Overall score & verdict, positive/negative matrix, category breakdowns, 3 strategic options, and progressive roadmap.
          </p>
        </div>
      </div>

      {/* Pre-Loaded Multi-Domain Seed Campaigns */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              <span>Pre-Loaded Multi-Domain Campaigns</span>
            </h2>
            <p className="text-sm text-slate-400">
              Test ready-to-share live screenings across three distinct industries with pre-configured gatekeepers and blueprints.
            </p>
          </div>
          <Link
            href="/owner"
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
          >
            <span>Create new blueprint</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {seeds.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.slug}
                className="glass-card rounded-2xl p-6 flex flex-col justify-between border border-slate-800 hover:border-slate-700 transition-all space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-indigo-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${item.badgeColor}`}>
                      {item.domain}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-lg text-white leading-snug">{item.title}</h3>
                    <p className="text-xs text-indigo-300/80 font-medium mt-1">Audience: {item.audience}</p>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <Bot className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{item.agentName}</span>
                    </span>
                    <span className="text-slate-500">5 Questions</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Link
                      href={`/screen/${item.slug}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md shadow-indigo-600/20 transition-all text-center"
                    >
                      <span>Start Screening</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      href={`/owner?edit=${item.slug}`}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs transition-colors text-center"
                    >
                      <span>Inspect Setup</span>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
