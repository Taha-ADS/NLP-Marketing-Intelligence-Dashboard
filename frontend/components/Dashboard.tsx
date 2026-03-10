"use client";

import React, { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, AreaChart, Area,
} from "recharts";
import {
  LayoutDashboard, Table2, Hash, TrendingUp,
  Layers, Award, Brain, ChevronDown, ChevronUp,
  ThumbsUp, ThumbsDown, Minus, BookOpen
} from "lucide-react";
import AnimatedCounter from "./AnimatedCounter";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface CategoryResult { name: string; value: number; percentage: number; confidence: number; }
interface SentimentBreakdown { positive: number; negative: number; neutral: number; positivePercent: number; negativePercent: number; neutralPercent: number; }
interface KeywordResult { text: string; value: number; isPhrase: boolean; }
interface RowResult { id: number; text: string; category: string; categoryConfidence: number; sentiment: string; sentimentScore: number; wordCount: number; }
interface TextStats { totalTexts: number; totalWords: number; avgWordsPerText: number; vocabularySize: number; avgSentenceLength: number; detectedColumn: string; }
interface AnalyzeResponse { textStats: TextStats; categoryDistribution: CategoryResult[]; sentimentBreakdown: SentimentBreakdown; topKeywords: KeywordResult[]; rowResults: RowResult[]; avgConfidence: number; }

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────
const PALETTE = ["#7c3aed","#6366f1","#ec4899","#f43f5e","#f97316","#eab308","#10b981","#14b8a6","#0ea5e9"];
const TT = { backgroundColor:"#0f172a", border:"1px solid #1e293b", borderRadius:"10px", color:"#f1f5f9", fontSize:"12px" };

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, sub, color, decimals=0, suffix="" }:
  { icon: React.ElementType; label: string; value: number; sub?: string; color: string; decimals?: number; suffix?: string }) {
  const ring: Record<string,string> = {
    violet:"border-violet-500/25 from-violet-500/10",
    indigo:"border-indigo-500/25 from-indigo-500/10",
    pink:"border-pink-500/25 from-pink-500/10",
    emerald:"border-emerald-500/25 from-emerald-500/10",
    amber:"border-amber-500/25 from-amber-500/10",
  };
  const text: Record<string,string> = {
    violet:"text-violet-400", indigo:"text-indigo-400", pink:"text-pink-400",
    emerald:"text-emerald-400", amber:"text-amber-400",
  };
  return (
    <div className={`rounded-xl border bg-gradient-to-br ${ring[color]} to-transparent p-5`}>
      <div className="flex items-start justify-between mb-3">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">{label}</p>
        <Icon size={16} className={`${text[color]} opacity-70`} />
      </div>
      <p className={`text-2xl font-bold text-white`}>
        <AnimatedCounter target={value} decimals={decimals} suffix={suffix} />
      </p>
      {sub && <p className="text-xs text-slate-600 mt-1">{sub}</p>}
    </div>
  );
}

