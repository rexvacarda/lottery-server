"use strict";

const { evaluateOrder } = require("./review-collector");
const { fetchReviewOrders } = require("./review-shopify");
const { buildReviewEmail } = require("./review-email");

function createReviewScheduler({
  store,
  unsubscribe,
  sendEmail,
  fetchOrders = fetchReviewOrders,
  env = process.env
}) {
  let running = false;
  let timer = null;

  function getConfig() {
    return {
      enabled: env.REVIEW_ENABLED === "true",
      dryRun: env.REVIEW_DRY_RUN !== "false",
      startAt: env.REVIEW_START_AT,
      delayDays: Number(env.REVIEW_DELAY_DAYS || 7),
      fallbackDays: Number(env.REVIEW_FALLBACK_DAYS || 45),
      cooldownDays: Number(env.REVIEW_COOLDOWN_DAYS || 90),
      dailyLimit: Number(env.REVIEW_DAILY_LIMIT || 200),
      intervalMinutes: Number(
        env.REVIEW_SCAN_INTERVAL_MINUTES || 60
      ),
      reviewUrl: env.REVIEW_TRUSTPILOT_URL
    };
  }

  async function scan() {
    const config = getConfig();

    if (running) {
      return { status: "already_running" };
    }

    if (!config.enabled) {
      return { status: "disabled" };
    }

    if (!config.dryRun) {
      return { status: "live_sending_locked" };
    }

    if (!Number.isFinite(Date.parse(config.startAt))) {
      return { status: "missing_start_date" };
    }

    running = true;

    const result = {
      status: "completed",
      dryRun: true,
      scanned: 0,
      eligible: 0,
      skipped: 0,
      unsubscribed: 0,
      consentMissing: 0,
      unsupportedLocale: 0,
      wouldSend: 0,
      sent: 0
    };

    try {
      for await (const order of fetchOrders(config.startAt)) {
        result.scanned++;

        const eligibility = evaluateOrder(order, config);

        if (!eligibility.eligible || !order.email) {
          result.skipped++;
          continue;
        }

        result.eligible++;

        if (await store.isUnsubscribed(order.email)) {
          result.unsubscribed++;
          continue;
        }

        const consent =
          order.customer?.emailMarketingConsent?.marketingState;

        if (consent !== "SUBSCRIBED") {
          result.consentMissing++;
          continue;
        }

        const email = buildReviewEmail({
          locale: order.customerLocale,
          reviewUrl: config.reviewUrl,
          unsubscribeUrl: unsubscribe.buildLink(order.email)
        });

        const requestedLocale = String(
          order.customerLocale || "en"
        ).toLowerCase().split(/[-_]/)[0];

        if (email.locale !== requestedLocale) {
          result.unsupportedLocale++;
          continue;
        }

        result.wouldSend++;
      }

      console.log("[REVIEW] Dry run:", JSON.stringify(result));

      return result;

    } finally {
      running = false;
    }
  }

  function start() {
    const config = getConfig();

    if (!config.enabled || timer) return;

    if (!Number.isFinite(config.intervalMinutes) ||
        config.intervalMinutes < 5 ||
        config.intervalMinutes > 1440) {
      throw new Error("Invalid review scan interval");
    }

    const tick = () => {
      scan().catch(() => {
        console.error("[REVIEW] Scan failed");
      });
    };

    timer = setInterval(
      tick,
      config.intervalMinutes * 60000
    );

    timer.unref();
    tick();
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return { scan, start, stop, getConfig };
}

module.exports = { createReviewScheduler };
