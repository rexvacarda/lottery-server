"use strict";

function createReviewStore(db) {
  const run = (sql, params = []) =>
    new Promise((resolve, reject) => {
      db.run(sql, params, function(err) {
        if (err) return reject(err);
        resolve({ changes: this.changes });
      });
    });

  const get = (sql, params = []) =>
    new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

  async function init() {
    await run(`
      CREATE TABLE IF NOT EXISTS review_invitations (
        order_id TEXT PRIMARY KEY,
        customer_id TEXT,
        email TEXT NOT NULL,
        locale TEXT NOT NULL,
        status TEXT NOT NULL,
        reason TEXT,
        reserved_at INTEGER NOT NULL,
        sent_at INTEGER
      )
    `);

    await run(`
      CREATE INDEX IF NOT EXISTS idx_review_email
      ON review_invitations(email, reserved_at)
    `);

    await run(`
      CREATE INDEX IF NOT EXISTS idx_review_customer
      ON review_invitations(customer_id, reserved_at)
    `);

    await run(`
      CREATE TABLE IF NOT EXISTS review_unsubscribes (
        email TEXT PRIMARY KEY,
        unsubscribed_at INTEGER NOT NULL
      )
    `);
  }

  function normalize(email) {
    return String(email || "").trim().toLowerCase();
  }

  async function isUnsubscribed(email) {
    const normalized = normalize(email);

    const row = await get(`
      SELECT 1 FROM review_unsubscribes
      WHERE email = ?
      UNION ALL
      SELECT 1 FROM unsubscribes
      WHERE email = ?
      LIMIT 1
    `, [normalized, normalized]);

    return !!row;
  }

  async function unsubscribe(email) {
    await run(`
      INSERT OR IGNORE INTO review_unsubscribes
      (email, unsubscribed_at)
      VALUES (?, ?)
    `, [normalize(email), Date.now()]);
  }

  async function reserve(order, config, now = Date.now()) {
    const email = normalize(order.email);
    const customerId = order.customerId || null;
    const cooldown = Number(config.cooldownDays ?? 90);
    const limit = Number(config.dailyLimit ?? 200);

    if (!order.id || !email ||
        !Number.isInteger(cooldown) || cooldown < 1 ||
        !Number.isInteger(limit) || limit < 1) {
      return false;
    }

    const cutoff = now - cooldown * 86400000;
    const day = new Date(now);
    day.setUTCHours(0, 0, 0, 0);

    const result = await run(`
      INSERT OR IGNORE INTO review_invitations
      (order_id, customer_id, email, locale,
       status, reason, reserved_at)
      SELECT ?, ?, ?, ?, 'reserved', ?, ?
      WHERE NOT EXISTS (
        SELECT 1 FROM review_unsubscribes
        WHERE email = ?
      )
      AND NOT EXISTS (
        SELECT 1 FROM unsubscribes
        WHERE email = ?
      )
      AND NOT EXISTS (
        SELECT 1 FROM review_invitations
        WHERE (email = ? OR customer_id = ?)
        AND reserved_at >= ?
      )
      AND (
        SELECT COUNT(*) FROM review_invitations
        WHERE reserved_at >= ?
      ) < ?
    `, [
      order.id,
      customerId,
      email,
      order.locale || "en",
      order.reason || "",
      now,
      email,
      email,
      email,
      customerId,
      cutoff,
      day.getTime(),
      limit
    ]);

    return result.changes === 1;
  }

  async function createPreview(config, now = Date.now()) {
    const orders = new Set();
    const emails = new Set();
    const customers = new Set();

    const cutoff = now - config.cooldownDays * 86400000;
    const day = new Date(now);
    day.setUTCHours(0, 0, 0, 0);

    const count = await get(`
      SELECT COUNT(*) AS total
      FROM review_invitations
      WHERE reserved_at >= ?
    `, [day.getTime()]);

    let used = count.total;

    return async function preview(order) {
      const email = normalize(order.email);
      const customerId = order.customerId || null;

      if (!order.id || !email ||
          used >= config.dailyLimit ||
          orders.has(order.id) ||
          emails.has(email) ||
          (customerId && customers.has(customerId))) {
        return false;
      }

      if (await isUnsubscribed(email)) return false;

      const existing = await get(`
        SELECT 1 FROM review_invitations
        WHERE order_id = ?
        OR (
          (email = ? OR customer_id = ?)
          AND reserved_at >= ?
        )
        LIMIT 1
      `, [order.id, email, customerId, cutoff]);

      if (existing) return false;

      orders.add(order.id);
      emails.add(email);
      if (customerId) customers.add(customerId);

      used++;
      return true;
    };
  }

  async function markSent(orderId) {
    await run(`
      UPDATE review_invitations
      SET status = 'sent', sent_at = ?
      WHERE order_id = ? AND status = 'reserved'
    `, [Date.now(), orderId]);
  }

  async function markUncertain(orderId) {
    await run(`
      UPDATE review_invitations
      SET status = 'uncertain'
      WHERE order_id = ? AND status = 'reserved'
    `, [orderId]);
  }

  async function stats() {
    return get(`
      SELECT
        COUNT(*) AS total,
        COUNT(CASE WHEN status = 'sent' THEN 1 END) AS sent,
        COUNT(CASE WHEN status = 'reserved' THEN 1 END) AS reserved,
        COUNT(CASE WHEN status = 'uncertain' THEN 1 END) AS uncertain
      FROM review_invitations
    `);
  }

  return {
    init,
    reserve,
    createPreview,
    markSent,
    markUncertain,
    isUnsubscribed,
    unsubscribe,
    stats
  };
}

module.exports = { createReviewStore };
