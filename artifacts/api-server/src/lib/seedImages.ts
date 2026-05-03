import { pool } from "@workspace/db";
import { logger } from "./logger";

const STAND_IDS = [1, 2, 3, 4, 5];
const PRODUCT_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

export async function seedDefaultImages(): Promise<void> {
  try {
    for (const id of STAND_IDS) {
      await pool.query(
        `UPDATE stands
         SET banner_url = $1
         WHERE id = $2 AND (banner_url IS NULL OR banner_url = '')`,
        [`/seed/stand${id}-banner.png`, id],
      );
      await pool.query(
        `UPDATE stands
         SET logo_url = $1
         WHERE id = $2 AND (logo_url IS NULL OR logo_url = '')`,
        [`/seed/stand${id}-logo.png`, id],
      );
    }

    for (const id of PRODUCT_IDS) {
      await pool.query(
        `UPDATE products
         SET image_url = $1
         WHERE id = $2 AND (image_url IS NULL OR image_url = '')`,
        [`/seed/p${id}.png`, id],
      );
      await pool.query(
        `UPDATE products
         SET images = $1::jsonb
         WHERE id = $2 AND (images IS NULL OR images = '[]'::jsonb)`,
        [JSON.stringify([`/seed/p${id}.png`]), id],
      );
    }

    logger.info("Seed image backfill complete");
  } catch (err) {
    logger.error({ err }, "Failed to backfill seed images");
  }
}
