"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { Layout } from "../components/Layout";

interface UsageData {
  total: number;
  byTool: Record<string, number>;
  limit: number;
  remaining: number;
  tier: string;
}

const plans = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Perfect for casual users exploring AI tools.",
    features: ["5 uses per day", "Basic models", "Standard speed", "Community support"],
    cta: "Current Plan",
    disabled: true,
  },
  {
    id: "pro",
    name: "Pro",
    price: "$9.99",
    period: "/month",
    description: "Unlock higher limits and premium features.",
    features: ["50 uses per day", "All models including GPT-4o", "Priority speed", "Email support"],
    cta: "Upgrade to Pro",
    disabled: false,
    highlight: true,
  },
  {
    id: "lifetime",
    name: "Lifetime",
    price: "$99",
    period: "one-time",
    description: "Pay once, use forever. Best value.",
    features: ["Unlimited uses", "All current & future models", "Fastest speed", "Priority support", "Early access to new tools"],
    cta: "Get Lifetime",
    disabled: false,
  },
];

const mockInvoices = [
  { id: "inv_001", date: "2026-05-01", amount: "$9.99", status: "paid", plan: "Pro" },
  { id: "inv_002", date: "2026-04-01", amount: "$9.99", status: "paid", plan: "Pro" },
  { id: "inv_003", date: "2026-03-01", amount: "$9.99", status: "paid", plan: "Pro" },
];

export default function BillingPage() {
  const { data: session } = useSession();
  const [usage, setUsage] = useState<UsageData | null>(null);

  useEffect(() => {
    fetch("/api/usage/today")
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) setUsage(data);
      })
      .catch(() => {});
  }, []);

  const currentPlan = plans.find((p) => p.id === (session?.user?.plan || "free")) || plans[0];
  const progress = usage ? Math.min(100, (usage.total / usage.limit) * 100) : 0;

  return (
    <Layout title="Billing">
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-[1280px] mx-auto">
          <header className="mb-6 md:mb-8">
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-3"
            >
              Billing & Plans
            </motion.h1>
            <p className="text-base md:text-lg text-on-surface-variant leading-relaxed">
              Manage your subscription, usage, and payment history.
            </p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
            {/* Left Column */}
            <div className="lg:col-span-8 flex flex-col gap-4 md:gap-6">
              {/* Current Usage */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-primary">data_usage</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Today's Usage
                  </h2>
                </div>

                {usage ? (
                  <div className="space-y-5">
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-on-surface font-medium">Total Used</span>
                        <span className="text-on-surface-variant">
                          {usage.total} / {usage.limit}
                        </span>
                      </div>
                      <div className="w-full h-3 bg-surface-container-highest rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                          className={`h-full rounded-full ${progress > 80 ? "bg-error" : progress > 50 ? "bg-secondary" : "bg-primary"}`}
                        />
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1">
                        {usage.remaining} remaining today
                      </p>
                    </div>

                    {Object.entries(usage.byTool).length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {Object.entries(usage.byTool).map(([tool, count]) => (
                          <div key={tool} className="glass-panel rounded-xl p-3 border border-white/[0.04]">
                            <p className="text-xs text-on-surface-variant uppercase tracking-wider">{tool}</p>
                            <p className="text-lg font-bold text-on-surface">{count}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-8">
                    <span className="material-symbols-outlined animate-spin text-primary text-2xl">progress_activity</span>
                  </div>
                )}
              </motion.div>

              {/* Plan Comparison */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-secondary">payments</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Choose Your Plan
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {plans.map((plan, index) => (
                    <motion.div
                      key={plan.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 + index * 0.08 }}
                      className={`relative rounded-2xl p-5 border transition-all ${
                        plan.highlight
                          ? "border-primary/30 bg-primary/[0.03]"
                          : "border-white/[0.06] bg-surface-container/40"
                      } ${currentPlan.id === plan.id ? "ring-1 ring-primary/40" : ""}`}
                    >
                      {plan.highlight && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-primary text-on-primary text-[10px] font-bold uppercase tracking-wider">
                          Most Popular
                        </div>
                      )}
                      {currentPlan.id === plan.id && (
                        <div className="absolute top-3 right-3">
                          <span className="material-symbols-outlined text-primary text-lg">check_circle</span>
                        </div>
                      )}

                      <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-on-surface mb-1">
                        {plan.name}
                      </h3>
                      <div className="flex items-baseline gap-1 mb-3">
                        <span className="text-2xl font-bold text-on-surface">{plan.price}</span>
                        <span className="text-xs text-on-surface-variant">{plan.period}</span>
                      </div>
                      <p className="text-sm text-on-surface-variant mb-4">{plan.description}</p>

                      <ul className="space-y-2 mb-5">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-2 text-sm text-on-surface-variant">
                            <span className="material-symbols-outlined text-primary text-[16px] mt-0.5">check</span>
                            {f}
                          </li>
                        ))}
                      </ul>

                      <button
                        disabled={plan.disabled || currentPlan.id === plan.id}
                        className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all ${
                          plan.disabled || currentPlan.id === plan.id
                            ? "bg-surface-container-high text-on-surface-variant cursor-not-allowed"
                            : plan.highlight
                              ? "bg-primary text-on-primary hover:shadow-[0_0_20px_rgba(208,188,255,0.4)]"
                              : "bg-surface-container-high text-on-surface hover:bg-surface-container-highest border border-white/[0.06]"
                        }`}
                      >
                        {currentPlan.id === plan.id ? "Current Plan" : plan.cta}
                      </button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Right Column */}
            <div className="lg:col-span-4 flex flex-col gap-4 md:gap-6">
              {/* Current Plan Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-primary">verified</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Current Plan
                  </h2>
                </div>

                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-2xl">workspace_premium</span>
                  </div>
                  <div>
                    <p className="font-semibold text-on-surface text-lg">{currentPlan.name}</p>
                    <p className="text-sm text-on-surface-variant">{currentPlan.price} {currentPlan.period}</p>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  {currentPlan.features.slice(0, 3).map((f) => (
                    <div key={f} className="flex items-center gap-2 text-sm text-on-surface-variant">
                      <span className="material-symbols-outlined text-primary text-[16px]">check</span>
                      {f}
                    </div>
                  ))}
                </div>

                <Link
                  href="/pricing"
                  className="block w-full text-center py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-semibold hover:bg-primary/20 transition-all"
                >
                  View Pricing Details
                </Link>
              </motion.div>

              {/* Payment History */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass-panel rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                  <span className="material-symbols-outlined text-secondary">receipt_long</span>
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                    Payment History
                  </h2>
                </div>

                {mockInvoices.length > 0 ? (
                  <div className="space-y-3">
                    {mockInvoices.map((inv) => (
                      <div key={inv.id} className="flex items-center justify-between p-3 rounded-xl bg-surface-container/40 border border-white/[0.04]">
                        <div>
                          <p className="text-sm font-medium text-on-surface">{inv.plan}</p>
                          <p className="text-xs text-on-surface-variant">{inv.date}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-on-surface">{inv.amount}</p>
                          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                            {inv.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-on-surface-variant text-center py-4">No payment history yet.</p>
                )}
              </motion.div>
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
}
