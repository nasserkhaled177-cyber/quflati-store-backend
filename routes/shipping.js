const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@【entity-prisma¦canonical_name=prisma】/client');
const 【entity-prisma¦canonical_name=prisma】 = new PrismaClient();
const { getCountry } = require('../src/config/countries');

// GET /api/shipping-rates - للأدمن يشوف الجدول
router.get('/', async (req, res) => {
  try {
    const rates = await prisma.shippingRate.findMany({ orderBy: { createdAt: 'asc' } });
    res.json(rates);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/shipping-rates - الأدمن يضيف أو يعدل سعر
// body: { fromCountry, fromCity, toCountry, toCity, type, shippingFee, extraPercent }
router.post('/', async (req, res) => {
  try {
    const { fromCountry, fromCity, toCountry, toCity, type, shippingFee, extraPercent } = req.body;
    if (!fromCountry || !toCountry || !type) return res.status(400).json({ error: 'الدولة ومن ونوع الشحن مطلوبة' });
    const cur = getCountry(fromCountry || 'YE');
    const rate = await prisma.shippingRate.upsert({
      where: { fromCountry_fromCity_toCountry_toCity_type: { fromCountry, fromCity: fromCity || '', toCountry, toCity: toCity || '', type } },
      update: { shippingFee: Number(shippingFee || 0), extraPercent: Number(extraPercent || 0), currencyCode: cur.currencyCode, currencySymbol: cur.currencySymbol, isActive: true },
      create: { fromCountry, fromCity: fromCity || '', toCountry, toCity: toCity || '', type, shippingFee: Number(shippingFee || 0), extraPercent: Number(extraPercent || 0), currencyCode: cur.currencyCode, currencySymbol: cur.currencySymbol, isActive: true },
    });
    res.json(rate);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/shipping-rates/calc - يحسب الشحن لطلب، بدون ما ينشئ طلب
// body: { fromCountry, fromCity, toCountry, toCity, gross }
router.post('/calc', async (req, res) => {
  try {
    const { fromCountry, fromCity, toCountry, toCity, gross } = req.body;
    let type = 'DIFF_COUNTRY';
    if (fromCountry === toCountry && fromCity === toCity) type = 'SAME_CITY';
    else if (fromCountry === toCountry) type = 'SAME_COUNTRY';

    let rate = await prisma.shippingRate.findFirst({ where: { fromCountry, fromCity: fromCity || '', toCountry, toCity: toCity || '', type, isActive: true } });
    if (!rate) rate = await prisma.shippingRate.findFirst({ where: { fromCountry, toCountry, type, isActive: true } });
    if (!rate) rate = await prisma.shippingRate.findFirst({ where: { type, isActive: true } });

    const g = Number(gross || 0);
    const shippingFee = Number(rate?.shippingFee || 0);
    const extra = g * (Number(rate?.extraPercent || 0) / 100);
    res.json({ type, shippingFee, extraPercent: Number(rate?.extraPercent || 0), extra, currencySymbol: rate?.currencySymbol || '', totalExtra: shippingFee + extra });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
