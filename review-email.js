"use strict";

const templates = {
  en: [
    "How was your experience with SmellToImpress?",
    "We would welcome your honest feedback about your experience with SmellToImpress.",
    "Write a review",
    "Unsubscribe from review invitations"
  ],
  fr: [
    "Votre expérience avec SmellToImpress",
    "Nous aimerions connaître votre avis sincère sur votre expérience avec SmellToImpress.",
    "Donner votre avis",
    "Se désabonner des invitations à donner un avis"
  ],
  de: [
    "Ihre Erfahrung mit SmellToImpress",
    "Wir freuen uns über Ihre ehrliche Meinung zu Ihrer Erfahrung mit SmellToImpress.",
    "Bewertung schreiben",
    "Von Bewertungseinladungen abmelden"
  ],
  es: [
    "Tu experiencia con SmellToImpress",
    "Nos gustaría conocer tu opinión sincera sobre tu experiencia con SmellToImpress.",
    "Escribir una opinión",
    "Cancelar las invitaciones a opinar"
  ],
  it: [
    "La tua esperienza con SmellToImpress",
    "Ci piacerebbe conoscere la tua opinione sincera sulla tua esperienza con SmellToImpress.",
    "Scrivi una recensione",
    "Annulla gli inviti a lasciare recensioni"
  ],
  nl: [
    "Uw ervaring met SmellToImpress",
    "Wij horen graag uw eerlijke mening over uw ervaring met SmellToImpress.",
    "Schrijf een review",
    "Afmelden voor reviewuitnodigingen"
  ],
  sv: [
    "Din upplevelse med SmellToImpress",
    "Vi vill gärna höra din ärliga åsikt om din upplevelse med SmellToImpress.",
    "Skriv ett omdöme",
    "Avsluta recensionsinbjudningar"
  ],
  da: [
    "Din oplevelse med SmellToImpress",
    "Vi vil gerne høre din ærlige mening om din oplevelse med SmellToImpress.",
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
    "Vi vil gjerne høre din ærlige mening om din opplevelse med SmellToImpress.",
    "Skriv en anmeldelse",
    "Meld deg av anmeldelsesinvitasjoner"
  ],
  pt: [
    "A sua experiência com SmellToImpress",
    "Gostaríamos de conhecer a sua opinião sincera sobre a sua experiência com SmellToImpress.",
    "Escrever uma avaliação",
    "Cancelar convites para avaliações"
  ],
  cs: [
    "Vaše zkušenost se SmellToImpress",
    "Rádi bychom znali Váš upřímný názor na Vaši zkušenost se SmellToImpress.",
    "Napsat recenzi",
    "Odhlásit pozvánky k recenzím"
  ],
  sk: [
    "Vaša skúsenosť so SmellToImpress",
    "Radi by sme poznali Váš úprimný názor na Vašu skúsenosť so SmellToImpress.",
    "Napísať recenziu",
    "Odhlásiť pozvánky na recenzie"
  ],
  pl: [
    "Twoje doświadczenie ze SmellToImpress",
    "Chcielibyśmy poznać Twoją szczerą opinię o doświadczeniu ze SmellToImpress.",
    "Napisz opinię",
    "Zrezygnuj z zaproszeń do wystawienia opinii"
  ],
  hu: [
    "Tapasztalata a SmellToImpress webáruházzal",
    "Szeretnénk megismerni őszinte véleményét a SmellToImpress webáruházzal kapcsolatos tapasztalatairól.",
    "Értékelés írása",
    "Leiratkozás az értékelési meghívókról"
  ],
  ro: [
    "Experiența dumneavoastră cu SmellToImpress",
    "Ne-ar plăcea să aflăm opinia dumneavoastră sinceră despre experiența cu SmellToImpress.",
    "Scrieți o recenzie",
    "Dezabonare de la invitațiile pentru recenzii"
  ],
  el: [
    "Η εμπειρία σας με το SmellToImpress",
    "Θα θέλαμε να μάθουμε την ειλικρινή γνώμη σας για την εμπειρία σας με το SmellToImpress.",
    "Γράψτε μια αξιολόγηση",
    "Κατάργηση εγγραφής από προσκλήσεις αξιολόγησης"
  ],
  bg: [
    "Вашият опит със SmellToImpress",
    "Бихме искали да научим Вашето искрено мнение за опита Ви със SmellToImpress.",
    "Напишете отзив",
    "Отписване от покани за отзиви"
  ],
  sl: [
    "Vaša izkušnja s SmellToImpress",
    "Veseli bomo vašega iskrenega mnenja o izkušnji s SmellToImpress.",
    "Napišite oceno",
    "Odjava od povabil k ocenjevanju"
  ],
  hr: [
    "Vaše iskustvo sa SmellToImpress",
    "Željeli bismo čuti vaše iskreno mišljenje o iskustvu sa SmellToImpress.",
    "Napišite recenziju",
    "Odjava od poziva za recenzije"
  ],
  lt: [
    "Jūsų patirtis su SmellToImpress",
    "Norėtume išgirsti nuoširdžią jūsų nuomonę apie patirtį su SmellToImpress.",
    "Parašyti atsiliepimą",
    "Atsisakyti kvietimų palikti atsiliepimus"
  ],
  lv: [
    "Jūsu pieredze ar SmellToImpress",
    "Mēs vēlētos uzzināt jūsu godīgo viedokli par pieredzi ar SmellToImpress.",
    "Rakstīt atsauksmi",
    "Atteikties no atsauksmju uzaicinājumiem"
  ],
  et: [
    "Teie kogemus SmellToImpressiga",
    "Soovime kuulda teie ausat arvamust oma kogemuse kohta SmellToImpressiga.",
    "Kirjuta arvustus",
    "Loobu arvustuste kutsetest"
  ],
  ja: [
    "SmellToImpressのご利用について",
    "SmellToImpressをご利用いただいた際の率直なご感想をお聞かせください。",
    "レビューを書く",
    "レビュー依頼メールの配信停止"
  ],
  ko: [
    "SmellToImpress 이용 경험",
    "SmellToImpress 이용 경험에 대한 솔직한 의견을 듣고 싶습니다.",
    "리뷰 작성하기",
    "리뷰 요청 이메일 수신 거부"
  ],
  zh: [
    "您在 SmellToImpress 的购物体验",
    "我们希望听到您对 SmellToImpress 购物体验的真实反馈。",
    "撰写评价",
    "取消订阅评价邀请"
  ],
  ar: [
    "تجربتك مع SmellToImpress",
    "نود معرفة رأيك الصادق حول تجربتك مع SmellToImpress.",
    "اكتب تقييمًا",
    "إلغاء الاشتراك في دعوات التقييم"
  ],
  he: [
    "החוויה שלך עם SmellToImpress",
    "נשמח לשמוע את דעתך הכנה על החוויה שלך עם SmellToImpress.",
    "כתיבת ביקורת",
    "ביטול הרשמה להזמנות לכתיבת ביקורות"
  ],
  tr: [
    "SmellToImpress deneyiminiz",
    "SmellToImpress deneyiminiz hakkındaki dürüst görüşlerinizi duymak isteriz.",
    "Değerlendirme yazın",
    "Değerlendirme davetlerinden çıkın"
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

  const selected = Object.hasOwn(templates, language) ? language : "en";

  const [subject, message, button, unsubscribe] =
    templates[selected];

  const review = safeUrl(reviewUrl);
  const unsub = safeUrl(unsubscribeUrl);

  const html = `
  <!DOCTYPE html>
  <html lang="${selected}" dir="${["ar","he"].includes(selected) ? "rtl" : "ltr"}">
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
