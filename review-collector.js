"use strict";

const DAY = 86400000;

function timestamp(value) {
  if (!value) return null;
  const t = Date.parse(value);
  return Number.isFinite(t) ? t : null;
}

function evaluateOrder(order, config, now = Date.now()) {
  const created = timestamp(order.createdAt);
  const start = timestamp(config.startAt);

  if (start === null) {
    return { eligible: false, reason: "missing_start_date" };
  }

  if (created === null || created < start) {
    return { eligible: false, reason: "historical_order" };
  }

  if (order.test === true) {
    return { eligible: false, reason: "test_order" };
  }

  const delay = Number(config.delayDays ?? 7);
  const fallback = Number(config.fallbackDays ?? 45);

  if (!Number.isFinite(delay) || delay < 0 ||
      !Number.isFinite(fallback) || fallback < delay) {
    return { eligible: false, reason: "invalid_config" };
  }

  const fulfillments = (order.fulfillments || [])
    .filter(f => f.status !== "CANCELLED");

  const delivered = fulfillments
    .map(f => timestamp(f.deliveredAt));

  const allDelivered =
    order.displayFulfillmentStatus === "FULFILLED" &&
    delivered.length > 0 &&
    delivered.every(t => t !== null && t <= now);

  let dueAt;
  let reason;

  if (allDelivered) {
    dueAt = Math.max(...delivered) + delay * DAY;
    reason = "confirmed_delivery";
  } else {
    dueAt = created + fallback * DAY;
    reason = "standard_fallback";
  }

  return {
    eligible: now >= dueAt,
    reason,
    dueAt: new Date(dueAt).toISOString()
  };
}

function resolveLocale(locale) {
  return String(locale || "en")
    .trim()
    .replace(/_/g, "-")
    .toLowerCase()
    .split("-")[0] || "en";
}

module.exports = {
  evaluateOrder,
  resolveLocale
};
