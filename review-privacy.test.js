"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { createReviewUnsubscribe } = require("./review-unsubscribe");

const secret = crypto.randomBytes(32).toString("hex");

const unsubscribe = createReviewUnsubscribe(
  {},
  secret,
  "https://example.com"
);

const email = "customer@example.com";
const link = unsubscribe.buildLink(email);
const token = new URL(link).searchParams.get("token");

assert.ok(!decodeURIComponent(link).includes(email));
console.log("PASS: Email hidden from URL");

assert.equal(unsubscribe.decryptEmail(token), email);
console.log("PASS: Encrypted token decoded");

assert.notEqual(link, unsubscribe.buildLink(email));
console.log("PASS: Randomized encryption");

const modified = (token[0] === "A" ? "B" : "A") + token.slice(1);

assert.equal(unsubscribe.decryptEmail(modified), null);
console.log("PASS: Modified token rejected");

const other = createReviewUnsubscribe(
  {},
  crypto.randomBytes(32).toString("hex"),
  "https://example.com"
);

assert.equal(other.decryptEmail(token), null);
console.log("PASS: Incorrect secret rejected");

assert.equal(unsubscribe.decryptEmail("invalid"), null);
console.log("PASS: Invalid token rejected");

console.log("ALL PRIVACY TESTS PASSED");
