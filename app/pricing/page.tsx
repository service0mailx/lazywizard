"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Layout } from "../components/Layout";
import { Logo } from "../components/Logo";

interface PlanConfig {
  name: string;
  price: number;
  originalPrice: number | null;
  period: string;
  description: string;
  features: string[];
  cta: string;
  href: string;
  highlighted: boolean;
}

const BASE_PLANS: Omit<PlanConfig, "price" | "originalPrice">[] = [
  {
    name: "Free",
    period: "forever",
    description: "Perfect for trying out the tools",
    features: ["5 uses per day", "All tools included", "Basic support", "No credit card required"],
    cta: "Get Started",
    href: "/signup",
    highlighted: false,
  },
  {
    name: "Pro",
    period: "/month",
    description: "For power users who need more",
    features: ["50 uses per day", "All tools included", "Priority support", "Early access to new tools"],
    cta: "Upgrade to Pro",
    href: "/signup?plan=pro",
    highlighted: true,
  },
  {
    name: "Lifetime",
    period: "one-time",
    description: "Permanent unlimited access",
    features: ["Unlimited uses", "All tools included", "Priority support", "Lifetime updates"],
    cta: "Get Lifetime",
    href: "/signup?plan=lifetime",
    highlighted: false,
  },
];

const DEFAULT_PRICES = { free: 0, pro: 9, lifetime: 49, proOriginal: null as number | null, lifetimeOriginal: null as number | null };

function AnimatedPrice({ target, original, currency = "$" }: { target: number; original: number | null; currency?: string }) {
  const [display, setDisplay] = useState<number>(original != null && original > target ? original : target);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (original == null || original <= target || hasAnimated.current) return;
    hasAnimated.current = true;
    let cur = original;
    const step = Math.max(1, Math.floor((original - target) / 12));
    const iv = setInterval(() => {
      cur -= step;
      if (cur <= target) {
        setDisplay(target);
        clearInterval(iv);
      } else {
        setDisplay(cur);
      }
    }, 90);
    return () => clearInterval(iv);
  }, [target, original]);

  const isAnimating = display > target;
  const hasDiscount = original != null && original > target;

  return (
    <div className="flex flex-col items-start gap-0.5">
      {hasDiscount && (
        <span className="text-xs text-on-surface-variant/50 line-through">
          {currency}{original}
        </span>
      )}
      <div className="flex items-baseline gap-1">
        <span className={`text-3xl font-bold transition-colors duration-150 ${isAnimating ? "text-amber-400" : "text-on-surface"}`}>
          {currency}{display}
        </span>
        {hasDiscount && !isAnimating && (
          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-1.5 py-0.5 rounded-full">
            SALE
          </span>
        )}
      </div>
    </div>
  );
}

export default function PricingPage() {
  const [prices, setPrices] = useState(DEFAULT_PRICES);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.planPrices) {
          try {
            const p = JSON.parse(data.planPrices);
            setPrices({
              free: 0,
              pro: typeof p.pro === "number" ? p.pro : 9,
              lifetime: typeof p.lifetime === "number" ? p.lifetime : 49,
              proOriginal: typeof p.proOriginal === "number" ? p.proOriginal : null,
              lifetimeOriginal: typeof p.lifetimeOriginal === "number" ? p.lifetimeOriginal : null,
            });
          } catch { /* ignore */ }
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  const plans: PlanConfig[] = BASE_PLANS.map((p) => {
    if (p.name === "Pro") return { ...p, price: prices.pro, originalPrice: prices.proOriginal };
    if (p.name === "Lifetime") return { ...p, price: prices.lifetime, originalPrice: prices.lifetimeOriginal };
    return { ...p, price: 0, originalPrice: null };
  });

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
                <div className="flex items-baseline gap-2 min-h-[56px]">
                  {!loaded ? (
                    <div className="h-9 w-20 rounded-lg bg-white/[0.06] animate-pulse" />
                  ) : plan.name === "Free" ? (
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold text-on-surface">$0</span>
                      <span className="text-sm text-on-surface-variant">{plan.period}</span>
                    </div>
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <AnimatedPrice target={plan.price} original={plan.originalPrice} />
                      <span className="text-sm text-on-surface-variant">{plan.period}</span>
                    </div>
                  )}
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
                  {!loaded ? (
                    <div className="h-3 w-10 mx-auto mt-1 rounded bg-white/[0.06] animate-pulse" />
                  ) : (
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      ${plan.price}<span className="text-[10px]">/{plan.period.replace("/", "")}</span>
                    </p>
                  )}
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

      <footer className="w-full py-6 md:py-8 border-t border-white/[0.05] mt-auto">
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center">
              <Logo className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold text-white">LazyWizard</span>
            <span className="text-xs text-on-surface-variant/40 ml-1">© {new Date().getFullYear()}</span>
          </div>
          <nav className="flex items-center gap-5 text-xs text-on-surface-variant/50">
            <Link href="/pricing" className="hover:text-on-surface transition-colors">Pricing</Link>
            <div className="w-px h-3 bg-white/10" />
            <Link href="/privacy" className="hover:text-on-surface transition-colors">Privacy</Link>
            <div className="w-px h-3 bg-white/10" />
            <Link href="/terms" className="hover:text-on-surface transition-colors">Terms</Link>
            <div className="w-px h-3 bg-white/10" />
            <Link href="/contact" className="hover:text-on-surface transition-colors">Contact</Link>
          </nav>
        </div>
      </footer>
    </Layout>
  );
}
