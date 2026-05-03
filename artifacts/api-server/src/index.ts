import app from "./app";
import { logger } from "./lib/logger";
import { getStripeSync } from "./stripeClient";

async function initStripe() {
  try {
    const { runMigrations } = await import("stripe-replit-sync");
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      logger.warn("DATABASE_URL missing, skipping Stripe init");
      return;
    }
    await runMigrations({ databaseUrl });
    const stripeSync = await getStripeSync();
    const webhookBaseUrl = `https://${process.env.REPLIT_DOMAINS?.split(",")[0]}`;
    if (process.env.REPLIT_DOMAINS) {
      const result = await stripeSync.findOrCreateManagedWebhook(
        `${webhookBaseUrl}/api/stripe/webhook`,
      );
      logger.info({ url: result?.webhook?.url }, "Stripe webhook configured");
    }
    stripeSync.syncBackfill().catch((err: any) => logger.warn({ err: err?.message }, "Stripe syncBackfill failed"));
    logger.info("Stripe initialized");
  } catch (err: any) {
    logger.warn({ err: err?.message }, "Stripe initialization failed (continuing without Stripe)");
  }
}

await initStripe();

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});
