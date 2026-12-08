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

  function validateConfig(config) {
    const errors = [];

    if (!Number.isFinite(Date.parse(config.startAt))) {
      errors.push("Invalid REVIEW_START_AT");
    }

    const limits = [
      ["delayDays", 7, 90],
      ["fallbackDays", 45, 365],
      ["cooldownDays", 90, 365],
      ["dailyLimit", 1, 200],
      ["intervalMinutes", 5, 1440]
    ];

    for (const [key, min, max] of limits) {
      const value = config[key];

      if (!Number.isInteger(value) ||
          value < min || value > max) {
        errors.push("Invalid " + key);
      }
    }

    if (config.fallbackDays < config.delayDays) {
      errors.push("Fallback shorter than delivery delay");
    }

    try {
      const url = new URL(config.reviewUrl);

      if (url.protocol !== "https:" ||
          url.hostname !== "www.trustpilot.com" ||
          url.pathname !== "/evaluate/smelltoimpress.com" ||
          url.username || url.password ||
          url.port || url.search || url.hash) {
        errors.push("Invalid Trustpilot destination");
      }
    } catch {
      errors.push("Invalid REVIEW_TRUSTPILOT_URL");
    }

    return errors;
  }

  async function scan() {
    const config = getConfig();

    if (running) {
      return { status: "already_running" };
    }

    if (!config.enabled) {
      return { status: "disabled" };
    }

    if (!config.dryRun && env.REVIEW_LIVE_APPROVED !== "true") {
      return { status: "live_sending_locked" };
    }

    if (!Number.isFinite(Date.parse(config.startAt))) {
      return { status: "missing_start_date" };
    }

    const errors = validateConfig(config);

    if (errors.length) {
      console.error("[REVIEW] Invalid configuration:", errors);

      return {
        status: "invalid_configuration",
        errors
      };
    }

    running = true;

    const result = {
      status: "completed",
      dryRun: config.dryRun,
      scanned: 0,
      eligible: 0,
      skipped: 0,
      unsubscribed: 0,
      consentMissing: 0,
      unsupportedLocale: 0,
      wouldSend: 0,
      sent: 0, blocked: 0, uncertain: 0
    };

    try {
      const preview = config.dryRun
        ? await store.createPreview(config)
        : null;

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

                if (config.dryRun) {
          const allowed = await preview({
            id: order.id,
            customerId: order.customer?.id || null,
            email: order.email
          });

          if (allowed) {
            result.wouldSend++;
          } else {
            result.blocked++;
          }

          continue;
        }

        if (result.sent + result.uncertain >= config.dailyLimit) {
          break;
        }

        const reserved = await store.reserve({
          id: order.id,
          customerId: order.customer?.id || null,
          email: order.email,
          locale: email.locale,
          reason: eligibility.reason
        }, config);

        if (!reserved) {
          result.blocked++;
          continue;
        }

        if (await store.isUnsubscribed(order.email)) {
          await store.markUncertain(order.id);
          result.blocked++;
          continue;
        }

        try {
          const response = await sendEmail({
            to: order.email,
            subject: email.subject,
            html: email.html,
            text: email.text
          });

          if (response?.accepted !== true) {
            throw new Error("Email acceptance not confirmed");
          }

          await store.markSent(order.id);
          result.sent++;

        } catch {
          await store.markUncertain(order.id);
          result.uncertain++;
          console.error("[REVIEW] Invitation outcome uncertain");
        }
      }

      console.log("[REVIEW] Scan:", JSON.stringify(result));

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

  return { scan, start, stop, getConfig, validateConfig };
}

module.exports = { createReviewScheduler };