function SentimentBadge({ s }: { s: string }) {
  const map: Record<string, { label: string; cls: string; icon: React.ElementType }> = {
    POSITIVE: { label: "Positive", cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25", icon: ThumbsUp },
    NEGATIVE: { label: "Negative", cls: "bg-red-500/15 text-red-400 border-red-500/25", icon: ThumbsDown },
    NEUTRAL:  { label: "Neutral",  cls: "bg-slate-500/15 text-slate-400 border-slate-500/25", icon: Minus },
  };
  const { label, cls, icon: Icon } = map[s] ?? map.NEUTRAL;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${cls}`}>
      <Icon size={10} /> {label}
    </span>
  );
}

function TabBtn({ label, icon: Icon, active, onClick }: { label: string; icon: React.ElementType; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200
        ${active ? "bg-violet-500/20 text-violet-300 border border-violet-500/30"
                 : "text-slate-500 hover:text-slate-300 hover:bg-slate-800/60"}`}>
      <Icon size={14} /> {label}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────────────────────
export default function Dashboard({ data }: { data: AnalyzeResponse }) {
  const [tab, setTab] = useState<"overview"|"rows"|"keywords">("overview");
  const [sort, setSort] = useState<{ col: keyof RowResult; dir: "asc"|"desc" }>({ col: "id", dir: "asc" });
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

  const { textStats, categoryDistribution, sentimentBreakdown, topKeywords, rowResults, avgConfidence } = data;
  const topCat = categoryDistribution[0];

  // ── Overview: radial sentiment data ─
  const sentimentPie = [
    { name: "Positive", value: sentimentBreakdown.positive, fill: "#10b981" },
    { name: "Negative", value: sentimentBreakdown.negative, fill: "#f43f5e" },
    { name: "Neutral",  value: sentimentBreakdown.neutral,  fill: "#64748b" },
  ];

  // ── Row table: sort + filter + paginate ─
  const filtered = rowResults
    .filter(r => !filter || r.text.toLowerCase().includes(filter.toLowerCase()) || r.category.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => {
      const av = a[sort.col], bv = b[sort.col];
      const cmp = typeof av === "number" ? (av as number) - (bv as number) : String(av).localeCompare(String(bv));
      return sort.dir === "asc" ? cmp : -cmp;
    });
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const pageRows = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const toggleSort = (col: keyof RowResult) => {
    setSort(s => s.col === col ? { col, dir: s.dir === "asc" ? "desc" : "asc" } : { col, dir: "asc" });
    setPage(1);
  };
  const SortIcon = ({ col }: { col: keyof RowResult }) =>
    sort.col === col ? (sort.dir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />) : null;

  return (
    <div className="space-y-6 animate-[fadeUp_0.4s_ease_both]">

      {/* ── Stat cards ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        <StatCard icon={LayoutDashboard} label="Records" value={textStats.totalTexts} sub={`from "${textStats.detectedColumn}"`} color="violet" />
        <StatCard icon={Layers}         label="Categories" value={categoryDistribution.length} sub="zero-shot labels" color="indigo" />
        <StatCard icon={BookOpen}       label="Total Words" value={textStats.totalWords} sub={`vocab: ${textStats.vocabularySize.toLocaleString()}`} color="amber" />
        <StatCard icon={Award}          label="Avg Confidence" value={Math.round(avgConfidence * 100)} suffix="%" decimals={0} sub="model certainty" color="emerald" />
        <StatCard icon={Brain}          label="Avg Length" value={textStats.avgWordsPerText} decimals={1} sub="words per text" color="pink" />
      </div>

      {/* ── Tabs ───────────────────────────────────────────────────────── */}
      <div className="flex gap-2 flex-wrap">
        <TabBtn label="Overview" icon={LayoutDashboard} active={tab === "overview"} onClick={() => setTab("overview")} />
        <TabBtn label={`Row Results (${rowResults.length})`} icon={Table2} active={tab === "rows"} onClick={() => setTab("rows")} />
        <TabBtn label="Keywords" icon={Hash} active={tab === "keywords"} onClick={() => setTab("keywords")} />
      </div>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* OVERVIEW TAB                                                       */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {tab === "overview" && (
        <div className="space-y-5">

          {/* Categories + Sentiment row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

            {/* ── Category donut ── */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 mb-4">Category Distribution</p>
              <div className="flex gap-4 items-center">
                <div className="h-52 flex-1 min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={72}
                           paddingAngle={4} dataKey="value" strokeWidth={0}>
                        {categoryDistribution.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={TT} formatter={(v:any,_:any,p:any) => [`${v} (${p.payload.percentage}%)`, p.payload.name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2.5 flex-1 min-w-0">
                  {categoryDistribution.map((cat, i) => (
                    <div key={cat.name}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{background: PALETTE[i % PALETTE.length]}} />
                          <span className="text-slate-200 truncate">{cat.name}</span>
                        </span>
                        <span className="text-slate-500 tabular-nums">{cat.percentage}%</span>
                      </div>
                      <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full" style={{width:`${cat.percentage}%`, background: PALETTE[i % PALETTE.length]}} />
                      </div>
                      <p className="text-[10px] text-slate-700 mt-0.5">confidence: {(cat.confidence*100).toFixed(1)}%</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Sentiment breakdown ── */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 mb-4">Sentiment Analysis</p>
              <div className="flex gap-4 items-center">
                <div className="h-52 flex-1 min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={sentimentPie} cx="50%" cy="50%" innerRadius={50} outerRadius={72}
                           paddingAngle={4} dataKey="value" strokeWidth={0}>
                        {sentimentPie.map((s, i) => <Cell key={i} fill={s.fill} />)}
                      </Pie>
                      <Tooltip contentStyle={TT} formatter={(v:any,_:any,p:any)=>[`${v} texts`, p.payload.name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-4 flex-1 min-w-0">
                  {[
                    { label: "Positive", count: sentimentBreakdown.positive, pct: sentimentBreakdown.positivePercent, color: "#10b981" },
                    { label: "Neutral",  count: sentimentBreakdown.neutral,  pct: sentimentBreakdown.neutralPercent,  color: "#64748b" },
                    { label: "Negative", count: sentimentBreakdown.negative, pct: sentimentBreakdown.negativePercent, color: "#f43f5e" },
                  ].map(s => (
                    <div key={s.label}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{background: s.color}} />
                          <span className="text-slate-200">{s.label}</span>
                        </span>
                        <span className="text-slate-500 tabular-nums">{s.count} ({s.pct}%)</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-700" style={{width:`${s.pct}%`, background: s.color}} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Corpus text stats bar ── */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 mb-4">Corpus Statistics</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              {[
                { label: "Total Texts", value: textStats.totalTexts.toLocaleString() },
                { label: "Total Words", value: textStats.totalWords.toLocaleString() },
                { label: "Unique Words", value: textStats.vocabularySize.toLocaleString() },
                { label: "Avg Text Length", value: `${textStats.avgWordsPerText} words` },
              ].map(s => (
                <div key={s.label} className="border-l border-slate-800 pl-4 first:border-l-0 first:pl-0">
                  <p className="text-xs text-slate-600 mb-0.5">{s.label}</p>
                  <p className="text-lg font-semibold text-white">{s.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* ROWS TAB                                                           */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {tab === "rows" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <input
              type="text"
              placeholder="Filter by text or category…"
              value={filter}
              onChange={e => { setFilter(e.target.value); setPage(1); }}
              className="w-full sm:w-72 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-500"
            />
            <p className="text-xs text-slate-500 shrink-0">{filtered.length} results</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-left">
                    {([
                      ["id","#"],["text","Text Preview"],["category","Category"],
                      ["categoryConfidence","Confidence"],["sentiment","Sentiment"],["wordCount","Words"]
                    ] as [keyof RowResult, string][]).map(([col, lbl]) => (
                      <th key={col}
                          className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 cursor-pointer hover:text-slate-300 select-none whitespace-nowrap"
                          onClick={() => toggleSort(col)}>
                        <span className="flex items-center gap-1">{lbl}<SortIcon col={col} /></span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((row, i) => (
                    <tr key={row.id} className={`border-b border-slate-800/60 transition-colors hover:bg-slate-800/40 ${i % 2 === 0 ? "" : "bg-slate-900/30"}`}>
                      <td className="px-4 py-3 text-slate-500 tabular-nums text-xs">{row.id}</td>
                      <td className="px-4 py-3 text-slate-300 max-w-xs">
                        <span className="line-clamp-2 text-xs">{row.text}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full"
                              style={{ background: PALETTE[categoryDistribution.findIndex(c=>c.name===row.category) % PALETTE.length] + "22",
                                       color: PALETTE[categoryDistribution.findIndex(c=>c.name===row.category) % PALETTE.length] }}>
                          {row.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400 tabular-nums text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-12 h-1 rounded-full bg-slate-800 overflow-hidden">
                            <div className="h-full rounded-full bg-violet-500" style={{width:`${row.categoryConfidence*100}%`}} />
                          </div>
                          {(row.categoryConfidence * 100).toFixed(0)}%
                        </div>
                      </td>
                      <td className="px-4 py-3"><SentimentBadge s={row.sentiment} /></td>
                      <td className="px-4 py-3 text-slate-500 tabular-nums text-xs">{row.wordCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-800 text-xs text-slate-500">
                <span>Page {page} of {totalPages}</span>
                <div className="flex gap-1">
                  {[...Array(Math.min(totalPages, 7))].map((_, i) => {
                    const p = i + 1;
                    return (
                      <button key={p} onClick={() => setPage(p)}
                              className={`w-7 h-7 rounded flex items-center justify-center transition-colors
                                ${p === page ? "bg-violet-500/30 text-violet-300" : "hover:bg-slate-800 text-slate-500 hover:text-slate-300"}`}>
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* KEYWORDS TAB                                                       */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {tab === "keywords" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

            {/* Bar chart */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 mb-4">Top Keywords by TF-IDF Score</p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topKeywords.slice(0,10)} layout="vertical" margin={{top:0,right:12,left:4,bottom:0}} barCategoryGap="28%">
                    <XAxis type="number" hide />
                    <YAxis dataKey="text" type="category" width={100} axisLine={false} tickLine={false} tick={{fill:"#94a3b8",fontSize:12}} />
                    <Tooltip contentStyle={TT} cursor={{fill:"rgba(148,163,184,0.04)"}} formatter={(v:any)=>[Number(v).toFixed(4),"TF-IDF"]} />
                    <defs>
                      <linearGradient id="kgrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#7c3aed"/><stop offset="100%" stopColor="#ec4899"/>
                      </linearGradient>
                    </defs>
                    <Bar dataKey="value" fill="url(#kgrad)" radius={[0,4,4,0]} barSize={13} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Keyword cloud pills */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">Keyword Cloud</p>
                <div className="flex gap-2 text-[10px] text-slate-600">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-violet-500/60"/> Single</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-pink-500/60"/> Phrase</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 content-start max-h-64 overflow-y-auto">
                {topKeywords.map((kw, i) => {
                  const maxVal = topKeywords[0]?.value || 1;
                  const rel = kw.value / maxVal;
                  const size = rel > 0.7 ? "text-sm px-3 py-1.5 font-semibold" : rel > 0.4 ? "text-xs px-2.5 py-1 font-medium" : "text-xs px-2 py-0.5";
                  const baseColor = kw.isPhrase ? "#ec4899" : "#7c3aed";
                  return (
                    <span key={i} className={`rounded-full border cursor-default transition-all hover:scale-105 ${size}`}
                          style={{ borderColor:`${baseColor}${Math.round(0.3+rel*0.4*255).toString(16).padStart(2,"0")}`,
                                   color:`${baseColor}${Math.round(0.6+rel*0.4*255).toString(16).padStart(2,"0")}`,
                                   backgroundColor:`${baseColor}18` }}>
                      {kw.text}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Keyword table */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">Keyword / Phrase</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">Type</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">TF-IDF Score</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 w-48">Relative Weight</th>
                </tr>
              </thead>
              <tbody>
                {topKeywords.map((kw, i) => (
                  <tr key={i} className="border-b border-slate-800/60 hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-2.5">
                      <span className="font-medium text-slate-200">{kw.text}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${kw.isPhrase ? "bg-pink-500/10 text-pink-400 border-pink-500/20" : "bg-violet-500/10 text-violet-400 border-violet-500/20"}`}>
                        {kw.isPhrase ? "Phrase" : "Keyword"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-400 tabular-nums text-xs">{kw.value.toFixed(4)}</td>
                    <td className="px-4 py-2.5">
                      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{width:`${(kw.value / (topKeywords[0]?.value || 1))*100}%`, background: kw.isPhrase ? "#ec4899" : "#7c3aed"}} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
