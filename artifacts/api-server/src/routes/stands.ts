import { Router, type IRouter } from "express";
import { eq, and, sql, ilike, inArray } from "drizzle-orm";
import { db, standsTable, kidsTable, productsTable, ordersTable, orderItemsTable, activityTable, charitiesTable } from "@workspace/db";
import {
  CreateStandBody,
  UpdateStandBody,
  GetStandParams,
  UpdateStandParams,
  DeleteStandParams,
  GetStandStatsParams,
  ListStandsQueryParams,
  GetStandResponse,
  UpdateStandResponse,
  DeleteStandResponse,
  ListStandsResponse,
  GetStandStatsResponse,
} from "@workspace/api-zod";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

const router: IRouter = Router();

async function buildStandResponse(stand: typeof standsTable.$inferSelect) {
  const kid = await db.select().from(kidsTable).where(eq(kidsTable.id, stand.kidId)).then(r => r[0]);
  const charity = await db.select().from(charitiesTable).where(eq(charitiesTable.id, stand.charityId)).then(r => r[0]);
  const products = await db.select().from(productsTable).where(eq(productsTable.standId, stand.id));

  const orderItemRows = await db
    .select({ total: sql<string>`sum(${orderItemsTable.price} * ${orderItemsTable.quantity})` })
    .from(orderItemsTable)
    .innerJoin(productsTable, eq(orderItemsTable.productId, productsTable.id))
    .where(eq(productsTable.standId, stand.id));

  const totalSales = parseFloat(orderItemRows[0]?.total ?? "0") || 0;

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
    totalSales,
    pickupEnabled: stand.pickupEnabled,
    pickupStreet: stand.pickupStreet ?? null,
    pickupCity: stand.pickupCity ?? null,
    pickupRegion: stand.pickupRegion ?? null,
    pickupCountry: stand.pickupCountry ?? null,
    pickupPostalCode: stand.pickupPostalCode ?? null,
    pickupNotes: stand.pickupNotes ?? null,
    createdAt: stand.createdAt,
  };
}

function validatePickupFields(body: { pickupEnabled?: boolean; pickupStreet?: string | null; pickupCity?: string | null; pickupRegion?: string | null; pickupCountry?: string | null }): string | null {
  if (!body.pickupEnabled) return null;
  if (!body.pickupStreet?.trim()) return "Pickup street address is required when local pickup is enabled";
  if (!body.pickupCity?.trim()) return "Pickup city is required when local pickup is enabled";
  if (!body.pickupRegion?.trim()) return "Pickup state/province is required when local pickup is enabled";
  if (body.pickupCountry !== "CA" && body.pickupCountry !== "US") return "Pickup country must be Canada or United States";
  return null;
}

router.get("/stands", async (req, res): Promise<void> => {
  const queryParams = ListStandsQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const { search, kidId, mine } = queryParams.data;
  const userId = req.session?.userId;

  // Single query joining stands → kids → charities (no N+1)
  let query = db
    .select({
      stand: standsTable,
      kidName: kidsTable.name,
      charityName: charitiesTable.name,
    })
    .from(standsTable)
    .innerJoin(kidsTable, eq(standsTable.kidId, kidsTable.id))
    .innerJoin(charitiesTable, eq(standsTable.charityId, charitiesTable.id))
    .$dynamic();

  const conditions = [];
  if (mine && userId) {
    conditions.push(eq(kidsTable.parentId, userId));
  }
  if (search) {
    conditions.push(ilike(standsTable.name, `%${search}%`));
  }
  if (kidId) {
    conditions.push(eq(standsTable.kidId, kidId));
  }
  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const rows = await query.orderBy(standsTable.createdAt);

  if (rows.length === 0) {
    res.json(ListStandsResponse.parse([]));
    return;
  }

  const standIds = rows.map(r => r.stand.id);

  // Two batch queries instead of N×2 individual queries
  const [productCounts, salesTotals] = await Promise.all([
    db
      .select({
        standId: productsTable.standId,
        count: sql<string>`count(*)`,
      })
      .from(productsTable)
      .where(inArray(productsTable.standId, standIds))
      .groupBy(productsTable.standId),
    db
      .select({
        standId: productsTable.standId,
        total: sql<string>`coalesce(sum(${orderItemsTable.price} * ${orderItemsTable.quantity}), 0)`,
      })
      .from(orderItemsTable)
      .innerJoin(productsTable, eq(orderItemsTable.productId, productsTable.id))
      .where(inArray(productsTable.standId, standIds))
      .groupBy(productsTable.standId),
  ]);

  const productCountMap = new Map(productCounts.map(r => [r.standId, parseInt(r.count)]));
  const salesMap = new Map(salesTotals.map(r => [r.standId, parseFloat(r.total)]));

  const stands = rows.map(r => ({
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
    productCount: productCountMap.get(r.stand.id) ?? 0,
    totalSales: salesMap.get(r.stand.id) ?? 0,
    pickupEnabled: r.stand.pickupEnabled,
    pickupStreet: r.stand.pickupStreet ?? null,
    pickupCity: r.stand.pickupCity ?? null,
    pickupRegion: r.stand.pickupRegion ?? null,
    pickupCountry: r.stand.pickupCountry ?? null,
    pickupPostalCode: r.stand.pickupPostalCode ?? null,
    pickupNotes: r.stand.pickupNotes ?? null,
    createdAt: r.stand.createdAt,
  }));

  res.json(ListStandsResponse.parse(stands));
});

