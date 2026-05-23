"use client";

import { motion } from "framer-motion";

interface Plan {
  id: string;
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  highlight?: boolean;
}

const PLAN_RANK: Record<string, number> = { free: 0, pro: 1, lifetime: 2 };

interface PlanCardProps {
  plan: Plan;
  isCurrent: boolean;
  currentPlanId: string;
  onSelect: () => void;
  index: number;
}

export function PlanCard({ plan, isCurrent, currentPlanId, onSelect, index }: PlanCardProps) {
  const isDowngrade = PLAN_RANK[plan.id] < PLAN_RANK[currentPlanId];
  const isLifetimeCurrent = currentPlanId === "lifetime";
  // Can't upgrade from lifetime, can't select free directly (use Stripe portal to cancel)
  const isDisabled = isCurrent || isLifetimeCurrent || (isDowngrade && plan.id === "free");

  const ctaLabel = isCurrent
    ? "Current Plan"
    : isDowngrade
      ? `Downgrade to ${plan.name}`
      : `Upgrade to ${plan.name}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 + index * 0.08 }}
      className={`relative rounded-2xl p-5 border transition-all ${
        plan.highlight
          ? "border-primary/30 bg-primary/[0.03]"
          : "border-white/[0.06] bg-surface-container/40"
      } ${isCurrent ? "ring-1 ring-primary/40" : ""}`}
    >
      {plan.highlight && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-primary text-on-primary text-[10px] font-bold uppercase tracking-wider">
          Most Popular
        </div>
      )}
      {isCurrent && (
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

      {isDowngrade && plan.id === "free" && !isCurrent ? (
        <p className="text-xs text-center text-on-surface-variant/60 py-2">
          Cancel via &ldquo;Manage Subscription&rdquo; to downgrade to Free
        </p>
      ) : (
        <button
          disabled={isDisabled}
          onClick={onSelect}
          className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all ${
            isDisabled
              ? "bg-surface-container-high text-on-surface-variant cursor-not-allowed"
              : plan.highlight
                ? "bg-primary text-on-primary hover:shadow-[0_0_20px_rgba(208,188,255,0.4)]"
                : "bg-surface-container-high text-on-surface hover:bg-surface-container-highest border border-white/[0.06]"
          }`}
        >
          {ctaLabel}
        </button>
      )}
    </motion.div>
  );
}
