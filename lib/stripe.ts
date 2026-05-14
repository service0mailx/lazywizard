import Stripe from "stripe";

function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  return new Stripe(key, {
    apiVersion: "2026-04-22.dahlia",
  });
}

export { getStripe };

export const STRIPE_PRICE_PRO = process.env.STRIPE_PRICE_PRO || "";
export const STRIPE_PRICE_LIFETIME = process.env.STRIPE_PRICE_LIFETIME || "";
