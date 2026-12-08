"use strict";

const templates = {
  en: [
    "How was your experience with SmellToImpress?",
    "We would welcome your honest feedback about your experience with SmellToImpress.",
    "Write a review",
    "Unsubscribe from review invitations"
  ],
  fr: [
    "Votre experience avec SmellToImpress",
    "Nous aimerions connaitre votre avis sincere sur votre experience avec SmellToImpress.",
    "Donner votre avis",
    "Se desabonner des invitations"
  ],
  de: [
    "Ihre Erfahrung mit SmellToImpress",
    "Wir freuen uns ueber Ihre ehrliche Meinung zu Ihrer Erfahrung mit SmellToImpress.",
    "Bewertung schreiben",
    "Von Bewertungseinladungen abmelden"
  ],
  es: [
    "Tu experiencia con SmellToImpress",
    "Nos gustaria conocer tu opinion sincera sobre tu experiencia con SmellToImpress.",
    "Escribir una opinion",
    "Cancelar las invitaciones"
  ],
  it: [
    "La tua esperienza con SmellToImpress",
    "Ci piacerebbe conoscere la tua opinione sincera sulla tua esperienza con SmellToImpress.",
    "Scrivi una recensione",
    "Annulla le iscrizioni agli inviti"
  ],
  nl: [
    "Uw ervaring met SmellToImpress",
    "Wij horen graag uw eerlijke mening over uw ervaring met SmellToImpress.",
    "Schrijf een review",
    "Afmelden voor reviewuitnodigingen"
  ],
  sv: [
    "Din upplevelse med SmellToImpress",
    "Vi vill garna hora din arliga asikt om din upplevelse med SmellToImpress.",
    "Skriv ett omdome",
    "Avsluta recensionsinbjudningar"
  ],
  da: [
    "Din oplevelse med SmellToImpress",
    "Vi vil gerne hore din aerlige mening om din oplevelse med SmellToImpress.",
    "Skriv en anmeldelse",
    "Afmeld anmeldelsesinvitationer"
  ],
  fi: [
    "Kokemuksesi SmellToImpressista",
    "Haluaisimme kuulla rehellisen mielipiteesi kokemuksestasi SmellToImpressista.",
    "Kirjoita arvostelu",
    "Peru arvostelukutsut"
  ],
  nb: [
    "Din opplevelse med SmellToImpress",
    "Vi vil gjerne hore din aerlige mening om din opplevelse med SmellToImpress.",
    "Skriv en anmeldelse",
    "Meld deg av anmeldelsesinvitasjoner"
  ],
  pt: [
    "A sua experiencia com SmellToImpress",
    "Gostariamos de conhecer a sua opiniao sincera sobre a sua experiencia com SmellToImpress.",
    "Escrever uma avaliacao",
    "Cancelar convites para avaliacoes"
  ],
  cs: [
    "Vase zkusenost se SmellToImpress",
    "Radi bychom znali Vas uprimny nazor na Vasi zkusenost se SmellToImpress.",
    "Napsat recenzi",
    "Odhlasit pozvanky k recenzim"
  ],
  sk: [
    "Vasa skusenost so SmellToImpress",
    "Radi by sme poznali Vas uprimny nazor na Vasu skusenost so SmellToImpress.",
    "Napisat recenziu",
    "Odhlasit pozvanky na recenzie"
  ],
  pl: [
    "Twoje doswiadczenie ze SmellToImpress",
    "Chcielibysmy poznac Twoja szczera opinie o doswiadczeniu ze SmellToImpress.",
    "Napisz opinie",
    "Zrezygnuj z zaproszen"
  ]
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function safeUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "https:") {
    throw new Error("HTTPS link required");
  }
  return escapeHtml(url.toString());
}

function buildReviewEmail({
  locale,
  reviewUrl,
  unsubscribeUrl
}) {
  const language = String(locale || "en")
    .toLowerCase()
    .split(/[-_]/)[0];

  const selected = templates[language] ? language : "en";

  const [subject, message, button, unsubscribe] =
    templates[selected];

  const review = safeUrl(reviewUrl);
  const unsub = safeUrl(unsubscribeUrl);

  const html = `
  <!DOCTYPE html>
  <html lang="${selected}">
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <body style="margin:0;background:#f5f5f5;font-family:Arial,sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center" style="padding:24px 12px">
          <table role="presentation" width="100%" style="max-width:560px;background:#ffffff">
            <tr>
              <td style="padding:32px;text-align:center">
                <h1 style="font-size:25px;color:#222">
                  SmellToImpress
                </h1>
                <p style="font-size:16px;line-height:1.7;color:#333">
                  ${escapeHtml(message)}
                </p>
                <p style="margin:32px 0">
                  <a href="${review}" style="display:inline-block;background:#222;color:#fff;padding:15px 28px;text-decoration:none;border-radius:5px">
                    ${escapeHtml(button)}
                  </a>
                </p>
                <p style="font-size:14px;color:#666">
                  Trustpilot
                </p>
                <hr style="border:0;border-top:1px solid #ddd;margin:30px 0">
                <a href="${unsub}" style="font-size:12px;color:#666">
                  ${escapeHtml(unsubscribe)}
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;

  return {
    subject,
    html,
    text: `${message}\n\n${button}: ${reviewUrl}\n\n${unsubscribe}: ${unsubscribeUrl}`,
    locale: selected
  };
}

module.exports = { buildReviewEmail, templates };
