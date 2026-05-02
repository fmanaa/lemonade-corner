import { Router, type IRouter } from "express";
import { eq, and, ilike, lte, sql, inArray } from "drizzle-orm";
import { db, productsTable, standsTable, kidsTable, activityTable } from "@workspace/db";
import {
  CreateProductBody,
  UpdateProductBody,
  GetProductParams,
  UpdateProductParams,
  DeleteProductParams,
  ListProductsQueryParams,
  GetProductResponse,
  UpdateProductResponse,
  DeleteProductResponse,
  ListProductsResponse,
  ListCategoriesResponse,
} from "@workspace/api-zod";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

const router: IRouter = Router();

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

router.get("/products/categories", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      category: productsTable.category,
      count: sql<string>`count(*)`,
    })
    .from(productsTable)
    .where(sql`${productsTable.stock} > 0`)
    .groupBy(productsTable.category)
    .orderBy(productsTable.category);

  res.json(
    ListCategoriesResponse.parse(
      rows.map(r => ({ category: r.category, count: parseInt(r.count) })),
    ),
  );
});

router.get("/products", async (req, res): Promise<void> => {
  const queryParams = ListProductsQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const { search, category, standId, maxPrice } = queryParams.data;
  const mine = req.query.mine === "true";
  const userId = req.session?.userId;

  if (mine && userId) {
    const userStands = await db
      .select({ id: standsTable.id })
      .from(standsTable)
      .innerJoin(kidsTable, eq(standsTable.kidId, kidsTable.id))
      .where(eq(kidsTable.parentId, userId));
    const standIds = userStands.map(s => s.id);
    if (standIds.length === 0) {
      res.json(ListProductsResponse.parse([]));
      return;
    }
    const conditions = [inArray(productsTable.standId, standIds)];
    if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
    if (category) conditions.push(eq(productsTable.category, category));
    if (standId) conditions.push(eq(productsTable.standId, standId));
    if (maxPrice) conditions.push(lte(productsTable.price, String(maxPrice)));
    const rows = await db.select().from(productsTable).where(and(...conditions)).orderBy(productsTable.createdAt);
    const products = await Promise.all(rows.map(buildProductResponse));
    res.json(ListProductsResponse.parse(products));
    return;
  }

  let query = db.select().from(productsTable).$dynamic();

  const conditions = [];
  if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
  if (category) conditions.push(eq(productsTable.category, category));
  if (standId) conditions.push(eq(productsTable.standId, standId));
  if (maxPrice) conditions.push(lte(productsTable.price, String(maxPrice)));

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const rows = await query.orderBy(productsTable.createdAt);
  const products = await Promise.all(rows.map(buildProductResponse));

  res.json(ListProductsResponse.parse(products));
});

router.post("/products", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.price > 25) {
    res.status(400).json({ error: "Price cannot exceed $25" });
    return;
  }

  const [stand] = await db
    .select()
    .from(standsTable)
    .where(eq(standsTable.id, parsed.data.standId));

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

  const [product] = await db
    .insert(productsTable)
    .values({
      standId: parsed.data.standId,
      name: parsed.data.name,
      description: parsed.data.description,
      price: String(parsed.data.price),
      category: parsed.data.category,
      imageUrl: parsed.data.imageUrl ?? null,
      stock: parsed.data.stock,
    })
    .returning();

  await db.insert(activityTable).values({
    type: "new_product",
    message: `${kid.name} listed a new item: ${product.name}`,
    kidName: kid.name,
    standName: stand.name,
    amount: String(parsed.data.price),
    relatedId: product.id,
  });

  res.status(201).json(GetProductResponse.parse(await buildProductResponse(product)));
});

router.get("/products/:productId", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, params.data.productId));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(GetProductResponse.parse(await buildProductResponse(product)));
});

router.patch("/products/:productId", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.price !== undefined && parsed.data.price > 25) {
    res.status(400).json({ error: "Price cannot exceed $25" });
    return;
  }

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, params.data.productId));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const [stand] = await db.select().from(standsTable).where(eq(standsTable.id, product.standId));
  const [kid] = stand
    ? await db.select().from(kidsTable).where(and(eq(kidsTable.id, stand.kidId), eq(kidsTable.parentId, userId)))
    : [null];

  if (!kid) {
    res.status(403).json({ error: "Not authorized" });
    return;
  }

  const updateData: Partial<typeof productsTable.$inferInsert> = {};
  if (parsed.data.name) updateData.name = parsed.data.name;
  if (parsed.data.description) updateData.description = parsed.data.description;
  if (parsed.data.price !== undefined) updateData.price = String(parsed.data.price);
  if (parsed.data.category) updateData.category = parsed.data.category;
  if (parsed.data.imageUrl !== undefined) updateData.imageUrl = parsed.data.imageUrl ?? null;
  if (parsed.data.stock !== undefined) updateData.stock = parsed.data.stock;

  const [updated] = await db
    .update(productsTable)
    .set(updateData)
    .where(eq(productsTable.id, params.data.productId))
    .returning();

  res.json(UpdateProductResponse.parse(await buildProductResponse(updated)));
});

router.delete("/products/:productId", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, params.data.productId));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const [stand] = await db.select().from(standsTable).where(eq(standsTable.id, product.standId));
  const [kid] = stand
    ? await db.select().from(kidsTable).where(and(eq(kidsTable.id, stand.kidId), eq(kidsTable.parentId, userId)))
    : [null];

  if (!kid) {
    res.status(403).json({ error: "Not authorized" });
    return;
  }

  await db.delete(productsTable).where(eq(productsTable.id, params.data.productId));

  res.json(DeleteProductResponse.parse({ message: "Product deleted successfully" }));
});

export default router;
