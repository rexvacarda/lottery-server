"use strict";

async function shopifyQuery(query, variables = {}) {
  const shop = (
    process.env.SHOPIFY_STORE ||
    process.env.SHOPIFY_SHOP ||
    ""
  ).replace(/^https?:\/\//, "").replace(/\/+$/, "");

  const token = process.env.SHOPIFY_ADMIN_API_KEY;

  if (!shop || !token) {
    throw new Error("Missing Shopify configuration");
  }

  const response = await fetch(
    `https://${shop}/admin/api/2026-10/graphql.json`,
    {
      method: "POST",
      headers: {
        "X-Shopify-Access-Token": token,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(30000)
    }
  );

  if (!response.ok) {
    throw new Error(`Shopify HTTP ${response.status}`);
  }

  const result = await response.json();

  if (result.errors?.length) {
    throw new Error(JSON.stringify(result.errors));
  }

  if (!result.data) {
    throw new Error("Missing Shopify response data");
  }

  return result.data;
}

const ORDERS_QUERY = `
  query ReviewOrders($cursor: String, $filter: String!) {
    orders(
      first: 100
      after: $cursor
      query: $filter
      sortKey: CREATED_AT
    ) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        name
        email
        createdAt
        cancelledAt
        test
        customerLocale
        displayFinancialStatus
        displayFulfillmentStatus
        customer {
          id
          emailMarketingConsent {
            marketingState
          }
        }
        fulfillments {
          status
          displayStatus
          createdAt
          deliveredAt
        }
      }
    }
  }
`;

async function* fetchReviewOrders(startAt) {
  const start = Date.parse(startAt);

  if (!Number.isFinite(start)) {
    throw new Error("Invalid review start date");
  }

  const filter =
    `created_at:>='${new Date(start).toISOString()}'`;

  let cursor = null;

  do {
    const data = await shopifyQuery(
      ORDERS_QUERY,
      { cursor, filter }
    );

    const orders = data.orders;

    for (const order of orders.nodes) {
      yield order;
    }

    const next = orders.pageInfo.hasNextPage
      ? orders.pageInfo.endCursor
      : null;

    if (orders.pageInfo.hasNextPage &&
        (!next || next === cursor)) {
      throw new Error("Invalid pagination cursor");
    }

    cursor = next;

  } while (cursor);
}

module.exports = {
  shopifyQuery,
  fetchReviewOrders
};
