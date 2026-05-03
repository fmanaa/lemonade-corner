import { Router, type IRouter } from "express";
import { eq, and, ilike, lte, sql } from "drizzle-orm";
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
  const images: string[] = Array.isArray(product.images) ? product.images : [];

  return {
    id: product.id,
    standId: product.standId,
    standName: stand?.name ?? "Unknown Stand",
    kidName: kid?.name ?? "Unknown Kid",
    name: product.name,
    description: product.description,
    price: parseFloat(product.price as string),
    category: product.category,
    imageUrl: images[0] ?? product.imageUrl ?? null,
    images,
    stock: product.stock,
    personalizationEnabled: product.personalizationEnabled ?? false,
    personalizationOptions: product.personalizationOptions ?? null,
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

  const { search, category, standId, maxPrice, mine } = queryParams.data;
  const userId = req.session?.userId;

  // Single query joining products → stands → kids (no N+1)
  let query = db
    .select({
      product: productsTable,
      standName: standsTable.name,
      kidName: kidsTable.name,
    })
    .from(productsTable)
    .innerJoin(standsTable, eq(productsTable.standId, standsTable.id))
    .innerJoin(kidsTable, eq(standsTable.kidId, kidsTable.id))
    .$dynamic();

  const conditions = [];
  if (mine && userId) {
    conditions.push(eq(kidsTable.parentId, userId));
  }
  if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
  if (category) conditions.push(eq(productsTable.category, category));
  if (standId) conditions.push(eq(productsTable.standId, standId));
  if (maxPrice) conditions.push(lte(productsTable.price, String(maxPrice)));

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const rows = await query.orderBy(productsTable.createdAt);

  const products = rows.map(r => {
    const images: string[] = Array.isArray(r.product.images) ? r.product.images : [];
    return {
      id: r.product.id,
      standId: r.product.standId,
      standName: r.standName,
      kidName: r.kidName,
      name: r.product.name,
      description: r.product.description,
      price: parseFloat(r.product.price as string),
      category: r.product.category,
      imageUrl: images[0] ?? r.product.imageUrl ?? null,
      images,
      stock: r.product.stock,
      personalizationEnabled: r.product.personalizationEnabled ?? false,
      personalizationOptions: r.product.personalizationOptions ?? null,
      createdAt: r.product.createdAt,
    };
  });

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

  const images = (parsed.data.images ?? []).slice(0, 5);
  const [product] = await db
    .insert(productsTable)
    .values({
      standId: parsed.data.standId,
      name: parsed.data.name,
      description: parsed.data.description,
      price: String(parsed.data.price),
      category: parsed.data.category,
      imageUrl: images[0] ?? parsed.data.imageUrl ?? null,
      images,
      stock: parsed.data.stock,
      personalizationEnabled: parsed.data.personalizationEnabled ?? false,
      personalizationOptions: parsed.data.personalizationOptions ?? null,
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
  if (parsed.data.images !== undefined) {
    const images = (parsed.data.images ?? []).slice(0, 5);
    updateData.images = images;
    updateData.imageUrl = images[0] ?? null;
  } else if (parsed.data.imageUrl !== undefined) {
    updateData.imageUrl = parsed.data.imageUrl ?? null;
  }
  if (parsed.data.stock !== undefined) updateData.stock = parsed.data.stock;
  if (parsed.data.personalizationEnabled !== undefined) updateData.personalizationEnabled = parsed.data.personalizationEnabled;
  if (parsed.data.personalizationOptions !== undefined) updateData.personalizationOptions = parsed.data.personalizationOptions ?? null;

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
