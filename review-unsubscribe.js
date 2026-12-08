"use strict";

const crypto = require("node:crypto");

function createReviewUnsubscribe(store, secret, baseUrl) {
  if (!secret || secret.length < 32) {
    throw new Error("Missing secure REVIEW_UNSUB_SECRET");
  }

  const base = new URL(baseUrl);

  if (base.protocol !== "https:") {
    throw new Error("Review unsubscribe requires HTTPS");
  }

  function normalize(email) {
    return String(email || "").trim().toLowerCase();
  }

  function sign(email) {
    return crypto
      .createHmac("sha256", secret)
      .update("review-unsubscribe:" + normalize(email))
      .digest("hex");
  }

  function verify(email, token) {
    if (!email || typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token)) {
      return false;
    }

    return crypto.timingSafeEqual(
      Buffer.from(sign(email), "hex"),
      Buffer.from(token, "hex")
    );
  }

  const key = crypto.createHash("sha256")
    .update("review-unsubscribe-encryption:" + secret)
    .digest();

  function encryptEmail(email) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

    const encrypted = Buffer.concat([
      cipher.update(normalize(email), "utf8"),
      cipher.final()
    ]);

    return Buffer.concat([
      iv,
      cipher.getAuthTag(),
      encrypted
    ]).toString("base64url");
  }

  function decryptEmail(token) {
    try {
      if (typeof token !== "string" ||
          token.length > 2048 ||
          !/^[A-Za-z0-9_-]+$/.test(token)) {
        return null;
      }

      const data = Buffer.from(token, "base64url");

      if (data.length <= 28) return null;

      const decipher = crypto.createDecipheriv(
        "aes-256-gcm", key, data.subarray(0, 12)
      );

      decipher.setAuthTag(data.subarray(12, 28));

      const email = Buffer.concat([
        decipher.update(data.subarray(28)),
        decipher.final()
      ]).toString("utf8");

      return email && email.includes("@") ? email : null;
    } catch {
      return null;
    }
  }

  function buildLink(email) {
    const url = new URL("/review/unsubscribe", base);
    url.searchParams.set("token", encryptEmail(email));
    return url.toString();
  }

  function register(app) {
    app.get("/review/unsubscribe", (req, res) => {
      const e = decryptEmail(req.query.token);

      if (!e) {
        return res.status(400).send("Invalid unsubscribe link.");
      }

      res.set("Cache-Control", "no-store");
      res.set("Referrer-Policy", "no-referrer");

      const action = buildLink(e).replace(/&/g, "&amp;");

      res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>SmellToImpress - Unsubscribe</title>
        <body style="font-family:Arial;max-width:500px;margin:60px auto;padding:20px">
          <h2>SmellToImpress</h2>
          <p>Stop receiving review invitations?</p>
          <form method="POST" action="${action}">
            <button type="submit" style="padding:12px 24px">
              Unsubscribe
            </button>
          </form>
        </body>
        </html>
      `);
    });

    app.post("/review/unsubscribe", async (req, res) => {
      const e = decryptEmail(req.query.token);

      if (!e) {
        return res.status(400).send("Invalid unsubscribe link.");
      }

      try {
        await store.unsubscribe(e);
        res.set("Cache-Control", "no-store");
        res.send("You have been unsubscribed from SmellToImpress review invitations.");
      } catch {
        res.status(500).send("Please try again later.");
      }
    });
  }

  return { buildLink, verify, decryptEmail, register };
}

module.exports = { createReviewUnsubscribe };
