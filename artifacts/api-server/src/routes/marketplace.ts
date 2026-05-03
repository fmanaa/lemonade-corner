import { Router, type IRouter } from "express";
import { desc, sql, inArray } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { db, standsTable, kidsTable, productsTable, ordersTable, orderItemsTable, activityTable, charitiesTable } from "@workspace/db";
import {
  GetFeaturedResponse,
  GetMarketplaceStatsResponse,
  GetRecentActivityResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/marketplace/featured", async (_req, res): Promise<void> => {
  // Fetch stands and products with JOINs — no per-item round-trips
  const [standRows, productRows] = await Promise.all([
    db
      .select({
        stand: standsTable,
        kidName: kidsTable.name,
        charityName: charitiesTable.name,
      })
      .from(standsTable)
      .innerJoin(kidsTable, eq(standsTable.kidId, kidsTable.id))
      .innerJoin(charitiesTable, eq(standsTable.charityId, charitiesTable.id))
      .orderBy(desc(standsTable.createdAt))
      .limit(6),
    db
      .select({
        product: productsTable,
        standName: standsTable.name,
        kidName: kidsTable.name,
      })
      .from(productsTable)
      .innerJoin(standsTable, eq(productsTable.standId, standsTable.id))
      .innerJoin(kidsTable, eq(standsTable.kidId, kidsTable.id))
      .where(sql`${productsTable.stock} > 0`)
      .orderBy(desc(productsTable.createdAt))
      .limit(8),
  ]);

  // Batch product counts for the featured stands
  const standIds = standRows.map(r => r.stand.id);
  const productCounts = standIds.length > 0
    ? await db
        .select({ standId: productsTable.standId, count: sql<string>`count(*)` })
        .from(productsTable)
        .where(inArray(productsTable.standId, standIds))
        .groupBy(productsTable.standId)
    : [];
  const productCountMap = new Map(productCounts.map(r => [r.standId, parseInt(r.count)]));

  const featuredStands = standRows.map(r => ({
    id: r.stand.id,
    kidId: r.stand.kidId,
    kidName: r.kidName,
    charityId: r.stand.charityId,
    charityName: r.charityName,
    name: r.stand.name,
    description: r.stand.description,
    bannerUrl: r.stand.bannerUrl ?? null,
    logoUrl: r.stand.logoUrl ?? null,
    charityPercent: parseFloat(r.stand.charityPercent as string),
    pickupEnabled: (r.stand as any).pickupEnabled ?? false,
    pickupCountry: (r.stand as any).pickupCountry ?? null,
    pickupRegion: (r.stand as any).pickupRegion ?? null,
    pickupCity: (r.stand as any).pickupCity ?? null,
    pickupStreet: (r.stand as any).pickupStreet ?? null,
    pickupPostalCode: (r.stand as any).pickupPostalCode ?? null,
    pickupNotes: (r.stand as any).pickupNotes ?? null,
    productCount: productCountMap.get(r.stand.id) ?? 0,
    totalSales: 0,
    createdAt: r.stand.createdAt,
  }));

  const featuredProducts = productRows.map(r => ({
    id: r.product.id,
    standId: r.product.standId,
    standName: r.standName,
    kidName: r.kidName,
    name: r.product.name,
    description: r.product.description,
    price: parseFloat(r.product.price as string),
    category: r.product.category,
    imageUrl: r.product.imageUrl ?? null,
    stock: r.product.stock,
    personalizationEnabled: (r.product as any).personalizationEnabled ?? false,
    personalizationPrompt: (r.product as any).personalizationPrompt ?? null,
    createdAt: r.product.createdAt,
  }));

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
