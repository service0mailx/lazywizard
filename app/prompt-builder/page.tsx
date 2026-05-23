"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "../components/Layout";
import { useChatStore } from "../hooks/useChat";
import { useGuestSession } from "../hooks/useGuestSession";
import { useUsage } from "../hooks/useUsage";
import { useActivityStore } from "../hooks/useActivityStore";
import { UsageBadge } from "../components/UsageBadge";
import { UsageLimitModal } from "../components/UsageLimitModal";

const CATEGORIES = [
  { id: "code", label: "Code", icon: "code", color: "text-violet-400", border: "border-violet-500/30", bg: "bg-violet-500/10" },
  { id: "writing", label: "Writing", icon: "edit_note", color: "text-blue-400", border: "border-blue-500/30", bg: "bg-blue-500/10" },
  { id: "analysis", label: "Analysis", icon: "query_stats", color: "text-secondary", border: "border-secondary/30", bg: "bg-secondary/10" },
  { id: "creative", label: "Creative", icon: "auto_fix_high", color: "text-pink-400", border: "border-pink-500/30", bg: "bg-pink-500/10" },
  { id: "marketing", label: "Marketing", icon: "campaign", color: "text-orange-400", border: "border-orange-500/30", bg: "bg-orange-500/10" },
  { id: "research", label: "Research", icon: "science", color: "text-green-400", border: "border-green-500/30", bg: "bg-green-500/10" },
  { id: "education", label: "Education", icon: "school", color: "text-yellow-400", border: "border-yellow-500/30", bg: "bg-yellow-500/10" },
  { id: "business", label: "Business", icon: "business_center", color: "text-primary", border: "border-primary/30", bg: "bg-primary/10" },
];

const TONES = ["Professional", "Casual", "Technical", "Persuasive", "Creative", "Academic"];
const FORMATS = [
  { id: "direct", label: "Direct Prompt", desc: "A clean, direct instruction" },
  { id: "system", label: "System Prompt", desc: "Role-based system message" },
  { id: "chain", label: "Chain of Thought", desc: "Step-by-step reasoning prompt" },
];
const LENGTHS = ["Concise", "Balanced", "Detailed"];

const EXAMPLE_IDEAS = [
  "Summarize a research paper into bullet points",
  "Write unit tests for a REST API endpoint",
  "Draft a cold outreach email for B2B sales",
  "Explain quantum computing to a 10-year-old",
  "Refactor messy JavaScript code",
  "Generate a social media content calendar",
];

function buildMetaPrompt(idea: string, category: string, tone: string, format: string, length: string) {
  const formatInstructions: Record<string, string> = {
    direct: "a direct, clear instruction prompt",
    system: "a system prompt defining an AI assistant's role and behavior",
    chain: "a chain-of-thought prompt that guides the AI to reason step by step",
  };

  return `You are an expert prompt engineer. Create a high-quality, production-ready AI prompt based on the following specification.

Goal / Idea: ${idea}
Category: ${category}
Tone: ${tone}
Format Type: ${formatInstructions[format] || "direct prompt"}
Length: ${length === "Concise" ? "Keep it tight and minimal" : length === "Balanced" ? "Balanced — enough detail without being verbose" : "Comprehensive and detailed with examples or context"}

Output ONLY the finished prompt itself. Do not include any explanation, preamble, labels, or commentary. The output must be ready to paste directly into an AI chat interface.`;
}

