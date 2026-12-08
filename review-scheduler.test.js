"use strict";

const assert = require("node:assert/strict");
const sqlite3 = require("sqlite3");
const { createReviewStore } = require("./review-store");
const { createReviewScheduler } = require("./review-scheduler");

async function main() {
  const db = new sqlite3.Database(":memory:");

  try {
    await new Promise((resolve, reject) => {
      db.run(
        "CREATE TABLE unsubscribes (email TEXT PRIMARY KEY)",
        err => err ? reject(err) : resolve()
      );
    });

    const store = createReviewStore(db);
    await store.init();

    const env = {
      REVIEW_ENABLED: "true",
      REVIEW_DRY_RUN: "true",
      REVIEW_LIVE_APPROVED: "false",
      REVIEW_START_AT: "2020-01-01T00:00:00Z",
      REVIEW_DELAY_DAYS: "7",
      REVIEW_COOLDOWN_DAYS: "90",
      REVIEW_DAILY_LIMIT: "2",
      REVIEW_TRUSTPILOT_URL:
        "https://www.trustpilot.com/evaluate/smelltoimpress.com"
    };

    let attempts = 0;

    function makeOrder(id, email, consent = "SUBSCRIBED") {
      return {
        id,
        email,
        createdAt: new Date(
          Date.now() - 60 * 86400000
        ).toISOString(),
        customerLocale: "en-GB",
        displayFulfillmentStatus: "FULFILLED",
        customer: {
          id: "customer-" + id,
          emailMarketingConsent: {
            marketingState: consent
          }
        },
        fulfillments: [{
          status: "SUCCESS",
          deliveredAt: new Date(
            Date.now() - 10 * 86400000
          ).toISOString()
        }]
      };
    }

    const orders = [
      makeOrder("1", "first@example.com"),
      makeOrder("2", "second@example.com"),
      makeOrder("3", "third@example.com"),
      makeOrder("4", "no-consent@example.com", "NOT_SUBSCRIBED")
    ];

    const scheduler = createReviewScheduler({
      store,
      env,
      unsubscribe: {
        buildLink: () => "https://example.com/unsubscribe"
      },
      fetchOrders: async function* () {
        yield* orders;
      },
      sendEmail: async ({ to }) => {
        attempts++;
        if (to === "second@example.com") {
          throw new Error("Simulated sending failure");
        }
        return { accepted: true };
      }
    });

    let result = await scheduler.scan();

    assert.equal(result.wouldSend, 2);
    assert.equal(result.blocked, 1);
    assert.equal(result.consentMissing, 1);
    assert.equal(attempts, 0);
    assert.equal((await store.stats()).total, 0);

    console.log("PASS: Dry run sends nothing");
    console.log("PASS: Consent protection");
    console.log("PASS: Dry run leaves database unchanged");

    env.REVIEW_DRY_RUN = "false";

    result = await scheduler.scan();

    assert.equal(result.status, "live_sending_locked");
    assert.equal(attempts, 0);

    console.log("PASS: Live activation lock");

    env.REVIEW_LIVE_APPROVED = "true";

    result = await scheduler.scan();

    assert.equal(result.sent, 1);
    assert.equal(result.uncertain, 1);
    assert.equal(attempts, 2);

    console.log("PASS: Successful invitation");
    console.log("PASS: Uncertain delivery protection");
    console.log("PASS: Daily sending limit");

    await scheduler.scan();

    assert.equal(attempts, 2);

    console.log("PASS: No duplicate sending");

    const stats = await store.stats();

    assert.equal(stats.sent, 1);
    assert.equal(stats.uncertain, 1);

    console.log("PASS: Persistent invitation statistics");
    console.log("ALL SCHEDULER TESTS PASSED");

  } finally {
    await new Promise(resolve => db.close(resolve));
  }
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
