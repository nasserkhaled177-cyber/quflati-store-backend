// القاعدة الرئيسية - نسخة الباكند - CommonJS بدون localStorage
const COUNTRIES = {
  YE: { code: "YE", name: "اليمن", currencyCode: "YER", currencySymbol: "ر.ي", taxRate: 0, commissionRate: 0.05, cities: ["عدن", "صنعاء", "تعز", "المكلا", "الحديدة"] },
  SA: { code: "SA", name: "السعودية", currencyCode: "SAR", currencySymbol: "ر.س", taxRate: 0.15, commissionRate: 0.05, cities: ["الرياض", "جدة", "مكة", "المدينة", "الدمام"] },
  AE: { code: "AE", name: "الإمارات", currencyCode: "AED", currencySymbol: "د.إ", taxRate: 0.05, commissionRate: 0.05, cities: ["دبي", "أبوظبي", "الشارقة", "عجمان"] },
  EG: { code: "EG", name: "مصر", currencyCode: "EGP", currencySymbol: "ج.م", taxRate: 0.14, commissionRate: 0.05, cities: ["القاهرة", "الجيزة", "الإسكندرية"] },
  JO: { code: "JO", name: "الأردن", currencyCode: "JOD", currencySymbol: "د.أ", taxRate: 0.16, commissionRate: 0.05, cities: ["عمان", "إربد", "الزرقاء"] },
};
function getCountry(countryCode) { return COUNTRIES[countryCode] || COUNTRIES["YE"]; }
function getCurrency(countryCode) { const c = getCountry(countryCode); return { currencyCode: c.currencyCode, currencySymbol: c.currencySymbol }; }
module.exports = { COUNTRIES, getCountry, getCurrency };
