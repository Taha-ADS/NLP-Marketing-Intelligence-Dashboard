"use client";

import React, { useState, useRef } from "react";
import { UploadCloud, Loader2, FileText, X, Tag, EyeOff, Zap } from "lucide-react";

interface UploadFormProps {
  onResults: (data: any) => void;
  onError: (error: string) => void;
  onLoading: (loading: boolean) => void;
}

export default function UploadForm({ onResults, onError, onLoading }: UploadFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [categories, setCategories] = useState("Pricing, Quality, Support, Feature Request");
  const [ignoreWords, setIgnoreWords] = useState("app, product, service, use, get, just, really");
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File | null | undefined) => {
    if (!f) return;
    if (!f.name.endsWith(".csv")) {
      onError("Only CSV files are supported.");
      return;
    }
    setFile(f);
    onError("");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { onError("Please select a CSV file."); return; }

    const categoryList = categories.split(",").map(s => s.trim()).filter(Boolean);
    if (categoryList.length < 2) {
      onError("Enter at least 2 comma-separated categories.");
      return;
    }

    setLoading(true);
    onLoading(true);
    onError("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("categories", categories);
    formData.append("ignore_words", ignoreWords);

    try {
      const res = await fetch("http://localhost:8000/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data?.detail?.message || data?.detail || data?.error || "Analysis failed.";
        throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
      }
      onResults(data);
    } catch (err: any) {
      onError(err.message || "Unexpected error. Is the backend running on port 8000?");
    } finally {
      setLoading(false);
      onLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* ── File Drop Zone ── */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
          <FileText size={12} />
          CSV Dataset
        </label>
        <div
          className={`relative rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-all duration-200
            ${isDragging ? "border-violet-500 bg-violet-500/10 scale-[1.01]" : "border-slate-700 hover:border-slate-500 hover:bg-slate-800/50"}
            ${file ? "border-violet-500/50 bg-violet-500/5" : ""}
          `}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            id="file-upload"
            type="file"
            accept=".csv"
            className="sr-only"
            onChange={e => handleFile(e.target.files?.[0])}
          />
          {file ? (
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-3 text-left min-w-0">
                <div className="shrink-0 w-9 h-9 rounded-lg bg-violet-500/20 flex items-center justify-center">
                  <FileText size={16} className="text-violet-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{file.name}</p>
                  <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
              </div>
              <button
                type="button"
                onClick={e => { e.stopPropagation(); setFile(null); }}
                className="shrink-0 ml-2 p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-400/10 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <div className="py-2">
              <UploadCloud className="mx-auto mb-2 text-slate-500" size={28} />
              <p className="text-sm font-medium text-slate-300">Drop a CSV or click to browse</p>
              <p className="text-xs text-slate-600 mt-1">UTF-8 encoded, any text column</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Categories ── */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
          <Tag size={12} />
          Target Categories
          <span className="ml-auto font-normal normal-case tracking-normal text-slate-600 text-xs">comma-separated</span>
        </label>
        <div className="relative">
          <input
            type="text"
            value={categories}
            onChange={e => setCategories(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500 transition-all"
            placeholder="e.g., Pricing, Quality, Support"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {categories.split(",").filter(c => c.trim()).map((cat, i) => (
            <span key={i} className="inline-flex items-center text-xs bg-violet-500/15 text-violet-300 px-2 py-0.5 rounded-full border border-violet-500/20">
              {cat.trim()}
            </span>
          ))}
        </div>
      </div>

      {/* ── Ignore Words ── */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
          <EyeOff size={12} />
          Ignore Words
          <span className="ml-auto font-normal normal-case tracking-normal text-slate-600 text-xs">comma-separated</span>
        </label>
        <input
          type="text"
          value={ignoreWords}
          onChange={e => setIgnoreWords(e.target.value)}
          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-500 focus:border-violet-500 transition-all"
          placeholder="e.g., app, product, just, really"
        />
      </div>

      {/* ── Submit ── */}
      <button
        type="submit"
        disabled={loading || !file}
        className="w-full relative py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2.5 transition-all duration-200
          bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500
          text-white disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none
          shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 hover:scale-[1.01] active:scale-[0.99]"
      >
        {loading ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            Analyzing&hellip;
          </>
        ) : (
          <>
            <Zap size={16} />
            Run Analysis
          </>
        )}
      </button>
    </form>
  );
}