router.post("/stands", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = CreateStandBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [kid] = await db
    .select()
    .from(kidsTable)
    .where(and(eq(kidsTable.id, parsed.data.kidId), eq(kidsTable.parentId, userId)));

  if (!kid) {
    res.status(403).json({ error: "Kid not found or not authorized" });
    return;
  }

  const [charity] = await db
    .select()
    .from(charitiesTable)
    .where(eq(charitiesTable.id, parsed.data.charityId));

  if (!charity) {
    res.status(400).json({ error: "Charity not found" });
    return;
  }

  const pickupErr = validatePickupFields(parsed.data);
  if (pickupErr) {
    res.status(400).json({ error: pickupErr });
    return;
  }

  const [stand] = await db
    .insert(standsTable)
    .values({
      kidId: parsed.data.kidId,
      charityId: parsed.data.charityId,
      name: parsed.data.name,
      description: parsed.data.description,
      bannerUrl: parsed.data.bannerUrl ?? null,
      logoUrl: parsed.data.logoUrl ?? null,
      charityPercent: String(parsed.data.charityPercent),
      pickupEnabled: parsed.data.pickupEnabled,
      pickupStreet: parsed.data.pickupEnabled ? parsed.data.pickupStreet ?? null : null,
      pickupCity: parsed.data.pickupEnabled ? parsed.data.pickupCity ?? null : null,
      pickupRegion: parsed.data.pickupEnabled ? parsed.data.pickupRegion ?? null : null,
      pickupCountry: parsed.data.pickupEnabled ? parsed.data.pickupCountry ?? null : null,
      pickupPostalCode: parsed.data.pickupEnabled ? parsed.data.pickupPostalCode ?? null : null,
      pickupNotes: parsed.data.pickupEnabled ? parsed.data.pickupNotes ?? null : null,
    })
    .returning();

  await db.insert(activityTable).values({
    type: "new_stand",
    message: `${kid.name} opened a new stand: ${stand.name}`,
    kidName: kid.name,
    standName: stand.name,
  });

  res.status(201).json(GetStandResponse.parse(await buildStandResponse(stand)));
});

router.get("/stands/:standId", async (req, res): Promise<void> => {
  const params = GetStandParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [stand] = await db
    .select()
    .from(standsTable)
    .where(eq(standsTable.id, params.data.standId));

  if (!stand) {
    res.status(404).json({ error: "Stand not found" });
    return;
  }

  res.json(GetStandResponse.parse(await buildStandResponse(stand)));
});

