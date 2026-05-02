import { Router, type IRouter } from "express";
import { db, charitiesTable } from "@workspace/db";
import { ListCharitiesResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/charities", async (_req, res): Promise<void> => {
  const charities = await db.select().from(charitiesTable).orderBy(charitiesTable.id);
  res.json(ListCharitiesResponse.parse(charities));
});

export default router;
