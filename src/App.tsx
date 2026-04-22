import React, { useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { Copy, ThumbsUp, Loader2, Link as LinkIcon, FileText, AlertCircle } from "lucide-react";
import { cn } from "./lib/utils";

interface CommentResult {
  originalComment: string;
  author: string;
  isFavorable: boolean;
  suggestedResponse: string;
}

export default function App() {
  const [url, setUrl] = useState("");
  const [rawText, setRawText] = useState("");
  const [mode, setMode] = useState<"url" | "paste">("url");
  const [templateRule, setTemplateRule] = useState("engaging");
  const [customTemplate, setCustomTemplate] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<CommentResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResults(null);

    if (mode === "url" && !url) {
      setError("Please enter a valid URL.");
      setLoading(false);
      return;
    }
    if (mode === "paste" && !rawText) {
      setError("Please paste the comments text.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          mode, 
          url: mode === "url" ? url : undefined, 
          rawText: mode === "paste" ? rawText : undefined,
          templateRule,
          customTemplate
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to analyze comments.");
      }

      setResults(data.comments);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans pb-12">
      <header className="bg-slate-800 text-white px-4 sm:px-8 py-4 flex items-center justify-between shadow-sm">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ThumbsUp className="w-6 h-6 text-blue-400" />
            <h1 className="text-xl font-extrabold tracking-wide uppercase">EngageMate</h1>
            <span className="opacity-60 text-[10px] ml-1 uppercase font-bold tracking-widest hidden sm:inline-block px-1.5 py-0.5 bg-slate-700 rounded text-slate-200">V2.4 PRO</span>
          </div>
          <div className="text-sm hidden sm:block">
            <span className="opacity-80">Logged in as</span> <b className="font-semibold text-blue-400">Marketing_Admin</b>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <section className="bg-white rounded-lg shadow-sm border border-slate-200">
          <div className="p-5 border-b border-slate-200">
            <h2 className="text-lg font-bold text-slate-900">Target Content Acquisition</h2>
            <p className="text-sm text-slate-500 mt-0.5">Configure scraper settings to target positive engagements.</p>
          </div>

          <div className="p-5">
            <Tabs.Root value={mode} onValueChange={(v) => setMode(v as "url" | "paste")}>
              <Tabs.List className="flex border-b border-slate-200 mb-6">
                <Tabs.Trigger
                  value="url"
                  className={cn(
                    "flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold border-b-2 transition-colors",
                    mode === "url" ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <LinkIcon className="w-4 h-4" />
                  URL Scraper
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="paste"
                  className={cn(
                    "flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold border-b-2 transition-colors",
                    mode === "paste" ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <FileText className="w-4 h-4" />
                  Direct Text Input
                </Tabs.Trigger>
              </Tabs.List>

              <form onSubmit={handleAnalyze} className="space-y-5">
                <Tabs.Content value="url" className="space-y-4">
                  <div className="bg-slate-50 border border-slate-200 p-4 rounded text-sm text-slate-700 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold mb-1 text-slate-900 text-xs tracking-wider uppercase">API STATUS: LIMITED BANDWIDTH</div>
                      Facebook currently blocks automated parsing. Use <strong>Direct Text Input</strong> for higher reliability.
                    </div>
                  </div>
                  <div>
                    <label htmlFor="url" className="block text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                      Target URL Source
                    </label>
                    <input
                      id="url"
                      type="url"
                      placeholder="https://www.facebook.com/public/post/..."
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition-all text-sm"
                    />
                  </div>
                </Tabs.Content>

                <Tabs.Content value="paste" className="space-y-4">
                  <div>
                    <label htmlFor="rawText" className="block text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                      Raw Data Stream
                    </label>
                    <textarea
                      id="rawText"
                      placeholder="Paste the raw text of the comments here (auto-filter will remove timestamps and UI artifacts)..."
                      value={rawText}
                      onChange={(e) => setRawText(e.target.value)}
                      rows={6}
                      className="w-full px-3 py-2 border border-slate-300 rounded focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none resize-y transition-all text-sm font-mono text-slate-700 bg-white"
                    />
                  </div>
                </Tabs.Content>

                <div className="pt-2 border-t border-slate-100 pb-2">
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="template" className="block text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                        Response Strategy & Template
                      </label>
                      <select
                        id="template"
                        value={templateRule}
                        onChange={(e) => setTemplateRule(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition-all text-sm bg-white text-slate-700 font-semibold"
                      >
                        <option value="engaging">Engaging (Ask a follow-up question)</option>
                        <option value="appreciation">Gratitude (Warm & Appreciative)</option>
                        <option value="professional">Professional (Formal & Brand-Safe)</option>
                        <option value="short">Short & Punchy (Emojis, quick reply)</option>
                        <option value="custom">Custom Template...</option>
                      </select>
                    </div>
                    {templateRule === "custom" && (
                      <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                        <label htmlFor="customTemplate" className="block text-[10px] font-bold text-blue-600 uppercase tracking-wide mb-1.5">
                          Custom Response Formula
                        </label>
                        <textarea
                          id="customTemplate"
                          placeholder="e.g. Thanks for the comment [Name]! I totally agree about [Topic]. Have you also noticed [Insight]?"
                          value={customTemplate}
                          onChange={(e) => setCustomTemplate(e.target.value)}
                          rows={2}
                          className="w-full px-3 py-2 border border-blue-200 bg-blue-50/30 rounded focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none resize-y transition-all text-sm text-slate-700"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-1 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors text-sm"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {loading ? "Processing..." : "Start Crawl & Generate"}
                  </button>
                  <div className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded bg-white text-sm font-semibold text-slate-600 sm:w-auto w-full justify-center">
                    <input type="checkbox" checked readOnly className="w-4 h-4 text-blue-600 rounded" />
                    <span>Favor My Sentiment</span>
                  </div>
                </div>

                {error && (
                  <div className="p-3 mt-4 bg-red-50 border border-red-200 text-red-700 rounded text-sm font-medium">
                    {error}
                  </div>
                )}
              </form>
            </Tabs.Root>
          </div>
        </section>

        {results && (
          <section className="bg-white rounded-lg shadow-sm border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">Live Comment Stream</h2>
              <span className="bg-green-100 text-green-800 text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wide border border-green-200">
                {results.filter(r => r.isFavorable).length} Positive Found
              </span>
            </div>

            {results.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-slate-300 rounded bg-slate-50 text-slate-500 text-sm">
                No comments found in the provided text. Please check the input and try again.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {results.map((result, idx) => (
                  <div 
                    key={idx} 
                    className={cn(
                      "flex flex-col md:flex-row rounded border overflow-hidden transition-all",
                      result.isFavorable ? "border-slate-200 bg-white shadow-sm" : "border-slate-200 bg-slate-50 opacity-70"
                    )}
                  >
                    {/* Left: Original Comment */}
                    <div className="p-4 md:w-1/2 border-b md:border-b-0 md:border-r border-slate-200">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-bold text-slate-900 text-sm">
                          {result.author || "Anonymous Reviewer"}
                        </span>
                        {result.isFavorable ? (
                          <span className="inline-flex items-center text-[10px] font-bold text-green-800 bg-green-100 px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-green-200">
                            Positive
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-[10px] font-bold text-slate-600 bg-slate-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-slate-300">
                            Neutral/Neg
                          </span>
                        )}
                      </div>
                      <p className="text-slate-700 text-[13px] leading-relaxed border-l-2 border-slate-300 pl-3">
                        "{result.originalComment}"
                      </p>
                    </div>

                    {/* Right: Suggested Reply */}
                    <div className="p-4 md:w-1/2 flex flex-col justify-between">
                      <div>
                        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Automated Reply Draft</h4>
                        {result.isFavorable ? (
                          <p className="text-slate-900 text-[13px] leading-relaxed">
                            {result.suggestedResponse}
                          </p>
                        ) : (
                          <p className="text-slate-500 text-[13px] italic">
                            Action skipped. Optimize engagement focusing on positive sentiment.
                          </p>
                        )}
                      </div>
                      
                      {result.isFavorable && (
                        <div className="mt-4 flex justify-end">
                          <button
                            onClick={() => copyToClipboard(result.suggestedResponse, idx)}
                            className="px-3 py-1.5 border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-bold rounded text-[11px] flex items-center gap-1.5 transition-colors uppercase tracking-wide"
                          >
                            {copiedIndex === idx ? (
                              <span className="text-green-600 flex items-center gap-1">
                                Copied!
                              </span>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Draft Reply
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
