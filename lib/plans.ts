import { ROUTES } from "./routes";

export const PLAN_LIMITS = {
  guest: 3,
  free: 5,
  pro: 50,
  lifetime: Infinity,
  admin: Infinity,
} as const;

export type PlanId = keyof typeof PLAN_LIMITS;

export interface PlanDisplay {
  id: PlanId;
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  highlighted?: boolean;
  cta?: string;
  href?: string;
}

export const BILLING_PLANS: PlanDisplay[] = [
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
    highlighted: true,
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

export const PRICING_PLANS: PlanDisplay[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Perfect for trying out the tools",
    features: ["5 uses per day", "All tools included", "Basic support", "No credit card required"],
    cta: "Get Started",
    href: ROUTES.signup,
  },
  {
    id: "pro",
    name: "Pro",
    price: "$9",
    period: "/month",
    description: "For power users who need more",
    features: ["50 uses per day", "All tools included", "Priority support", "Early access to new tools"],
    cta: "Upgrade to Pro",
    href: `${ROUTES.signup}?plan=pro`,
    highlighted: true,
  },
  {
    id: "lifetime",
    name: "Lifetime",
    price: "$49",
    period: "one-time",
    description: "Permanent unlimited access",
    features: ["Unlimited uses", "All tools included", "Priority support", "Lifetime updates"],
    cta: "Get Lifetime",
    href: `${ROUTES.signup}?plan=lifetime`,
  },
];

export function getPlanLimit(planId: string): number {
  return PLAN_LIMITS[planId as PlanId] ?? PLAN_LIMITS.guest;
}

export function isUnlimited(planId: string): boolean {
  return planId === "lifetime" || planId === "admin";
}
