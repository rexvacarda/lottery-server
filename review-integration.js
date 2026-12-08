"use strict";

const { createReviewStore } = require("./review-store");
const { createReviewUnsubscribe } = require("./review-unsubscribe");
const { createReviewScheduler } = require("./review-scheduler");
const { sendReviewEmail } = require("./review-sendgrid");

async function initializeReviewCollector(app, db) {
  if (!process.env.REVIEW_UNSUB_SECRET &&
      process.env.REVIEW_ENABLED !== "true") {
    console.log("[REVIEW] Collector not configured");
    return;
  }

  const store = createReviewStore(db);
  await store.init();

  const baseUrl =
    process.env.PUBLIC_BASE_URL ||
    process.env.RENDER_EXTERNAL_URL;

  const unsubscribe = createReviewUnsubscribe(
    store,
    process.env.REVIEW_UNSUB_SECRET,
    baseUrl
  );

  unsubscribe.register(app);

  const scheduler = createReviewScheduler({
    store,
    unsubscribe,
    sendEmail: sendReviewEmail
  });

  app.get("/admin/review/status", async (req, res) => {
    const expected = process.env.ADMIN_PASS;
    const supplied = req.headers["x-admin-pass"];

    if (!expected || supplied !== expected) {
      return res.status(403).json({ error: "Forbidden" });
    }

    try {
      const config = scheduler.getConfig();

      res.set("Cache-Control", "no-store");

      res.json({
        enabled: config.enabled,
        dryRun: config.dryRun,
        startAt: config.startAt,
        delayDays: config.delayDays,
        fallbackDays: config.fallbackDays,
        cooldownDays: config.cooldownDays,
        dailyLimit: config.dailyLimit,
        intervalMinutes: config.intervalMinutes,
        statistics: await store.stats()
      });
    } catch {
      res.status(500).json({ error: "Review status unavailable" });
    }
  });

  scheduler.start();

  console.log("[REVIEW] Collector initialized");
  console.log("[REVIEW] Dry run:", scheduler.getConfig().dryRun);

  return scheduler;
}

module.exports = { initializeReviewCollector };
