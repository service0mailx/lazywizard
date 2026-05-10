"use client";

import { useEffect, useState } from "react";
import { Layout } from "../components/Layout";
import { motion } from "framer-motion";

export default function DashboardPage() {
  const [usage, setUsage] = useState({ total: 0, byTool: {}, limit: 5, remaining: 5, tier: "free" });

  useEffect(() => {
    fetch("/api/usage/today")
      .then((res) => res.json())
      .then((data) => setUsage(data))
      .catch(() => {});
  }, []);

  return (
    <Layout title="Dashboard">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel rounded-2xl p-6"
          >
            <p className="text-sm text-on-surface-variant mb-1">Uses Today</p>
            <p className="text-3xl font-bold text-on-surface">{usage.total} / {usage.limit}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-panel rounded-2xl p-6"
          >
            <p className="text-sm text-on-surface-variant mb-1">Plan</p>
            <p className="text-3xl font-bold text-primary capitalize">{usage.tier}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
          >
            <div>
              <p className="text-sm text-on-surface-variant mb-1">Remaining</p>
              <p className="text-3xl font-bold text-secondary">{usage.remaining}</p>
            </div>
            <a
              href="/pricing"
              className="mt-4 text-center py-2 px-4 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-semibold hover:bg-primary/20 transition-all"
            >
              Upgrade Plan
            </a>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
