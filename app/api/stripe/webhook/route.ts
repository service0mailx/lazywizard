import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";

const PLAN_LABELS: Record<string, { name: string; icon: string; color: string; perks: string[] }> = {
  pro: {
    name: "Pro",
    icon: "⚡",
    color: "#8b5cf6",
    perks: ["50 uses per day", "All tools included", "Priority support", "Early access to new tools"],
  },
  lifetime: {
    name: "Lifetime",
    icon: "♾️",
    color: "#10b981",
    perks: ["Unlimited uses forever", "All tools included", "Priority support", "Lifetime updates"],
  },
  free: {
    name: "Free",
    icon: "🎉",
    color: "#64748b",
    perks: ["5 uses per day", "All tools included", "Basic support"],
  },
};

function planUpgradeEmail(userName: string, plan: string, amount: number | null, currency: string) {
  const p = PLAN_LABELS[plan] ?? PLAN_LABELS.free;
  const amountStr = amount ? `$${amount.toFixed(2)} ${currency.toUpperCase()}` : null;
  const isDowngrade = plan === "free";

  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#0b0f19;font-family:sans-serif;">
  <div style="max-width:520px;margin:40px auto;padding:32px;background:#111827;border-radius:16px;border:1px solid rgba(255,255,255,0.08);">
    <div style="text-align:center;margin-bottom:28px;">
      <div style="display:inline-flex;width:52px;height:52px;background:linear-gradient(135deg,#8b5cf6,#2563eb);border-radius:14px;align-items:center;justify-content:center;font-size:26px;margin-bottom:12px;">⚡</div>
      <h1 style="color:#f1f5f9;margin:0 0 4px;font-size:22px;font-weight:700;">LazyWizard</h1>
    </div>

    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:24px;text-align:center;margin-bottom:24px;">
      <div style="font-size:36px;margin-bottom:8px;">${p.icon}</div>
      <h2 style="color:#f1f5f9;margin:0 0 4px;font-size:20px;font-weight:700;">
        ${isDowngrade ? "Plan Updated" : `Welcome to ${p.name}!`}
      </h2>
      <p style="color:#94a3b8;margin:0;font-size:14px;">
        Hi ${userName || "there"}, your plan has been ${isDowngrade ? "changed to Free" : `upgraded to <strong style="color:${p.color};">${p.name}</strong>`}.
      </p>
      ${amountStr && !isDowngrade ? `<p style="color:#64748b;font-size:12px;margin:8px 0 0;">Payment received: <strong style="color:#e2e8f0;">${amountStr}</strong></p>` : ""}
    </div>

    <div style="margin-bottom:24px;">
      <p style="color:#94a3b8;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:12px;">
        ${isDowngrade ? "Your current limits" : "What you now have access to"}
      </p>
      ${p.perks.map((perk) => `
      <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
        <span style="color:${p.color};font-size:16px;">✓</span>
        <span style="color:#cbd5e1;font-size:14px;">${perk}</span>
      </div>`).join("")}
    </div>

    <div style="text-align:center;margin-bottom:24px;">
      <a href="${process.env.NEXTAUTH_URL}/dashboard" style="display:inline-block;background:linear-gradient(135deg,#8b5cf6,#2563eb);color:#fff;padding:14px 36px;border-radius:12px;text-decoration:none;font-weight:700;font-size:15px;">
        ${isDowngrade ? "Go to Dashboard" : "Start Using Your Plan"}
      </a>
    </div>

    <p style="color:#475569;font-size:12px;text-align:center;margin:0;">
      Questions? Reply to this email or visit <a href="${process.env.NEXTAUTH_URL}/contact" style="color:#8b5cf6;">lazywizard.app/contact</a>
    </p>
  </div>
</body>
</html>`;
}

export async function POST(req: Request) {
  try {
    const payload = await req.text();
    const signature = req.headers.get("stripe-signature") || "";

    let event: Stripe.Event;
    try {
      event = getStripe().webhooks.constructEvent(payload, signature, webhookSecret);
    } catch (err) {
      console.error("Webhook signature verification failed:", err);
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      const plan = session.metadata?.plan;

      if (userId && plan) {
        const user = await prisma.user.update({ where: { id: userId }, data: { plan } });

        await prisma.stripeCustomer.updateMany({
          where: { userId },
          data: {
            subscriptionId: session.subscription
              ? typeof session.subscription === "string"
                ? session.subscription
                : session.subscription?.id
              : null,
            status: "active",
          },
        });

        const amount = session.amount_total ? session.amount_total / 100 : null;
        const currency = session.currency || "usd";

        if (amount) {
          await prisma.invoice.create({
            data: {
              userId,
              amount,
              currency,
              status: "paid",
              plan,
              stripeInvoiceId: session.invoice
                ? typeof session.invoice === "string"
                  ? session.invoice
                  : session.invoice?.id
                : null,
            },
          });
        }

        // Send plan upgrade email
        if (user.email) {
          try {
            await sendEmail({
              to: user.email,
              subject: `Your LazyWizard plan has been upgraded to ${PLAN_LABELS[plan]?.name ?? plan}`,
              html: planUpgradeEmail(user.name || "", plan, amount, currency),
            });
          } catch (emailErr) {
            console.error("Plan upgrade email failed:", emailErr);
          }
        }
      }
    }

    // Subscription cancelled — downgrade to free and notify
    if (
      event.type === "customer.subscription.deleted" ||
      event.type === "customer.subscription.updated"
    ) {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer?.id;

      if (customerId) {
        const stripeCustomer = await prisma.stripeCustomer.findUnique({ where: { customerId } });

        if (stripeCustomer) {
          const isCanceled =
            event.type === "customer.subscription.deleted" ||
            subscription.status === "canceled" ||
            (subscription.cancel_at_period_end === true &&
              event.type === "customer.subscription.updated");

          if (isCanceled) {
            const user = await prisma.user.update({
              where: { id: stripeCustomer.userId },
              data: { plan: "free" },
            });
            await prisma.stripeCustomer.update({
              where: { customerId },
              data: { status: "canceled", subscriptionId: null },
            });

            // Send downgrade notification
            if (user.email) {
              try {
                await sendEmail({
                  to: user.email,
                  subject: "Your LazyWizard subscription has been cancelled",
                  html: planUpgradeEmail(user.name || "", "free", null, "usd"),
                });
              } catch (emailErr) {
                console.error("Downgrade email failed:", emailErr);
              }
            }
          }
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}
