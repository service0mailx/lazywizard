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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mb-20">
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
        {/* Comparison Table */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="max-w-5xl mx-auto"
        >
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-on-surface text-center mb-8">
            Full Feature Comparison
          </h2>

          <div className="glass-panel rounded-2xl overflow-hidden">
            {/* Table header */}
            <div className="grid grid-cols-4 border-b border-white/[0.07]">
              <div className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest" />
              {plans.map((plan) => (
                <div key={plan.name} className={`px-4 py-4 text-center ${plan.highlighted ? "bg-primary/5" : ""}`}>
                  <p className={`text-sm font-bold ${plan.highlighted ? "text-primary" : "text-on-surface"}`}>{plan.name}</p>
                  <p className="text-xs text-on-surface-variant mt-0.5">{plan.price}<span className="text-[10px]">/{plan.period.replace("/", "")}</span></p>
                </div>
              ))}
            </div>

            {/* Rows */}
            {[
              {
                category: "Usage",
                rows: [
                  { label: "Daily requests", values: ["5 / day", "50 / day", "Unlimited"] },
                  { label: "Usage resets", values: ["Daily", "Daily", "Never"] },
                ],
              },
              {
                category: "Tools",
                rows: [
                  { label: "AI Chat", values: [true, true, true] },
                  { label: "Image Generator", values: [true, true, true] },
                  { label: "Media Transcript", values: [true, true, true] },
                  { label: "Social Downloader", values: [true, true, true] },
                  { label: "Spotify Downloader", values: [true, true, true] },
                  { label: "Prompt Builder", values: [true, true, true] },
                ],
              },
              {
                category: "Support & Access",
                rows: [
                  { label: "Basic support", values: [true, true, true] },
                  { label: "Priority support", values: [false, true, true] },
                  { label: "Early access to new tools", values: [false, true, true] },
                  { label: "Lifetime updates", values: [false, false, true] },
                ],
              },
            ].map((section) => (
              <div key={section.category}>
                <div className="px-6 py-2.5 bg-surface-container-low/40 border-b border-white/[0.05]">
                  <span className="text-[10px] font-bold text-on-surface-variant/50 uppercase tracking-widest">{section.category}</span>
                </div>
                {section.rows.map((row, ri) => (
                  <div
                    key={row.label}
                    className={`grid grid-cols-4 border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors ${ri === section.rows.length - 1 ? "border-white/[0.07]" : ""}`}
                  >
                    <div className="px-6 py-3.5 text-sm text-on-surface-variant flex items-center gap-2">
                      {row.label}
                    </div>
                    {row.values.map((val, i) => (
                      <div key={i} className={`px-4 py-3.5 flex items-center justify-center ${plans[i]?.highlighted ? "bg-primary/[0.03]" : ""}`}>
                        {typeof val === "boolean" ? (
                          val ? (
                            <span className="material-symbols-outlined text-[18px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                          ) : (
                            <span className="material-symbols-outlined text-[18px] text-on-surface-variant/25">remove</span>
                          )
                        ) : (
                          <span className={`text-xs font-semibold ${i === 2 ? "text-primary" : i === 1 ? "text-secondary" : "text-on-surface-variant"}`}>{val}</span>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}

            {/* CTA row */}
            <div className="grid grid-cols-4 border-t border-white/[0.07] bg-surface-container-low/20">
              <div className="px-6 py-5" />
              {plans.map((plan) => (
                <div key={plan.name} className={`px-4 py-5 flex items-center justify-center ${plan.highlighted ? "bg-primary/5" : ""}`}>
                  <a
                    href={plan.href}
                    className={`text-xs font-bold px-4 py-2 rounded-lg transition-all ${
                      plan.highlighted
                        ? "bg-primary text-on-primary hover:shadow-[0_0_12px_rgba(208,188,255,0.4)]"
                        : "bg-primary/10 border border-primary/20 text-primary hover:bg-primary/20"
                    }`}
                  >
                    {plan.cta}
                  </a>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

      </div>
    </Layout>
  );
}
