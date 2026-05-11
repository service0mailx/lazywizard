"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { Layout } from "../components/Layout";
import { LogoSelector } from "../components/Logo";
import { useChatStore, models } from "../hooks/useChat";
import { useSessionStore } from "../hooks/useSessionStore";
import { useLogoStore } from "../hooks/useLogo";

export default function UserPage() {
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.isAdmin ?? false;
  const { theme, setTheme } = useTheme();
  const { selectedModel, setModel, clearMessages } = useChatStore();
  const { sessionTTL, setSessionTTL, siteName, setSiteName, setLogoStyle } = useSessionStore();
  const { setLogo } = useLogoStore();
  const [temp, setTemp] = useState(0.7);
  const [siteNameInput, setSiteNameInput] = useState(siteName);

  if (status === "loading") {
    return (
      <Layout title="Profile">
        <div className="flex items-center justify-center h-[60vh]">
          <span className="material-symbols-outlined animate-spin text-primary text-3xl">progress_activity</span>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Profile">
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-[1280px] mx-auto">
          <header className="mb-6 md:mb-8">
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-3"
            >
              Profile
            </motion.h1>
            <p className="text-base md:text-lg text-on-surface-variant leading-relaxed">
              Manage your account and workspace preferences.
            </p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
            {/* Left Column */}
            <div className="lg:col-span-8 flex flex-col gap-4 md:gap-6">
              {/* Account Info */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-primary">badge</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Account
                  </h2>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-3xl">person</span>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-on-surface">{session?.user?.name || "User"}</p>
                    <p className="text-sm text-on-surface-variant">{session?.user?.email}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                        {session?.user?.plan || "free"} Plan
                      </span>
                      {isAdmin && (
                        <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-error/15 text-error">
                          Admin
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Model Selection */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-primary">psychology</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Model Selection
                  </h2>
                </div>
                <p className="text-sm text-on-surface-variant mb-4">
                  Choose the default engine for your AI tasks.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {models.slice(0, 6).map((model) => (
                    <button
                      key={model.id}
                      onClick={() => setModel(model.id)}
                      className={`relative flex flex-col rounded-lg p-4 border transition-all text-left ${
                        selectedModel === model.id
                          ? "border-primary bg-primary/5 shadow-[0_0_15px_rgba(208,188,255,0.2)]"
                          : "border-white/[0.06] bg-surface-container hover:border-secondary/50 hover:bg-surface-container-high"
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            selectedModel === model.id
                              ? "bg-primary/20 text-primary"
                              : "bg-surface-container-high text-on-surface-variant"
                          }`}
                        >
                          {selectedModel === model.id ? (
                            <span className="flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                              Active
                            </span>
                          ) : (
                            model.provider
                          )}
                        </span>
                        {selectedModel === model.id && (
                          <span className="material-symbols-outlined text-primary">check_circle</span>
                        )}
                      </div>
                      <span className={`font-semibold text-on-surface ${selectedModel === model.id ? "" : "group-hover:text-secondary"}`}>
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
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-secondary">tune</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Global Parameters
                  </h2>
                </div>
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="text-on-surface">Temperature (Creativity)</label>
                      <span className="text-[13px] font-semibold text-secondary">{temp.toFixed(1)}</span>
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
                    <div className="flex justify-between mt-2 text-[13px] font-semibold text-on-surface-variant">
                      <span>Precise</span>
                      <span>Creative</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Data Management */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="glass-panel rounded-xl p-5 md:p-6 border-l-4 border-l-error"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-error">database</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-error">
                    Data Management
                  </h2>
                </div>
                <p className="text-sm text-on-surface-variant mb-4">
                  Manage your stored prompts and session history.
                </p>
                <button
                  onClick={() => {
                    if (confirm("Clear all chat history? This cannot be undone.")) {
                      clearMessages();
                    }
                  }}
                  className="w-full py-3 px-4 rounded-lg border border-error/50 text-error hover:bg-error/10 hover:border-error transition-all flex justify-center items-center gap-2 text-sm font-semibold"
                >
                  <span className="material-symbols-outlined text-sm">delete_forever</span>
                  Clear Local Cache
                </button>
              </motion.div>
            </div>

            {/* Right Column */}
            <div className="lg:col-span-4 flex flex-col gap-4 md:gap-6">
              {/* Appearance */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-primary">palette</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Appearance
                  </h2>
                </div>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => setTheme("light")}
                    className={`flex items-center justify-between p-4 rounded-lg border transition-colors ${
                      theme === "light"
                        ? "border-primary bg-primary/5 shadow-[0_0_15px_rgba(208,188,255,0.15)]"
                        : "border-white/[0.06] bg-surface-container hover:bg-surface-container-high"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-on-surface-variant">light_mode</span>
                      <span className="text-on-surface">Light Mode</span>
                    </div>
                    {theme === "light" && <span className="material-symbols-outlined text-primary">check_circle</span>}
                  </button>
                  <button
                    onClick={() => setTheme("dark")}
                    className={`flex items-center justify-between p-4 rounded-lg border transition-colors ${
                      theme === "dark"
                        ? "border-primary bg-primary/5 shadow-[0_0_15px_rgba(208,188,255,0.15)]"
                        : "border-white/[0.06] bg-surface-container hover:bg-surface-container-high"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary">dark_mode</span>
                      <span className={`font-semibold ${theme === "dark" ? "text-primary" : "text-on-surface"}`}>
                        Dark Mode (HUD)
                      </span>
                    </div>
                    {theme === "dark" && <span className="material-symbols-outlined text-primary">check_circle</span>}
                  </button>
                </div>
              </motion.div>

              {/* Session Storage */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-secondary">timer</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Session Storage
                  </h2>
                </div>
                <p className="text-sm text-on-surface-variant mb-4">
                  Chat and generated images are removed after this time unless downloaded.
                </p>
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="text-on-surface">Auto-Delete Timeout</label>
                      <span className="text-[13px] font-semibold text-secondary">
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
                    <div className="flex justify-between mt-2 text-[13px] font-semibold text-on-surface-variant">
                      <span>Off</span>
                      <span>30 min</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Admin Settings — only for admins */}
              {isAdmin && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="glass-panel rounded-2xl p-5 md:p-6 border border-error/30"
                >
                  <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                    <span className="material-symbols-outlined text-error">admin_panel_settings</span>
                    <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-error">
                      Admin Settings
                    </h2>
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/10">
                    <h3 className="text-sm font-semibold text-on-surface mb-3">Logo Style</h3>
                    <LogoSelector
                      onSelect={async (id) => {
                        setLogoStyle(id);
                        setLogo(id);
                        await fetch("/api/admin/config", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ logoStyle: id }),
                        });
                      }}
                    />
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/10">
                    <h3 className="text-sm font-semibold text-on-surface mb-3">Site Name</h3>
                    <input
                      type="text"
                      value={siteNameInput}
                      onChange={(e) => setSiteNameInput(e.target.value)}
                      onBlur={async () => {
                        setSiteName(siteNameInput);
                        await fetch("/api/admin/config", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ siteName: siteNameInput }),
                        });
                      }}
                      maxLength={30}
                      className="w-full bg-surface-container-low border border-white/10 rounded-lg px-4 py-3 text-on-surface placeholder:text-outline-variant focus:border-secondary focus:shadow-[0_0_15px_rgba(93,230,255,0.2)] transition-all outline-none"
                      placeholder="Enter site name..."
                    />
                    <p className="text-xs text-on-surface-variant mt-2">Max 30 characters. Updates the brand name in the header and sidebar.</p>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
}
