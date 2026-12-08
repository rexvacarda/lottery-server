"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const express = require("express");

const {
  createReviewUnsubscribe
} = require("./review-unsubscribe");

async function main() {
  const app = express();
  const unsubscribed = new Set();

  const store = {
    async unsubscribe(email) {
      unsubscribed.add(email);
    }
  };

  const secret = crypto.randomBytes(32).toString("hex");

  const unsub = createReviewUnsubscribe(
    store,
    secret,
    "https://example.com"
  );

  const url = new URL(
    unsub.buildLink("Customer@example.com")
  );

  const token = url.searchParams.get("token");

  assert.equal(
    unsub.decryptEmail(token),
    "customer@example.com"
  );
  console.log("PASS: Email normalization");

  assert.equal(url.searchParams.get("e"), null);
  assert.ok(!url.toString().includes("customer@example.com"));
  console.log("PASS: Email privacy");

  assert.equal(unsub.decryptEmail("invalid"), null);
  console.log("PASS: Invalid token rejected");

  assert.throws(() =>
    createReviewUnsubscribe({}, "", "https://example.com")
  );
  console.log("PASS: Missing secret protection");

  assert.throws(() =>
    createReviewUnsubscribe({}, secret, "http://example.com")
  );
  console.log("PASS: HTTPS enforcement");

  unsub.register(app);

  const server = await new Promise(resolve => {
    const instance = app.listen(0, "127.0.0.1", () => {
      resolve(instance);
    });
  });

  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const endpoint = base + url.pathname + url.search;

    const page = await fetch(endpoint);

    assert.equal(page.status, 200);
    assert.equal(page.headers.get("cache-control"), "no-store");
    assert.equal(page.headers.get("referrer-policy"), "no-referrer");
    assert.match(await page.text(), /Unsubscribe/i);
    assert.equal(unsubscribed.size, 0);

    console.log("PASS: Confirmation page");
    console.log("PASS: GET request cannot unsubscribe customer");

    const invalid = await fetch(
      base + "/review/unsubscribe?token=invalid"
    );

    assert.equal(invalid.status, 400);
    console.log("PASS: Invalid GET rejected");

    const invalidPost = await fetch(
      base + "/review/unsubscribe?token=invalid",
      { method: "POST" }
    );

    assert.equal(invalidPost.status, 400);
    assert.equal(unsubscribed.size, 0);
    console.log("PASS: Invalid POST rejected");

    const confirmed = await fetch(endpoint, {
      method: "POST"
    });

    assert.equal(confirmed.status, 200);
    assert.ok(unsubscribed.has("customer@example.com"));

    console.log("PASS: Customer successfully unsubscribed");

    const repeated = await fetch(endpoint, {
      method: "POST"
    });

    assert.equal(repeated.status, 200);
    assert.equal(unsubscribed.size, 1);

    console.log("PASS: Repeated unsubscribe safe");

  } finally {
    await new Promise(resolve => server.close(resolve));
  }

  console.log("ALL UNSUBSCRIBE TESTS PASSED");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
