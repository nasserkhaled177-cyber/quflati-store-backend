// القاعدة الرئيسية - الدول والعملات - كل التطبيق يسحب من هنا
const COUNTRIES = {
  YE: { code: "YE", name: "اليمن", currencyCode: "YER", currencySymbol: "ر.ي", cities: ["عدن", "صنعاء", "تعز", "المكلا", "الحديدة"] },
  SA: { code: "SA", name: "السعودية", currencyCode: "SAR", currencySymbol: "ر.س", cities: ["الرياض", "جدة", "مكة", "المدينة", "الدمام"] },
  AE: { code: "AE", name: "الإمارات", currencyCode: "AED", currencySymbol: "د.إ", cities: ["دبي", "أبوظبي", "الشارقة", "عجمان"] },
  EG: { code: "EG", name: "مصر", currencyCode: "EGP", currencySymbol: "ج.م", cities: ["القاهرة", "الجيزة", "الإسكندرية"] },
  JO: { code: "JO", name: "الأردن", currencyCode: "JOD", currencySymbol: "د.أ", cities: ["عمان", "إربد", "الزرقاء"] },
};

function getCountry(countryCode) {
  return COUNTRIES[countryCode] || COUNTRIES["YE"];
}

function getCurrency(countryCode) {
  const c = getCountry(countryCode);
  return { currencyCode: c.currencyCode, currencySymbol: c.currencySymbol };
}

module.exports = { COUNTRIES, getCountry, getCurrency };
