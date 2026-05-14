"use client";

import { useState, useEffect, Suspense } from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Layout } from "../components/Layout";
import { UsageRing } from "../components/billing/UsageRing";
import { PlanCard } from "../components/billing/PlanCard";
import { PaymentHistory } from "../components/billing/PaymentHistory";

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
  },
  {
    id: "pro",
    name: "Pro",
    price: "$9.99",
    period: "/month",
    description: "Unlock higher limits and premium features.",
    features: ["50 uses per day", "All models including GPT-4o", "Priority speed", "Email support"],
    highlight: true,
  },
  {
    id: "lifetime",
    name: "Lifetime",
    price: "$99",
    period: "one-time",
    description: "Pay once, use forever. Best value.",
    features: ["Unlimited uses", "All current & future models", "Fastest speed", "Priority support", "Early access"],
  },
];

function CheckoutBanners() {
  const searchParams = useSearchParams();
  const success = searchParams.get("success");
  const canceled = searchParams.get("canceled");

  if (!success && !canceled) return null;

  return (
    <>
      {success && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 rounded-xl bg-success/10 border border-success/20 text-success"
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined">check_circle</span>
            <span>Payment successful! Your plan has been updated.</span>
          </div>
        </motion.div>
      )}

      {canceled && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 rounded-xl bg-warning/10 border border-warning/20 text-warning"
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined">info</span>
            <span>Checkout canceled. No charges were made.</span>
          </div>
        </motion.div>
      )}
    </>
  );
}

export default function BillingPage() {
  const { data: session } = useSession();
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    fetch("/api/usage/today")
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) setUsage(data);
      })
      .catch(() => {});
  }, []);

  const handleUpgrade = async (planId: string) => {
    setError("");
    if (!session?.user) {
      window.location.href = "/login?callbackUrl=/billing";
      return;
    }
    setCheckoutLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "Failed to start checkout. Please try again.");
        setCheckoutLoading(false);
      }
    } catch {
      setError("Failed to start checkout. Please try again.");
      setCheckoutLoading(false);
    }
  };

  const handleManageSubscription = async () => {
    setError("");
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "Failed to open billing portal.");
      }
    } catch {
      setError("Failed to open billing portal. Please try again.");
    }
  };

  const currentPlanId = session?.user?.plan || "free";
  const isUnlimited = usage?.tier === "admin" || usage?.tier === "lifetime";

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

          <Suspense>
            <CheckoutBanners />
          </Suspense>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-xl bg-error/10 border border-error/20 text-error"
            >
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined">error</span>
                <span>{error}</span>
              </div>
            </motion.div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
            {/* Main Column */}
            <div className="lg:col-span-8 flex flex-col gap-4 md:gap-6">
              {/* Usage Stats */}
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
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <UsageRing
                      used={usage.total}
                      limit={isUnlimited ? Math.max(usage.total, 1) : usage.limit}
                    />
                    <div className="flex-1 space-y-3 w-full">
                      <div className="grid grid-cols-3 gap-3">
                        <div className="glass-panel rounded-xl p-3 border border-white/[0.04]">
                          <p className="text-xs text-on-surface-variant uppercase tracking-wider">Used</p>
                          <p className="text-xl font-bold text-on-surface">{usage.total}</p>
                        </div>
                        <div className="glass-panel rounded-xl p-3 border border-white/[0.04]">
                          <p className="text-xs text-on-surface-variant uppercase tracking-wider">Limit</p>
                          <p className="text-xl font-bold text-on-surface">
                            {isUnlimited ? (
                              <span className="material-symbols-outlined text-2xl">all_inclusive</span>
                            ) : (
                              usage.limit
                            )}
                          </p>
                        </div>
                        <div className="glass-panel rounded-xl p-3 border border-white/[0.04]">
                          <p className="text-xs text-on-surface-variant uppercase tracking-wider">Remaining</p>
                          <p className="text-xl font-bold text-secondary">
                            {isUnlimited ? (
                              <span className="material-symbols-outlined text-2xl">all_inclusive</span>
                            ) : (
                              usage.remaining
                            )}
                          </p>
                        </div>
                      </div>
                      {Object.entries(usage.byTool).length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {Object.entries(usage.byTool).map(([tool, count]) => (
                            <div key={tool} className="glass-panel rounded-lg p-2 border border-white/[0.04]">
                              <p className="text-[10px] text-on-surface-variant uppercase">{tool}</p>
                              <p className="text-sm font-bold text-on-surface">{count}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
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
                    <PlanCard
                      key={plan.id}
                      plan={plan}
                      isCurrent={currentPlanId === plan.id}
                      onUpgrade={() => handleUpgrade(plan.id)}
                      index={index}
                    />
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Sidebar */}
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
                    <p className="font-semibold text-on-surface text-lg capitalize">{currentPlanId}</p>
                    <p className="text-sm text-on-surface-variant">
                      {plans.find((p) => p.id === currentPlanId)?.price} {plans.find((p) => p.id === currentPlanId)?.period}
                    </p>
                  </div>
                </div>

                {currentPlanId !== "free" && (
                  <button
                    onClick={handleManageSubscription}
                    className="w-full py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-semibold hover:bg-primary/20 transition-all mb-3"
                  >
                    Manage Subscription
                  </button>
                )}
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
                <PaymentHistory />
              </motion.div>
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
}