export default function PromptBuilderPage() {
  const router = useRouter();
  const { clearMessages, addMessage } = useChatStore();
  useGuestSession();
  const { usage, showBadge, showModal, setShowModal, checkUsage } = useUsage();
  const { addActivity } = useActivityStore();
  const sessionId = typeof window !== "undefined" ? localStorage.getItem("guest-session-id") || "" : "";

  const [idea, setIdea] = useState("");
  const [context, setContext] = useState("");
  const [category, setCategory] = useState("code");
  const [tone, setTone] = useState("Professional");
  const [format, setFormat] = useState("direct");
  const [length, setLength] = useState("Balanced");
  const [building, setBuilding] = useState(false);
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const handleBuild = async () => {
    if (!idea.trim()) return;
    const allowed = await checkUsage("chat");
    if (!allowed) return;
    setBuilding(true);
    setError("");
    setResult("");

    const fullIdea = context.trim() ? `${idea.trim()}\n\nAdditional context: ${context.trim()}` : idea.trim();
    const metaPrompt = buildMetaPrompt(fullIdea, category, tone, format, length);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-guest-session-id": sessionId },
        body: JSON.stringify({ messages: [{ role: "user", content: metaPrompt }] }),
      });

      if (res.status === 429) {
        setShowModal(true);
        return;
      }
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      const output = data.content || data.error || "No output generated.";
      setResult(output);
      addActivity({ type: "prompt-builder", label: `Prompt: ${idea.trim().slice(0, 50)}`, tag: "Prompt Builder" });
    } catch {
      setError("Failed to generate prompt. Please try again.");
    } finally {
      setBuilding(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendToChat = () => {
    clearMessages();
    addMessage({ id: Date.now().toString(), role: "user", content: result });
    router.push("/chat");
  };

  const activeCategory = CATEGORIES.find((c) => c.id === category)!;

  return (
    <Layout title="Prompt Builder">
      <div className="min-h-[calc(100dvh-60px)] lg:min-h-[calc(100dvh-72px)] px-4 md:px-6 py-6 md:py-8 max-w-7xl mx-auto">

        {/* Page header */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>auto_fix_high</span>
            </div>
            <div>
              <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-on-surface">Prompt Builder</h1>
              <p className="text-xs text-on-surface-variant">Craft precision AI prompts in seconds</p>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* Left — Input Panel */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 }}
            className="lg:col-span-7 flex flex-col gap-5"
          >
            {/* Category */}
            <div className="bg-surface-container/40 border border-white/[0.07] rounded-2xl p-5 backdrop-blur-sm">
              <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-3 block">Category</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-semibold transition-all ${
                      category === cat.id
                        ? `${cat.bg} ${cat.border} ${cat.color}`
                        : "bg-white/[0.02] border-white/[0.07] text-on-surface-variant hover:bg-white/[0.05] hover:border-white/[0.12]"
                    }`}
                  >
                    <span className={`material-symbols-outlined text-[20px] ${category === cat.id ? cat.color : ""}`} style={{ fontVariationSettings: "'FILL' 1" }}>{cat.icon}</span>
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Idea input */}
            <div className="bg-surface-container/40 border border-white/[0.07] rounded-2xl p-5 backdrop-blur-sm">
              <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-3 block">
                Describe what you want the AI to do <span className="text-red-500 normal-case font-normal">*</span>
              </label>
              <textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="e.g. Summarize a technical research paper into 5 bullet points for a non-expert audience..."
                rows={4}
                className="w-full bg-surface-container-low/70 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:border-secondary/50 focus:shadow-[0_0_15px_rgba(86,220,245,0.12)] transition-all resize-none"
              />
              {/* Quick examples */}
              <div className="mt-3">
                <p className="text-[10px] text-on-surface-variant/40 mb-2">Quick examples:</p>
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLE_IDEAS.slice(0, 3).map((ex) => (
                    <button
                      key={ex}
                      onClick={() => setIdea(ex)}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.03] border border-white/[0.07] text-on-surface-variant hover:bg-white/[0.07] hover:text-on-surface transition-all"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Optional context */}
            <div className="bg-surface-container/40 border border-white/[0.07] rounded-2xl p-5 backdrop-blur-sm">
              <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-3 block">
                Additional context <span className="text-on-surface-variant/40 normal-case font-normal">(optional)</span>
              </label>
              <textarea
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Target audience, specific constraints, examples, or any extra detail..."
                rows={2}
                className="w-full bg-surface-container-low/70 border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:border-secondary/50 transition-all resize-none"
              />
            </div>
          </motion.div>

          {/* Right — Config + Output Panel */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-5 flex flex-col gap-5"
          >
            {/* Config */}
            <div className="bg-surface-container/40 border border-white/[0.07] rounded-2xl p-5 backdrop-blur-sm">
              <h3 className="font-semibold text-on-surface text-sm mb-5 flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-primary">tune</span>
                Configuration
              </h3>

              <div className="space-y-5">
                {/* Format */}
                <div>
                  <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-2.5 block">Prompt Format</label>
                  <div className="flex flex-col gap-2">
                    {FORMATS.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setFormat(f.id)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${
                          format === f.id
                            ? "bg-primary/10 border-primary/30 text-primary"
                            : "bg-white/[0.02] border-white/[0.07] text-on-surface-variant hover:bg-white/[0.05]"
                        }`}
                      >
                        <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${format === f.id ? "border-primary" : "border-on-surface-variant/30"}`}>
                          {format === f.id && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
                        </div>
                        <div>
                          <div className="text-xs font-semibold">{f.label}</div>
                          <div className="text-[11px] text-on-surface-variant/50">{f.desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tone */}
                <div>
                  <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-2.5 block">Tone</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TONES.map((t) => (
                      <button
                        key={t}
                        onClick={() => setTone(t)}
                        className={`py-2 rounded-lg text-xs font-semibold border transition-all ${
                          tone === t
                            ? "bg-secondary/15 border-secondary/40 text-secondary"
                            : "bg-white/[0.02] border-white/[0.07] text-on-surface-variant hover:bg-white/[0.05]"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Length */}
                <div>
                  <label className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest mb-2.5 block">Length</label>
                  <div className="grid grid-cols-3 gap-1.5 bg-surface-container-low/50 p-1 rounded-lg">
                    {LENGTHS.map((l) => (
                      <button
                        key={l}
                        onClick={() => setLength(l)}
                        className={`py-2 text-xs font-bold rounded-md transition-all ${
                          length === l
                            ? "bg-surface-container-high text-on-surface shadow-sm"
                            : "text-on-surface-variant hover:text-on-surface"
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Build button */}
              <button
                onClick={handleBuild}
                disabled={!idea.trim() || building}
                className="mt-6 w-full py-3.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-on-primary font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 transition-all shadow-[0_0_24px_rgba(208,188,255,0.3)]"
              >
                {building ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                    Generating…
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>bolt</span>
                    Build Prompt
                  </>
                )}
              </button>
            </div>

            {/* Output */}
            <div className="bg-surface-container/40 border border-white/[0.07] rounded-2xl overflow-hidden backdrop-blur-sm">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.07]">
                <span className="text-xs font-semibold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-primary">output</span>
                  Generated Prompt
                </span>
                {result && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleCopy}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[11px] text-on-surface-variant hover:text-on-surface hover:bg-white/[0.08] transition-all"
                    >
                      <span className="material-symbols-outlined text-[14px]">{copied ? "check" : "content_copy"}</span>
                      {copied ? "Copied" : "Copy"}
                    </button>
                    <button
                      onClick={handleSendToChat}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-secondary/15 border border-secondary/30 text-[11px] text-secondary hover:bg-secondary/25 transition-all"
                    >
                      <span className="material-symbols-outlined text-[14px]">send</span>
                      Use in Chat
                    </button>
                  </div>
                )}
              </div>

              <div className="min-h-[200px] p-5">
                <AnimatePresence mode="wait">
                  {error ? (
                    <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-sm text-red-400">
                      <span className="material-symbols-outlined text-[18px]">error</span>
                      {error}
                    </motion.div>
                  ) : building ? (
                    <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center h-[160px] gap-3">
                      <div className="relative w-10 h-10">
                        <div className="absolute inset-0 rounded-full border-2 border-primary/20" />
                        <div className="absolute inset-0 rounded-full border-t-2 border-secondary animate-spin" />
                      </div>
                      <p className="text-[11px] font-semibold text-secondary/70 uppercase tracking-widest">Crafting your prompt…</p>
                    </motion.div>
                  ) : result ? (
                    <motion.div key="result" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                      <div className="relative">
                        <div className="absolute -left-2 top-1 w-[2px] h-full bg-gradient-to-b from-secondary to-primary rounded-full" />
                        <pre className="text-sm text-on-surface leading-relaxed whitespace-pre-wrap font-sans pl-3">
                          {result}
                        </pre>
                      </div>
                      <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center gap-3 flex-wrap">
                        <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border ${activeCategory.bg} ${activeCategory.border} ${activeCategory.color}`}>
                          <span className="material-symbols-outlined text-[12px]">{activeCategory.icon}</span>
                          {activeCategory.label}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/[0.03] border border-white/[0.07] text-on-surface-variant">{tone}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/[0.03] border border-white/[0.07] text-on-surface-variant">{FORMATS.find(f => f.id === format)?.label}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/[0.03] border border-white/[0.07] text-on-surface-variant">{length}</span>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center h-[160px] gap-3 opacity-40">
                      <div className="w-12 h-12 rounded-full border border-dashed border-on-surface-variant/30 flex items-center justify-center">
                        <span className="material-symbols-outlined text-2xl text-on-surface-variant">auto_fix_high</span>
                      </div>
                      <p className="text-sm text-on-surface-variant text-center">Your generated prompt will appear here</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
      <UsageBadge remaining={usage?.remaining ?? 0} limit={usage?.limit ?? 0} visible={showBadge} />
      <UsageLimitModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </Layout>
  );
}
