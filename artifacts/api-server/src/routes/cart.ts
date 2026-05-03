import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, cartItemsTable, productsTable, standsTable, kidsTable } from "@workspace/db";
import {
  AddToCartBody,
  RemoveFromCartParams,
  GetCartResponse,
  RemoveFromCartResponse,
} from "@workspace/api-zod";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

const router: IRouter = Router();

async function buildCart(userId: number) {
  const items = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.userId, userId))
    .orderBy(cartItemsTable.createdAt);

  const enrichedItems = await Promise.all(
    items.map(async item => {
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

      return {
        id: item.id,
        productId: item.productId,
        productName: product?.name ?? "Unknown Product",
        productImageUrl: product?.imageUrl ?? null,
        standId: stand?.id ?? 0,
        standName: stand?.name ?? "Unknown Stand",
        kidName: kid?.name ?? "Unknown Kid",
        price: parseFloat((product?.price as string) ?? "0"),
        quantity: item.quantity,
        personalizationRequest: item.personalizationRequest ?? null,
        pickupEnabled: stand?.pickupEnabled ?? false,
        pickupStreet: stand?.pickupStreet ?? null,
        pickupCity: stand?.pickupCity ?? null,
        pickupRegion: stand?.pickupRegion ?? null,
        pickupCountry: (stand?.pickupCountry as "CA" | "US" | null) ?? null,
        pickupPostalCode: stand?.pickupPostalCode ?? null,
        pickupNotes: stand?.pickupNotes ?? null,
      };
    }),
  );

  const total = enrichedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const charityTotal = await (async () => {
    let charity = 0;
    for (const item of enrichedItems) {
      const [product] = await db
        .select()
        .from(productsTable)
        .where(eq(productsTable.id, item.productId));
      const [stand] = product
        ? await db.select().from(standsTable).where(eq(standsTable.id, product.standId))
        : [null];
      if (stand) {
        const percent = parseFloat(stand.charityPercent as string) / 100;
        charity += item.price * item.quantity * percent;
      }
    }
    return charity;
  })();

  return {
    items: enrichedItems,
    total,
    charityTotal,
    itemCount: enrichedItems.reduce((sum, i) => sum + i.quantity, 0),
  };
}

router.get("/cart", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const cart = await buildCart(userId);
  res.json(GetCartResponse.parse(cart));
});

router.post("/cart/items", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = AddToCartBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, parsed.data.productId));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  if (product.stock < parsed.data.quantity) {
    res.status(400).json({ error: "Not enough stock" });
    return;
  }

  const [existing] = await db
    .select()
    .from(cartItemsTable)
    .where(
      and(
        eq(cartItemsTable.userId, userId),
        eq(cartItemsTable.productId, parsed.data.productId),
      ),
    );

  if (existing) {
    await db
      .update(cartItemsTable)
      .set({
        quantity: existing.quantity + parsed.data.quantity,
        personalizationRequest: parsed.data.personalizationRequest ?? existing.personalizationRequest,
      })
      .where(eq(cartItemsTable.id, existing.id));
  } else {
    await db.insert(cartItemsTable).values({
      userId,
      productId: parsed.data.productId,
      quantity: parsed.data.quantity,
      personalizationRequest: parsed.data.personalizationRequest ?? null,
    });
  }

  const cart = await buildCart(userId);
  res.status(201).json(GetCartResponse.parse(cart));
});

router.delete("/cart/items/:cartItemId", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const params = RemoveFromCartParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [item] = await db
    .delete(cartItemsTable)
    .where(
      and(
        eq(cartItemsTable.id, params.data.cartItemId),
        eq(cartItemsTable.userId, userId),
      ),
    )
    .returning();

  if (!item) {
    res.status(404).json({ error: "Cart item not found" });
    return;
  }

  const cart = await buildCart(userId);
  res.json(RemoveFromCartResponse.parse(cart));
});

export default router;
