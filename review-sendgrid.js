"use strict";

const sgMail = require("@sendgrid/mail");

async function sendReviewEmail({
  to,
  subject,
  html,
  text
}) {
  if (process.env.REVIEW_ENABLED !== "true" ||
      process.env.REVIEW_DRY_RUN !== "false" ||
      process.env.REVIEW_LIVE_APPROVED !== "true") {
    throw new Error("Review email sending is locked");
  }

  if (!process.env.SENDGRID_API_KEY) {
    throw new Error("Missing SendGrid API key");
  }

  sgMail.setApiKey(process.env.SENDGRID_API_KEY);

  const [response] = await sgMail.send({
    to,
    from: {
      email: "info@smelltoimpress.com",
      name: "SmellToImpress"
    },
    subject,
    html,
    text,
    categories: ["review-invitation"],
    trackingSettings: {
      clickTracking: {
        enable: false,
        enableText: false
      },
      openTracking: {
        enable: false
      }
    }
  });

  if (response.statusCode !== 202) {
    throw new Error("Unexpected SendGrid response");
  }

  return { accepted: true };
}

module.exports = { sendReviewEmail };
