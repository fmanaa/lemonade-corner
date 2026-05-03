import { and, eq, ne } from "drizzle-orm";
import { db, ordersTable, orderItemsTable, cartItemsTable, activityTable } from "@workspace/db";
import { getStripeSync, getUncachableStripeClient } from "./stripeClient";
import { logger } from "./lib/logger";

export class WebhookHandlers {
  static async processWebhook(payload: Buffer, signature: string): Promise<void> {
    if (!Buffer.isBuffer(payload)) {
      throw new Error(
        "STRIPE WEBHOOK ERROR: Payload must be a Buffer. Received type: " + typeof payload,
      );
    }

    const sync = await getStripeSync();
    await sync.processWebhook(payload, signature);

    // App-level handling: verify the signature ourselves and then act on
    // checkout.session.completed events. We bind the payment to a specific
    // order by `stripe_session_id` (NOT by trusting metadata) and use an
    // atomic conditional update for idempotency. Errors on actionable events
    // are re-thrown so Stripe retries (fail-closed).
    const stripe = await getUncachableStripeClient();
    const webhookSecret =
      sync.stripeWebhookSecret ?? process.env.STRIPE_WEBHOOK_SECRET ?? "";
    if (!webhookSecret) {
      throw new Error("STRIPE WEBHOOK ERROR: missing webhook secret for app-level verification");
    }

    const event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);

    if (event.type !== "checkout.session.completed") {
      return;
    }

    const session = event.data.object as any;
    const sessionId: string | undefined = session?.id;
    if (!sessionId) {
      logger.warn({ eventId: event.id }, "checkout.session.completed missing session id");
      return;
    }

    // Look up the order by stripe_session_id — this is the trustworthy binding.
    const [order] = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.stripeSessionId, sessionId));

    if (!order) {
      logger.warn(
        { sessionId, eventId: event.id },
        "No matching order found for Stripe session — ignoring event",
      );
      return;
    }

    // Validate amount + currency match what we recorded.
    const expectedCents = Math.round(parseFloat(order.total as string) * 100);
    const paidCents = (session.amount_total as number | null) ?? 0;
    const currency = (session.currency as string | null)?.toLowerCase() ?? "";
    if (currency !== "cad" || paidCents !== expectedCents) {
      logger.error(
        { sessionId, expectedCents, paidCents, currency, orderId: order.id },
        "Stripe session amount/currency mismatch — refusing to mark paid",
      );
      return;
    }

    // Atomic conditional update — only one webhook delivery wins.
    const updated = await db
      .update(ordersTable)
      .set({ paymentStatus: "paid", status: "confirmed" })
      .where(
        and(eq(ordersTable.id, order.id), ne(ordersTable.paymentStatus, "paid")),
      )
      .returning({ id: ordersTable.id });

    if (updated.length === 0) {
      logger.info({ orderId: order.id, sessionId }, "Order already marked paid — skipping");
      return;
    }

    await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, order.buyerId));

    const items = await db
      .select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.orderId, order.id));
    for (const item of items) {
      await db.insert(activityTable).values({
        type: "sale",
        message: `${item.kidName} sold ${item.productName} from ${item.standName}`,
        kidName: item.kidName,
        standName: item.standName,
        amount: String(parseFloat(item.price as string) * item.quantity),
      });
    }
    logger.info({ orderId: order.id, sessionId }, "Order marked paid via Stripe webhook");
  }
}