router.patch("/stands/:standId", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const params = UpdateStandParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateStandBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [stand] = await db
    .select()
    .from(standsTable)
    .where(eq(standsTable.id, params.data.standId));

  if (!stand) {
    res.status(404).json({ error: "Stand not found" });
    return;
  }

  const [kid] = await db
    .select()
    .from(kidsTable)
    .where(and(eq(kidsTable.id, stand.kidId), eq(kidsTable.parentId, userId)));

  if (!kid) {
    res.status(403).json({ error: "Not authorized" });
    return;
  }

  if (parsed.data.charityId !== undefined) {
    const [charity] = await db
      .select()
      .from(charitiesTable)
      .where(eq(charitiesTable.id, parsed.data.charityId));
    if (!charity) {
      res.status(400).json({ error: "Charity not found" });
      return;
    }
  }

  // For pickup validation, merge incoming fields with existing stand data
  if (parsed.data.pickupEnabled !== undefined) {
    const merged = {
      pickupEnabled: parsed.data.pickupEnabled,
      pickupStreet: parsed.data.pickupStreet !== undefined ? parsed.data.pickupStreet : stand.pickupStreet,
      pickupCity: parsed.data.pickupCity !== undefined ? parsed.data.pickupCity : stand.pickupCity,
      pickupRegion: parsed.data.pickupRegion !== undefined ? parsed.data.pickupRegion : stand.pickupRegion,
      pickupCountry: parsed.data.pickupCountry !== undefined ? parsed.data.pickupCountry : stand.pickupCountry,
    };
    const pickupErr = validatePickupFields(merged);
    if (pickupErr) {
      res.status(400).json({ error: pickupErr });
      return;
    }
  }

  const updateData: Partial<typeof standsTable.$inferInsert> = {};
  if (parsed.data.name) updateData.name = parsed.data.name;
  if (parsed.data.description) updateData.description = parsed.data.description;
  if (parsed.data.bannerUrl !== undefined) updateData.bannerUrl = parsed.data.bannerUrl ?? null;
  if (parsed.data.logoUrl !== undefined) updateData.logoUrl = parsed.data.logoUrl ?? null;
  if (parsed.data.charityId !== undefined) updateData.charityId = parsed.data.charityId;
  if (parsed.data.charityPercent !== undefined) updateData.charityPercent = String(parsed.data.charityPercent);
  if (parsed.data.pickupEnabled !== undefined) {
    updateData.pickupEnabled = parsed.data.pickupEnabled;
    if (!parsed.data.pickupEnabled) {
      // Clear pickup details when pickup is disabled
      updateData.pickupStreet = null;
      updateData.pickupCity = null;
      updateData.pickupRegion = null;
      updateData.pickupCountry = null;
      updateData.pickupPostalCode = null;
      updateData.pickupNotes = null;
    }
  }
  if (parsed.data.pickupEnabled !== false) {
    if (parsed.data.pickupStreet !== undefined) updateData.pickupStreet = parsed.data.pickupStreet ?? null;
    if (parsed.data.pickupCity !== undefined) updateData.pickupCity = parsed.data.pickupCity ?? null;
    if (parsed.data.pickupRegion !== undefined) updateData.pickupRegion = parsed.data.pickupRegion ?? null;
    if (parsed.data.pickupCountry !== undefined) updateData.pickupCountry = parsed.data.pickupCountry ?? null;
    if (parsed.data.pickupPostalCode !== undefined) updateData.pickupPostalCode = parsed.data.pickupPostalCode ?? null;
    if (parsed.data.pickupNotes !== undefined) updateData.pickupNotes = parsed.data.pickupNotes ?? null;
  }

  const [updated] = await db
    .update(standsTable)
    .set(updateData)
    .where(eq(standsTable.id, params.data.standId))
    .returning();

  res.json(UpdateStandResponse.parse(await buildStandResponse(updated)));
});

router.delete("/stands/:standId", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const params = DeleteStandParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [stand] = await db
    .select()
    .from(standsTable)
    .where(eq(standsTable.id, params.data.standId));

  if (!stand) {
    res.status(404).json({ error: "Stand not found" });
    return;
  }

  const [kid] = await db
    .select()
    .from(kidsTable)
    .where(and(eq(kidsTable.id, stand.kidId), eq(kidsTable.parentId, userId)));

  if (!kid) {
    res.status(403).json({ error: "Not authorized" });
    return;
  }

  await db.delete(standsTable).where(eq(standsTable.id, params.data.standId));

  res.json(DeleteStandResponse.parse({ message: "Stand deleted successfully" }));
});

router.get("/stands/:standId/stats", async (req, res): Promise<void> => {
  const params = GetStandStatsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [stand] = await db
    .select()
    .from(standsTable)
    .where(eq(standsTable.id, params.data.standId));

  if (!stand) {
    res.status(404).json({ error: "Stand not found" });
    return;
  }

  const orderItemRows = await db
    .select({
      total: sql<string>`coalesce(sum(${orderItemsTable.price} * ${orderItemsTable.quantity}), 0)`,
      totalSold: sql<string>`coalesce(sum(${orderItemsTable.quantity}), 0)`,
    })
    .from(orderItemsTable)
    .innerJoin(productsTable, eq(orderItemsTable.productId, productsTable.id))
    .where(eq(productsTable.standId, params.data.standId));

  const totalRevenue = parseFloat(orderItemRows[0]?.total ?? "0") || 0;
  const totalSold = parseInt(orderItemRows[0]?.totalSold ?? "0") || 0;
  const charityPercent = parseFloat(stand.charityPercent as string) / 100;
  const charityDonated = totalRevenue * charityPercent;
  const kidEarnings = totalRevenue - charityDonated;

  const topProductRow = await db
    .select({
      name: productsTable.name,
      sold: sql<string>`sum(${orderItemsTable.quantity})`,
    })
    .from(orderItemsTable)
    .innerJoin(productsTable, eq(orderItemsTable.productId, productsTable.id))
    .where(eq(productsTable.standId, params.data.standId))
    .groupBy(productsTable.name)
    .orderBy(sql`sum(${orderItemsTable.quantity}) desc`)
    .limit(1);

  res.json(
    GetStandStatsResponse.parse({
      standId: params.data.standId,
      totalRevenue,
      totalSold,
      charityDonated,
      kidEarnings,
      topProduct: topProductRow[0]?.name ?? null,
    }),
  );
});

export default router;
