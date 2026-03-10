"use client";

import { useState } from "react";
import UploadForm from "../components/UploadForm";
import Dashboard from "../components/Dashboard";
import TypewriterWords from "../components/TypewriterWords";
import { Brain, Zap, BarChart3, ChevronDown, Table2, Tag, WandSparkles } from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Demo CSV content to showcase without user upload
// ─────────────────────────────────────────────────────────────────────────────
const DEMO_CSV = `id,text
1,"The pricing for the premium tier is way too high compared to what competitors offer."
2,"I love the new UI update — the dashboard feels snappy and navigating it is effortless."
3,"Customer support took 3 days to reply to my urgent ticket. That's completely unacceptable."
4,"Could you add PDF export for reports? Would save me an hour every week at least."
5,"The app crashes every single time I try to upload a file larger than 50MB. Please fix this."
6,"Your support team went above and beyond — resolved my issue in under 10 minutes. Bravo!"
7,"Product quality has dropped noticeably since the last update. Missing several features."
8,"Is there a discount available if I sign up for annual billing instead of monthly?"
9,"The Slack integration is seamless and saves me hours of manual work every week."
10,"I can't reset my password; the reset link in the email is broken — never arrives."
11,"Onboarding is confusing. I had no idea where to start after signing up."
12,"The mobile app is buttery smooth. So much better than the desktop version."
13,"Charging extra for basic analytics feels like a cash grab. Should be included."
14,"The knowledge base articles are outdated and don't match the current UI."
15,"Finally added dark mode! Been waiting for this for over a year. Love it."
16,"API documentation is excellent — clear examples, well-structured, easy to follow."
17,"Renewal pricing jumped 40% with no warning. I almost cancelled."
18,"Two-factor authentication would make me feel way more secure using this product."
19,"Search is incredibly fast even with a large dataset. Very impressive engineering."
20,"Support chat bot is useless. Just sends canned responses and never escalates."`;

