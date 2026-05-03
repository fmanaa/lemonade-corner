import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, ordersTable, orderItemsTable, cartItemsTable, productsTable, standsTable, kidsTable } from "@workspace/db";
import {
  CreateOrderBody,
  UpdateOrderStatusBody,
  GetOrderParams,
  UpdateOrderStatusParams,
  GetOrderResponse,
  UpdateOrderStatusResponse,
  ListOrdersResponse,
} from "@workspace/api-zod";
import { getUncachableStripeClient } from "../stripeClient";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

const router: IRouter = Router();

async function buildOrderResponse(order: typeof ordersTable.$inferSelect) {
  const items = await db
    .select()
    .from(orderItemsTable)
    .where(eq(orderItemsTable.orderId, order.id));

  return {
    id: order.id,
    buyerId: order.buyerId,
    status: order.status as "pending" | "confirmed" | "shipped" | "delivered" | "cancelled",
    items: items.map(item => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      standName: item.standName,
      kidName: item.kidName,
      price: parseFloat(item.price as string),
      quantity: item.quantity,
    })),
    total: parseFloat(order.total as string),
    charityDonation: parseFloat(order.charityDonation as string),
    createdAt: order.createdAt,
  };
}

router.get("/orders", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const orders = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.buyerId, userId))
    .orderBy(ordersTable.createdAt);

  const enriched = await Promise.all(orders.map(buildOrderResponse));
  res.json(ListOrdersResponse.parse(enriched));
});

router.post("/orders", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const cartItems = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.userId, userId));

  if (cartItems.length === 0) {
    res.status(400).json({ error: "Cart is empty" });
    return;
  }

  if (parsed.data.shippingMethod === "pickup") {
    const standIds = new Set<number>();
    for (const item of cartItems) {
      const [product] = await db
        .select()
        .from(productsTable)
        .where(eq(productsTable.id, item.productId));
      if (product) standIds.add(product.standId);
    }
    for (const standId of standIds) {
      const [stand] = await db.select().from(standsTable).where(eq(standsTable.id, standId));
      if (!stand?.pickupEnabled) {
        res.status(400).json({
          error: "Local pickup is not available for one or more stands in your cart.",
        });
        return;
      }
    }
  }

  let total = 0;
  let charityDonation = 0;

  const enrichedItems = await Promise.all(
    cartItems.map(async item => {
      const [product] = await db
        .select()
        .from(productsTable)
        .where(eq(productsTable.id, item.productId));
      const [stand] = product
        ? await db.select().from(standsTable).where(eq(standsTable.id, product.standId))
        : [null];
      const [kid] = stand
        ? await db.select().from(kidsTable).where(eq(kidsTable.id, stand.kidId))
        : [null];

      const price = parseFloat((product?.price as string) ?? "0");
      const subtotal = price * item.quantity;
      total += subtotal;
      if (stand) {
        charityDonation += subtotal * (parseFloat(stand.charityPercent as string) / 100);
      }

      return {
        productId: item.productId,
        productName: product?.name ?? "Unknown",
        standName: stand?.name ?? "Unknown",
        kidName: kid?.name ?? "Unknown",
        price: String(price),
        quantity: item.quantity,
        personalizationRequest: item.personalizationRequest ?? null,
        kidRef: kid,
        standRef: stand,
      };
    }),
  );

  const [order] = await db
    .insert(ordersTable)
    .values({
      buyerId: userId,
      status: "pending",
      paymentStatus: "unpaid",
      total: String(total),
      charityDonation: String(charityDonation),
      shippingMethod: parsed.data.shippingMethod,
      contactEmail: parsed.data.contactEmail ?? null,
      shippingName: parsed.data.shippingName ?? null,
      shippingAddress: parsed.data.shippingAddress ?? null,
    })
    .returning();

  await Promise.all(
    enrichedItems.map(item =>
      db.insert(orderItemsTable).values({
        orderId: order.id,
        productId: item.productId,
        productName: item.productName,
        standName: item.standName,
        kidName: item.kidName,
        price: item.price,
        quantity: item.quantity,
        personalizationRequest: item.personalizationRequest ?? null,
      }),
    ),
  );

  // Create Stripe Checkout Session
  let checkoutUrl: string;
  try {
    const stripe = await getUncachableStripeClient();
    const origin =
      (process.env.REPLIT_DOMAINS ? `https://${process.env.REPLIT_DOMAINS.split(",")[0]}` : null) ??
      `${req.protocol}://${req.get("host")}`;

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: parsed.data.contactEmail,
      line_items: enrichedItems.map(item => ({
        price_data: {
          currency: "cad",
          product_data: {
            name: `${item.productName} — ${item.standName}`,
            description: item.personalizationRequest
              ? `Personalization: ${item.personalizationRequest}`
              : `Handmade by ${item.kidName}`,
          },
          unit_amount: Math.round(parseFloat(item.price) * 100),
        },
        quantity: item.quantity,
      })),
      metadata: {
        orderId: String(order.id),
        userId: String(userId),
      },
      success_url: `${origin}/orders?paid=${order.id}`,
      cancel_url: `${origin}/cart?cancelled=${order.id}`,
    });

    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    checkoutUrl = session.url;

    await db
      .update(ordersTable)
      .set({ stripeSessionId: session.id })
      .where(eq(ordersTable.id, order.id));
  } catch (err: any) {
    req.log.error({ err: err?.message }, "Failed to create Stripe checkout session");
    // Clean up: remove the unpaid order so user isn't left with phantom pending orders
    await db.delete(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
    await db.delete(ordersTable).where(eq(ordersTable.id, order.id));
    res.status(500).json({ error: "Could not start payment. Please try again." });
    return;
  }

  res.status(201).json({ orderId: order.id, checkoutUrl });
});

router.get("/orders/:orderId", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, params.data.orderId));

  if (!order || order.buyerId !== userId) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(GetOrderResponse.parse(await buildOrderResponse(order)));
});

router.patch("/orders/:orderId/status", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const params = UpdateOrderStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, params.data.orderId));

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const [updated] = await db
    .update(ordersTable)
    .set({ status: parsed.data.status })
    .where(eq(ordersTable.id, params.data.orderId))
    .returning();

  res.json(UpdateOrderStatusResponse.parse(await buildOrderResponse(updated)));
});

export default router;
