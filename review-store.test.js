"use strict";

const sqlite3 = require("sqlite3");
const assert = require("node:assert/strict");
const { createReviewStore } = require("./review-store");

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

    const config = {
      cooldownDays: 90,
      dailyLimit: 2
    };

    const order = {
      id: "test-1",
      customerId: "customer-1",
      email: "test@example.com",
      locale: "en"
    };

    assert.equal(await store.reserve(order, config), true);
    console.log("PASS: Invitation reservation");

    assert.equal(await store.reserve(order, config), false);
    console.log("PASS: Duplicate order protection");

    assert.equal(await store.reserve({
      ...order,
      id: "test-2"
    }, config), false);
    console.log("PASS: 90-day customer cooldown");

    assert.equal(await store.reserve({
      ...order,
      id: "test-3",
      email: "changed@example.com"
    }, config), false);
    console.log("PASS: Customer ID protection");

    await store.markSent(order.id);

    await store.unsubscribe("blocked@example.com");

    assert.equal(
      await store.isUnsubscribed("blocked@example.com"),
      true
    );

    assert.equal(await store.reserve({
      id: "test-4",
      email: "blocked@example.com"
    }, config), false);
    console.log("PASS: Review unsubscribe protection");

    await new Promise((resolve, reject) => {
      db.run(
        "INSERT INTO unsubscribes VALUES (?)",
        ["existing@example.com"],
        err => err ? reject(err) : resolve()
      );
    });

    assert.equal(await store.reserve({
      id: "test-5",
      email: "existing@example.com"
    }, config), false);
    console.log("PASS: Existing unsubscribe protection");

    assert.equal(await store.reserve({
      id: "test-6",
      email: "second@example.com"
    }, config), true);

    await store.markUncertain("test-6");

    assert.equal(await store.reserve({
      id: "test-7",
      email: "third@example.com"
    }, config), false);
    console.log("PASS: Daily invitation limit");

    const stats = await store.stats();

    assert.equal(stats.sent, 1);
    assert.equal(stats.uncertain, 1);
    assert.equal(stats.total, 2);

    console.log("PASS: Invitation statistics");
    console.log("ALL DATABASE TESTS PASSED");

  } finally {
    await new Promise(resolve => db.close(resolve));
  }
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