export default function Home() {
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  // ── Demo mode: submit hardcoded CSV ─────────────────────────────────────
  const runDemo = async () => {
    setDemoLoading(true);
    setError("");
    setResults(null);

    const blob = new Blob([DEMO_CSV], { type: "text/csv" });
    const formData = new FormData();
    formData.append("file", blob, "demo_feedback.csv");
    formData.append("categories", "Pricing, Quality, Support, Feature Request");
    formData.append("ignore_words", "app, product, service, use, get, just, really, also");

    try {
      const res = await fetch("http://localhost:8000/api/analyze", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.detail?.message || data?.detail || "Demo failed");
      setResults(data);
    } catch (e: any) {
      setError(e.message || "Demo failed — is the backend running on port 8000?");
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-white antialiased overflow-x-hidden">

      {/* ── Ambient orbs ─────────────────────────────────────────────── */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-[480px] h-[480px] rounded-full bg-violet-600/12 blur-[120px]" />
        <div className="absolute top-1/3 -right-60 w-[560px] h-[560px] rounded-full bg-indigo-600/8 blur-[140px]" />
        <div className="absolute -bottom-20 left-1/4 w-96 h-96 rounded-full bg-pink-600/7 blur-[100px]" />
      </div>

      {/* ── Navbar ───────────────────────────────────────────────────── */}
      <nav className="relative z-10 border-b border-slate-800/60 backdrop-blur-lg sticky top-0">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-600/40">
              <Brain size={13} className="text-white" />
            </div>
            <span className="font-bold text-sm text-white tracking-tight">NLP Intelligence</span>
            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-violet-500/20 text-violet-300 border border-violet-500/25 ml-1">BETA</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              API live
            </span>
            <button onClick={runDemo} disabled={demoLoading || loading}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 border border-violet-500/25 transition-all disabled:opacity-40">
              {demoLoading ? <span className="w-3 h-3 border-2 border-violet-400/30 border-t-violet-400 rounded-full animate-spin" /> : <WandSparkles size={12} />}
              Try Demo
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero Section ─────────────────────────────────────────────── */}
      {!results && (
        <div className="relative z-10 max-w-5xl mx-auto px-6 pt-20 pb-14 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-slate-400 mb-8">
            <Zap size={11} className="text-violet-400" />
            Powered by Hugging Face · Zero-Shot NLP · No training required
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.1] mb-5">
            Turn raw text into<br />
            <TypewriterWords />
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-400 to-slate-600 text-4xl md:text-5xl">intelligence.</span>
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed mb-10">
            Upload any CSV of customer feedback, define your labels — and our zero-shot classification
            model instantly categorizes every row, extracts top keywords, and measures sentiment.
            <strong className="text-slate-200"> No ML training. No setup.</strong>
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-3 justify-center mb-12">
            {[
              { icon: Brain, label: "Zero-Shot Classification" },
              { icon: BarChart3, label: "TF-IDF Keyword Extraction" },
              { icon: Table2, label: "Sentiment Analysis" },
              { icon: Tag, label: "Custom Categories" },
            ].map(({ icon: Icon, label }) => (
              <span key={label} className="flex items-center gap-2 text-sm text-slate-400 bg-white/4 border border-white/8 px-4 py-2 rounded-full">
                <Icon size={14} className="text-violet-400" />
                {label}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-600 animate-bounce">
            <ChevronDown size={14} />
            Upload your data below to get started
          </div>
        </div>
      )}

      {/* ── Main Content ─────────────────────────────────────────────── */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">

        {/* ── Config + Results grid ─ */}
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-8 items-start">

          {/* LEFT: Config panel */}
          <div className={`rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-sm p-6 space-y-5 ${results ? "lg:sticky lg:top-20" : ""}`}>
            <div>
              <h2 className="text-sm font-semibold text-white mb-0.5">Configuration</h2>
              <p className="text-xs text-slate-500">Upload a CSV and define analysis parameters.</p>
              {!results && (
                <button onClick={runDemo} disabled={demoLoading || loading}
                  className="mt-3 w-full flex items-center justify-center gap-2 text-xs py-2 px-3 rounded-lg border border-violet-500/25 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 transition-all disabled:opacity-40">
                  {demoLoading ? <span className="w-3 h-3 border-2 border-violet-400/30 border-t-violet-400 rounded-full animate-spin"/> : <WandSparkles size={12}/>}
                  Load demo dataset (20 rows)
                </button>
              )}
            </div>
            <div className="h-px bg-slate-800" />
            <UploadForm onResults={setResults} onError={setError} onLoading={setLoading} />
            {results && (
              <button onClick={() => { setResults(null); setError(""); }}
                className="w-full py-2 text-xs text-slate-600 hover:text-slate-400 border border-slate-800 hover:border-slate-700 rounded-lg transition-colors">
                ← New Analysis
              </button>
            )}
          </div>

          {/* RIGHT: Results area */}
          <div className="min-h-[400px] mt-4 lg:mt-0">
            {/* Error */}
            {error && (
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/8 px-5 py-4 text-sm text-red-300">
                <svg className="mt-0.5 shrink-0 h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            {/* Loading skeleton */}
            {(loading || demoLoading) && !results && (
              <div className="space-y-4 animate-pulse">
                <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
                  {[...Array(5)].map((_,i) => <div key={i} className="h-24 rounded-xl bg-slate-800/80"/>)}
                </div>
                <div className="flex gap-2">{[...Array(3)].map((_,i) => <div key={i} className="h-9 w-28 rounded-lg bg-slate-800/80"/>)}</div>
                <div className="h-72 rounded-xl bg-slate-800/80"/>
                <div className="h-72 rounded-xl bg-slate-800/80"/>
              </div>
            )}

            {/* Results */}
            {results && !(loading || demoLoading) && <Dashboard data={results} />}

            {/* Empty state */}
            {!results && !(loading || demoLoading) && (
              <div className="flex flex-col items-center justify-center h-full min-h-[480px] text-center border border-dashed border-slate-800 rounded-2xl p-12">
                <div className="relative mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center">
                    <BarChart3 size={26} className="text-slate-600" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-violet-600 rounded-full flex items-center justify-center">
                    <Zap size={10} className="text-white" />
                  </div>
                </div>
                <h3 className="text-base font-semibold text-slate-300 mb-2">Ready to analyze</h3>
                <p className="text-sm text-slate-600 max-w-xs mb-6">
                  Upload a CSV or hit <span className="text-violet-400 font-medium">"Try Demo"</span> to see the full dashboard in action instantly.
                </p>
                <button onClick={runDemo} disabled={demoLoading}
                  className="flex items-center gap-2 text-sm px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-medium shadow-lg shadow-violet-500/25 transition-all hover:scale-[1.02] disabled:opacity-50">
                  <WandSparkles size={14} />
                  Load Demo Dataset
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
