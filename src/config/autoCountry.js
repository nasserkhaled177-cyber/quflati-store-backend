// يحدد دولة العميل تلقائيا - بدون ما يختار
// الأولوية: 1- countryCode المرسل من التلفون 2- هيدر Cloudflare 3- لغة الجهاز 4- YE
function detectCountry(req, fallback='YE'){
  // من الفرونت - التلفون يرسلها تلقائيا من Intl / navigator.language
  if(req.body?.countryCode) return String(req.body.countryCode).toUpperCase();
  if(req.query?.countryCode) return String(req.query.countryCode).toUpperCase();
  if(req.headers['x-country-code']) return String(req.headers['x-country-code']).toUpperCase();
  // Cloudflare / Render يرسلون دولة IP
  if(req.headers['cf-ipcountry']) return String(req.headers['cf-ipcountry']).toUpperCase();
  // لغة الجهاز: ar-YE -> YE ، ar-SA -> SA
  const lang = req.headers['accept-language'] || '';
  const m = lang.match(/-([A-Z]{2})/);
  if(m) return m[1].toUpperCase();
  return fallback;
}
module.exports = { detectCountry };
