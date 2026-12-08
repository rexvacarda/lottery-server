"use strict";

const assert = require("node:assert/strict");
const { createReviewScheduler } = require("./review-scheduler");

async function main() {
  const env = {
    REVIEW_ENABLED: "true",
    REVIEW_DRY_RUN: "true",
    REVIEW_START_AT: "2026-12-08T00:00:00Z",
    REVIEW_TRUSTPILOT_URL:
      "https://www.trustpilot.com/evaluate/smelltoimpress.com"
  };

  const scheduler = createReviewScheduler({
    env,
    store: {},
    unsubscribe: {},
    sendEmail: async () => {
      throw new Error("Unexpected email attempt");
    },
    fetchOrders: async function* () {
      throw new Error("Unexpected Shopify access");
    }
  });

  const config = scheduler.getConfig();

  assert.deepEqual(scheduler.validateConfig(config), []);
  console.log("PASS: Valid configuration");

  const cases = [
    ["delayDays", 1],
    ["fallbackDays", 10],
    ["cooldownDays", 30],
    ["dailyLimit", 1000],
    ["dailyLimit", 0],
    ["intervalMinutes", 1],
    ["startAt", "invalid"],
    ["reviewUrl", "https://example.com"],
    ["reviewUrl", "http://www.trustpilot.com/evaluate/smelltoimpress.com"]
  ];

  for (const [key, value] of cases) {
    assert.ok(
      scheduler.validateConfig({
        ...config,
        [key]: value
      }).length > 0
    );

    console.log("PASS: Rejected " + key + " = " + value);
  }

  env.REVIEW_DAILY_LIMIT = "1000";

  const result = await scheduler.scan();

  assert.equal(result.status, "invalid_configuration");

  console.log("PASS: Invalid configuration blocks scan");
  console.log("ALL CONFIGURATION TESTS PASSED");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
