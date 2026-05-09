"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { useTheme } from "next-themes";
import { LogoSelector } from "../components/Logo";
import { useChatStore, models } from "../hooks/useChat";
import { useSessionStore } from "../hooks/useSessionStore";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { selectedModel, setModel, clearMessages } = useChatStore();
  const { sessionTTL, setSessionTTL, siteName, setSiteName } = useSessionStore();
  const [temp, setTemp] = useState(0.7);
  const [siteNameInput, setSiteNameInput] = useState(siteName);

  const sectionClass = "glass-panel rounded-2xl p-6 md:p-8";
  const headerClass = "flex items-center gap-3 mb-6 pb-4 border-b border-white/[0.06]";
  const iconClass = "w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center";
  const titleClass = "font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface tracking-tight";

  return (
    <Layout title="Settings">
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-[1280px] mx-auto">
          <header className="mb-8 md:mb-10">
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-3 tracking-tight"
            >
              Settings
            </motion.h1>
            <p className="text-base md:text-lg text-on-surface-variant max-w-xl">
              Configure your workspace and processing parameters.
            </p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6">
            {/* Left Column */}
            <div className="lg:col-span-8 flex flex-col gap-5 md:gap-6">
              {/* Model Selection */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={sectionClass}
              >
                <div className={headerClass}>
                  <div className={iconClass}>
                    <span className="material-symbols-outlined text-primary">psychology</span>
                  </div>
                  <h2 className={titleClass}>Model Selection</h2>
                </div>
                <p className="text-sm text-on-surface-variant mb-5">
                  Choose the default engine for your AI tasks.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {models.slice(0, 6).map((model) => (
                    <button
                      key={model.id}
                      onClick={() => setModel(model.id)}
                      className={`relative flex flex-col rounded-xl p-4 border transition-all duration-200 text-left ${
                        selectedModel === model.id
                          ? "border-primary bg-primary/5 shadow-[0_0_20px_rgba(167,139,250,0.12)]"
                          : "border-white/[0.06] bg-surface-container hover:border-white/10 hover:bg-surface-container-high"
                      }`}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                            selectedModel === model.id
                              ? "bg-primary/20 text-primary"
                              : "bg-surface-container-high text-on-surface-variant"
                          }`}
                        >
                          {selectedModel === model.id ? (
                            <span className="flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                              Active
                            </span>
                          ) : (
                            model.provider
                          )}
                        </span>
                        {selectedModel === model.id && (
                          <span className="material-symbols-outlined text-primary text-xl">check_circle</span>
                        )}
                      </div>
                      <span className={`font-semibold text-on-surface text-sm ${selectedModel === model.id ? "" : ""}`}>
                        {model.name}
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>

              {/* Global Parameters */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className={sectionClass}
              >
                <div className={headerClass}>
                  <div className={`${iconClass} bg-secondary/10 border-secondary/20`}>
                    <span className="material-symbols-outlined text-secondary">tune</span>
                  </div>
                  <h2 className={titleClass}>Global Parameters</h2>
                </div>

                <div className="space-y-8">
                  <div>
                    <div className="flex justify-between mb-3">
                      <label className="text-on-surface font-medium text-sm">Temperature (Creativity)</label>
                      <span className="text-sm font-bold text-secondary bg-secondary/10 px-2.5 py-1 rounded-lg">{temp.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={temp}
                      onChange={(e) => setTemp(parseFloat(e.target.value))}
                      className="w-full h-2 bg-surface-container-highest rounded-full appearance-none cursor-pointer accent-secondary"
                    />
                    <div className="flex justify-between mt-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                      <span>Precise</span>
                      <span>Creative</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Right Column */}
            <div className="lg:col-span-4 flex flex-col gap-5 md:gap-6">
              {/* Appearance */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className={sectionClass}
              >
                <div className={headerClass}>
                  <div className={iconClass}>
                    <span className="material-symbols-outlined text-primary">palette</span>
                  </div>
                  <h2 className={titleClass}>Appearance</h2>
                </div>
                <div className="flex flex-col gap-2.5">
                  <button
                    onClick={() => setTheme("light")}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all duration-200 ${
                      theme === "light"
                        ? "border-primary bg-primary/5 shadow-[0_0_15px_rgba(167,139,250,0.1)]"
                        : "border-white/[0.06] bg-surface-container hover:bg-surface-container-high"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-on-surface-variant">light_mode</span>
                      <span className="text-on-surface font-medium">Light Mode</span>
                    </div>
                    {theme === "light" && (
                      <span className="material-symbols-outlined text-primary">check_circle</span>
                    )}
                  </button>
                  <button
                    onClick={() => setTheme("dark")}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all duration-200 ${
                      theme === "dark"
                        ? "border-primary bg-primary/5 shadow-[0_0_15px_rgba(167,139,250,0.1)]"
                        : "border-white/[0.06] bg-surface-container hover:bg-surface-container-high"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary">dark_mode</span>
                      <span className={`font-semibold ${theme === "dark" ? "text-primary" : "text-on-surface"}`}>
                        Dark Mode
                      </span>
                    </div>
                    {theme === "dark" && (
                      <span className="material-symbols-outlined text-primary">check_circle</span>
                    )}
                  </button>
                </div>

                <div className="mt-6 pt-5 border-t border-white/[0.06]">
                  <h3 className="text-sm font-semibold text-on-surface mb-3">Logo Style</h3>
                  <LogoSelector />
                </div>

                <div className="mt-6 pt-5 border-t border-white/[0.06]">
                  <h3 className="text-sm font-semibold text-on-surface mb-3">Site Name</h3>
                  <input
                    type="text"
                    value={siteNameInput}
                    onChange={(e) => setSiteNameInput(e.target.value)}
                    onBlur={() => setSiteName(siteNameInput)}
                    maxLength={30}
                    className="w-full bg-surface-container-low border border-white/[0.08] rounded-xl px-4 py-3 text-on-surface placeholder:text-outline-variant focus:border-secondary focus:shadow-[0_0_15px_rgba(56,189,248,0.1)] transition-all outline-none"
                    placeholder="Enter site name..."
                  />
                  <p className="text-xs text-on-surface-variant/70 mt-2">Max 30 characters. Updates the brand name in the header and sidebar.</p>
                </div>
              </motion.div>

              {/* Session Storage */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className={sectionClass}
              >
                <div className={headerClass}>
                  <div className={`${iconClass} bg-secondary/10 border-secondary/20`}>
                    <span className="material-symbols-outlined text-secondary">timer</span>
                  </div>
                  <h2 className={titleClass}>Session Storage</h2>
                </div>
                <p className="text-sm text-on-surface-variant mb-5">
                  Chat and generated images are removed after this time unless downloaded.
                </p>
                <div className="space-y-8">
                  <div>
                    <div className="flex justify-between mb-3">
                      <label className="text-on-surface font-medium text-sm">Auto-Delete Timeout</label>
                      <span className="text-sm font-bold text-secondary bg-secondary/10 px-2.5 py-1 rounded-lg">
                        {sessionTTL === 0 ? "Disabled" : `${sessionTTL} min`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="30"
                      step="1"
                      value={sessionTTL}
                      onChange={(e) => setSessionTTL(parseInt(e.target.value))}
                      className="w-full h-2 bg-surface-container-highest rounded-full appearance-none cursor-pointer accent-secondary"
                    />
                    <div className="flex justify-between mt-3 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                      <span>Off</span>
                      <span>30 min</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Data Management */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className={`${sectionClass} border-l-4 border-l-destructive/60`}
              >
                <div className={headerClass}>
                  <div className="w-10 h-10 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-destructive">database</span>
                  </div>
                  <h2 className={`${titleClass} text-destructive`}>Data Management</h2>
                </div>
                <p className="text-sm text-on-surface-variant mb-5">
                  Manage your stored prompts and session history.
                </p>
                <button
                  onClick={() => {
                    if (confirm("Clear all chat history? This cannot be undone.")) {
                      clearMessages();
                    }
                  }}
                  className="w-full py-3 px-4 rounded-xl border border-destructive/30 text-destructive hover:bg-destructive/10 hover:border-destructive/50 transition-all flex justify-center items-center gap-2 text-sm font-semibold"
                >
                  <span className="material-symbols-outlined text-sm">delete_forever</span>
                  Clear Local Cache
                </button>
              </motion.div>
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
}
