import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";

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
        // Update user plan
        await prisma.user.update({
          where: { id: userId },
          data: { plan },
        });

        // Update Stripe customer record
        if (session.customer) {
          const customerId =
            typeof session.customer === "string"
              ? session.customer
              : session.customer.id;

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
        }

        // Create invoice record
        if (session.amount_total) {
          await prisma.invoice.create({
            data: {
              userId,
              amount: session.amount_total / 100,
              currency: session.currency || "usd",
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
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}
