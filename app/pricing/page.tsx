"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Layout } from "../components/Layout";

interface PlanConfig {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: string;
  href: string;
  highlighted: boolean;
}

const defaultPlans: PlanConfig[] = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Perfect for trying out the tools",
    features: ["5 uses per day", "All tools included", "Basic support", "No credit card required"],
    cta: "Get Started",
    href: "/signup",
    highlighted: false,
  },
  {
    name: "Pro",
    price: "$9",
    period: "/month",
    description: "For power users who need more",
    features: ["50 uses per day", "All tools included", "Priority support", "Early access to new tools"],
    cta: "Upgrade to Pro",
    href: "/signup?plan=pro",
    highlighted: true,
  },
  {
    name: "Lifetime",
    price: "$49",
    period: "one-time",
    description: "Permanent unlimited access",
    features: ["Unlimited uses", "All tools included", "Priority support", "Lifetime updates"],
    cta: "Get Lifetime",
    href: "/signup?plan=lifetime",
    highlighted: false,
  },
];

export default function PricingPage() {
  const [plans, setPlans] = useState<PlanConfig[]>(defaultPlans);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.planPrices) {
          try {
            const prices = JSON.parse(data.planPrices);
            setPlans((prev) =>
              prev.map((p) => {
                if (p.name === "Pro" && prices.pro) {
                  return { ...p, price: `$${prices.pro}` };
                }
                if (p.name === "Lifetime" && prices.lifetime) {
                  return { ...p, price: `$${prices.lifetime}` };
                }
                return p;
              })
            );
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
  }, []);

  return (
    <Layout title="Pricing">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-4">
            Simple, Transparent Pricing
          </h1>
          <p className="text-on-surface-variant max-w-xl mx-auto">
            Start free, upgrade when you need more. No hidden fees.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`glass-panel rounded-2xl p-6 md:p-8 flex flex-col ${
                plan.highlighted ? "border-primary/30 shadow-[0_0_30px_rgba(208,188,255,0.1)]" : ""
              }`}
            >
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-on-surface mb-1">{plan.name}</h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-on-surface">{plan.price}</span>
                  <span className="text-sm text-on-surface-variant">{plan.period}</span>
                </div>
                <p className="text-sm text-on-surface-variant mt-2">{plan.description}</p>
              </div>

              <ul className="space-y-3 mb-8 flex-grow">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-primary text-[18px]">check</span>
                    {feature}
                  </li>
                ))}
              </ul>

              <a
                href={plan.href}
                className={`block text-center py-3 px-4 rounded-xl font-semibold transition-all ${
                  plan.highlighted
                    ? "bg-primary text-on-primary hover:shadow-[0_0_15px_rgba(208,188,255,0.4)]"
                    : "bg-primary/10 border border-primary/20 text-primary hover:bg-primary/20"
                }`}
              >
                {plan.cta}
              </a>
            </motion.div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
