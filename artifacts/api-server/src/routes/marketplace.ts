import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, standsTable, kidsTable, productsTable, ordersTable, activityTable, charitiesTable } from "@workspace/db";
import {
  GetFeaturedResponse,
  GetMarketplaceStatsResponse,
  GetRecentActivityResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function buildStandResponse(stand: typeof standsTable.$inferSelect) {
  const [kid] = await db.select().from(kidsTable).where(eq(kidsTable.id, stand.kidId));
  const [charity] = await db.select().from(charitiesTable).where(eq(charitiesTable.id, stand.charityId));
  const products = await db.select().from(productsTable).where(eq(productsTable.standId, stand.id));

  return {
    id: stand.id,
    kidId: stand.kidId,
    kidName: kid?.name ?? "Unknown",
    charityId: stand.charityId,
    charityName: charity?.name ?? "Unknown Charity",
    name: stand.name,
    description: stand.description,
    bannerUrl: stand.bannerUrl ?? null,
    logoUrl: stand.logoUrl ?? null,
    charityPercent: parseFloat(stand.charityPercent as string),
    productCount: products.length,
    totalSales: 0,
    createdAt: stand.createdAt,
  };
}

async function buildProductResponse(product: typeof productsTable.$inferSelect) {
  const [stand] = await db.select().from(standsTable).where(eq(standsTable.id, product.standId));
  const [kid] = stand ? await db.select().from(kidsTable).where(eq(kidsTable.id, stand.kidId)) : [null];

  return {
    id: product.id,
    standId: product.standId,
    standName: stand?.name ?? "Unknown Stand",
    kidName: kid?.name ?? "Unknown Kid",
    name: product.name,
    description: product.description,
    price: parseFloat(product.price as string),
    category: product.category,
    imageUrl: product.imageUrl ?? null,
    stock: product.stock,
    createdAt: product.createdAt,
  };
}

router.get("/marketplace/featured", async (_req, res): Promise<void> => {
  const stands = await db
    .select()
    .from(standsTable)
    .orderBy(desc(standsTable.createdAt))
    .limit(6);

  const products = await db
    .select()
    .from(productsTable)
    .where(sql`${productsTable.stock} > 0`)
    .orderBy(desc(productsTable.createdAt))
    .limit(8);

  const featuredStands = await Promise.all(stands.map(buildStandResponse));
  const featuredProducts = await Promise.all(products.map(buildProductResponse));

  res.json(GetFeaturedResponse.parse({ featuredStands, featuredProducts }));
});

router.get("/marketplace/stats", async (_req, res): Promise<void> => {
  const [standsCount] = await db.select({ count: sql<string>`count(*)` }).from(standsTable);
  const [productsCount] = await db.select({ count: sql<string>`count(*)` }).from(productsTable);
  const [ordersCount] = await db.select({ count: sql<string>`count(*)` }).from(ordersTable);

  const [charityRow] = await db
    .select({ total: sql<string>`coalesce(sum(charity_donation), 0)` })
    .from(ordersTable);

  const [kidEarningsRow] = await db
    .select({ total: sql<string>`coalesce(sum(total - charity_donation), 0)` })
    .from(ordersTable);

  const [activeKidsRow] = await db
    .select({ count: sql<string>`count(distinct kid_id)` })
    .from(standsTable);

  res.json(
    GetMarketplaceStatsResponse.parse({
      totalStands: parseInt(standsCount.count),
      totalProducts: parseInt(productsCount.count),
      totalOrders: parseInt(ordersCount.count),
      totalCharityDonated: parseFloat(charityRow.total ?? "0"),
      totalKidEarnings: parseFloat(kidEarningsRow.total ?? "0"),
      activeKids: parseInt(activeKidsRow.count),
    }),
  );
});

router.get("/marketplace/recent-activity", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(activityTable)
    .orderBy(desc(activityTable.createdAt))
    .limit(20);

  res.json(
    GetRecentActivityResponse.parse(
      rows.map(r => ({
        id: r.id,
        type: r.type as "sale" | "new_stand" | "new_product",
        message: r.message,
        kidName: r.kidName,
        standName: r.standName ?? null,
        amount: r.amount ? parseFloat(r.amount as string) : null,
        createdAt: r.createdAt,
      })),
    ),
  );
});

export default router;
