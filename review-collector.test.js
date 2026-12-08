"use strict";

const assert = require("node:assert/strict");
const {
  evaluateOrder,
  resolveLocale
} = require("./review-collector");

const config = {
  startAt: "2026-12-08T00:00:00Z",
  delayDays: 7,
  fallbackDays: 45
};

const now = Date.parse("2027-01-25T12:00:00Z");

const order = {
  createdAt: "2026-12-10T10:00:00Z",
  displayFulfillmentStatus: "FULFILLED",
  fulfillments: [{
    status: "SUCCESS",
    deliveredAt: "2027-01-15T10:00:00Z"
  }]
};

assert.equal(
  evaluateOrder(order, config, now).eligible, true
);
console.log("PASS: Delivered order");

assert.equal(
  evaluateOrder({
    ...order,
    fulfillments: [{
      status: "SUCCESS",
      deliveredAt: "2027-01-24T10:00:00Z"
    }]
  }, config, now).eligible, false
);
console.log("PASS: Seven-day waiting period");

assert.equal(
  evaluateOrder({
    ...order,
    createdAt: "2026-12-01T10:00:00Z"
  }, config, now).eligible, false
);
console.log("PASS: Historical orders excluded");

assert.equal(
  evaluateOrder({
    ...order,
    fulfillments: []
  }, config, now).eligible, true
);
console.log("PASS: 45-day fallback");

assert.equal(
  evaluateOrder({
    ...order,
    displayFulfillmentStatus: "PARTIALLY_FULFILLED",
    createdAt: "2027-01-10T10:00:00Z"
  }, config, now).eligible, false
);
console.log("PASS: Partial delivery protection");

assert.equal(
  evaluateOrder({
    ...order,
    test: true
  }, config, now).eligible, false
);
console.log("PASS: Test orders excluded");

assert.equal(
  evaluateOrder(order, {}, now).eligible, false
);
console.log("PASS: Missing start date protection");

assert.equal(resolveLocale("fr-FR"), "fr");
assert.equal(resolveLocale("fi-FI"), "fi");
assert.equal(resolveLocale("sv-SE"), "sv");
assert.equal(resolveLocale(null), "en");
console.log("PASS: Language detection");

console.log("ALL TESTS PASSED");
