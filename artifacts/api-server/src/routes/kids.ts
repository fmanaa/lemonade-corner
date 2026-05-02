import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, kidsTable } from "@workspace/db";
import {
  CreateKidBody,
  UpdateKidBody,
  GetKidParams,
  UpdateKidParams,
  DeleteKidParams,
  GetKidResponse,
  UpdateKidResponse,
  DeleteKidResponse,
  ListKidsResponse,
} from "@workspace/api-zod";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

const router: IRouter = Router();

function requireAuth(req: any, res: any): number | null {
  if (!req.session?.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }
  return req.session.userId as number;
}

router.get("/kids", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const kids = await db
    .select()
    .from(kidsTable)
    .where(eq(kidsTable.parentId, userId))
    .orderBy(kidsTable.createdAt);

  res.json(ListKidsResponse.parse(kids));
});

router.post("/kids", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = CreateKidBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [kid] = await db
    .insert(kidsTable)
    .values({ ...parsed.data, parentId: userId })
    .returning();

  res.status(201).json(GetKidResponse.parse(kid));
});

router.get("/kids/:kidId", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = GetKidParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [kid] = await db
    .select()
    .from(kidsTable)
    .where(and(eq(kidsTable.id, params.data.kidId), eq(kidsTable.parentId, userId)));

  if (!kid) {
    res.status(404).json({ error: "Kid not found" });
    return;
  }

  res.json(GetKidResponse.parse(kid));
});

router.patch("/kids/:kidId", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = UpdateKidParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateKidBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [kid] = await db
    .update(kidsTable)
    .set(parsed.data)
    .where(and(eq(kidsTable.id, params.data.kidId), eq(kidsTable.parentId, userId)))
    .returning();

  if (!kid) {
    res.status(404).json({ error: "Kid not found" });
    return;
  }

  res.json(UpdateKidResponse.parse(kid));
});

router.delete("/kids/:kidId", async (req, res): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const params = DeleteKidParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [kid] = await db
    .delete(kidsTable)
    .where(and(eq(kidsTable.id, params.data.kidId), eq(kidsTable.parentId, userId)))
    .returning();

  if (!kid) {
    res.status(404).json({ error: "Kid not found" });
    return;
  }

  res.json(DeleteKidResponse.parse({ message: "Kid removed successfully" }));
});

export default router;
