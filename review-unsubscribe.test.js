"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const {
  createReviewUnsubscribe
} = require("./review-unsubscribe");

const unsub = createReviewUnsubscribe(
  {},
  crypto.randomBytes(32).toString("hex"),
  "https://example.com"
);

const url = new URL(
  unsub.buildLink("Customer@example.com")
);

const email = url.searchParams.get("e");
const token = url.searchParams.get("t");

assert.equal(email, "customer@example.com");
console.log("PASS: Email normalization");

assert.equal(unsub.verify(email, token), true);
console.log("PASS: Valid unsubscribe signature");

assert.equal(
  unsub.verify("other@example.com", token),
  false
);
console.log("PASS: Modified email rejected");

assert.equal(unsub.verify(email, "invalid"), false);
console.log("PASS: Invalid signature rejected");

assert.throws(() =>
  createReviewUnsubscribe({}, "", "https://example.com")
);
console.log("PASS: Missing secret protection");

assert.throws(() =>
  createReviewUnsubscribe(
    {},
    crypto.randomBytes(32).toString("hex"),
    "http://example.com"
  )
);
console.log("PASS: HTTPS enforcement");

console.log("ALL UNSUBSCRIBE TESTS PASSED");
