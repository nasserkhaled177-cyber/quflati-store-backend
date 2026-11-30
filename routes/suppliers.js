const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const COUNTRIES = {
  'اليمن': { code: 'YE', phoneCode: '+967', currency: 'YER', currencyName: 'ريال يمني' },
  'السعودية': { code: 'SA', phoneCode: '+966', currency: 'SAR', currencyName: 'ريال سعودي' },
  'الإمارات': { code: 'AE', phoneCode: '+971', currency: 'AED', currencyName: 'درهم' },
  'مصر': { code: 'EG', phoneCode: '+20', currency: 'EGP', currencyName: 'جنيه' },
  'الأردن': { code: 'JO', phoneCode: '+962', currency: 'JOD', currencyName: 'دينار' },
  'الكويت': { code: 'KW', phoneCode: '+965', currency: 'KWD', currencyName: 'دينار' },
  'قطر': { code: 'QA', phoneCode: '+974', currency: 'QAR', currencyName: 'ريال قطري' },
  'البحرين': { code: 'BH', phoneCode: '+973', currency: 'BHD', currencyName: 'دينار' },
  'عمان': { code: 'OM', phoneCode: '+968', currency: 'OMR', currencyName: 'ريال عماني' },
};

function getInfo(country, countryCode) {
  if (country && COUNTRIES[country]) return COUNTRIES[country];
  if (countryCode) {
    const f = Object.values(COUNTRIES).find(c => c.code === countryCode);
    if (f) return f;
  }
  return COUNTRIES['اليمن'];
}
function cleanPhone(phone, info) {
  let p = String(phone || '').trim().replace(/\s/g, '').replace(/^\+/, '');
  const d = info.phoneCode.replace('+', '');
  if (p.startsWith(d)) p = p.slice(d.length);
  if (p.startsWith('0')) p = p.slice(1);
  return p;
}
function withInfo(s) {
  if (!s) return s;
  const info = getInfo(s.country, s.countryCode);
  return { ...s, phoneCode: s.phoneCode || info.phoneCode, currency: s.currency || info.currency, currencyName: info.currencyName };
}

// 1. الأدمن يضيف مورد - جوال بدون كود
router.post('/', async (req, res) => {
  try {
    const { name, phone, password, city, country, countryCode, province } = req.body
    if(!name || !phone || !password) return res.status(400).json({ error: "الاسم والجوال وكلمة السر مطلوبة" })
    const info = getInfo(country, countryCode);
    const clean = cleanPhone(phone, info);
    // نحفظ بس الحقول الموجودة في الداتا الحالية، عشان ما نحتاج push
    const created = await prisma.supplier.create({
      data: { name, phone: clean, password, city: city || "", country: country || "اليمن", countryCode: info.code, province: province || city || "", status: "نشط" }
    })
    const { password: _, ...safe } = created
    res.json(withInfo(safe))
  } catch(e) {
    if(e.code === 'P2002') return res.status(400).json({ error: "الجوال هذا مسجل من قبل" })
    res.status(500).json({ error: e.message })
  }
})

// 2. الأدمن يعرض كل الموردين
router.get('/', async (req, res) => {
  try {
    const list = await prisma.supplier.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, name: true, phone: true, city: true, country: true, countryCode: true, province: true, status: true, createdAt: true } })
    res.json(list.map(withInfo))
  } catch(e) { res.status(500).json({ error: e.message }) }
})

// 3. المورد يسجل دخول
router.post('/login', async (req, res) => {
  let { phone, password, country, countryCode } = req.body
  const info = getInfo(country, countryCode);
  const clean = cleanPhone(phone, info);
  const candidates = [...new Set([clean, '0' + clean, info.phoneCode.replace('+','') + clean, String(phone).trim()])];
  let supplier = null;
  for (const p of candidates) {
    supplier = await prisma.supplier.findUnique({ where: { phone: p } });
    if (supplier) break;
  }
  if(!supplier || supplier.password !== password) return res.status(401).json({ error: "جوال أو كلمة سر غلط" })
  const token = "sup_" + supplier.id + "_" + Date.now()
  await prisma.supplier.update({ where: { id: supplier.id }, data: { token } })
  const sInfo = getInfo(supplier.country, supplier.countryCode);
  res.json({ token, supplier: { id: supplier.id, name: supplier.name, phone: supplier.phone, phoneCode: sInfo.phoneCode, city: supplier.city, country: supplier.country, countryCode: supplier.countryCode || sInfo.code, currency: sInfo.currency, currencyName: sInfo.currencyName, province: supplier.province } })
})

// 4. المورد يشوف بروفايله
router.get('/me', async (req, res) => {
  const token = (req.headers.authorization || "").replace("Bearer ", "")
  if(!token) return res.status(401).json({ error: "مافي توكن" })
  const supplier = await prisma.supplier.findFirst({ where: { token } })
  if(!supplier) return res.status(401).json({ error: "توكن غلط" })
  const { password: _p, token: _t, ...safeMe } = supplier
  res.json(withInfo(safeMe))
})

// المورد يعدل اسمه وصورته فقط
router.put('/:id/profile', async (req,res)=>{
  try{
    const {name, avatar} = req.body;
    const up = await prisma.supplier.update({ where:{id:req.params.id}, data:{ ...(name?{name}:{}), ...(avatar!==undefined?{avatar}:{}) }});
    const {password:_, ...safe} = up;
    res.json({supplier: withInfo(safe)});
  }catch(e){ res.status(500).json({error:e.message}) }
});

// الادمن يجمد / يفعل - يخفي / يظهر منتجاته
router.put('/:id/status', async (req,res)=>{
  try{
    const {status} = req.body;
    const up = await prisma.supplier.update({ where:{id:req.params.id}, data:{ status }});
    if(status==='مجمد') await prisma.product.updateMany({ where:{supplierId:req.params.id}, data:{ isActive:false }});
    if(status==='نشط') await prisma.product.updateMany({ where:{supplierId:req.params.id}, data:{ isActive:true }});
    res.json({supplier: withInfo(up)});
  }catch(e){ res.status(500).json({error:e.message}) }
});

// --- FIX: الأدمن يطلب POST، والباكند كان عنده PUT بس ---
router.post('/:id/status', async (req,res)=>{
  try{
    let {status} = req.body||{};
    // الأدمن ممكن يرسل blocked/active، نحولها لنشط/مجمد
    if(status==='blocked'||status==='inactive'||status==='suspended') status='مجمد';
    if(status==='active'||status==='approved') status='نشط';
    const up = await prisma.supplier.update({ where:{id:req.params.id}, data:{ status }});
    if(status==='مجمد') await prisma.product.updateMany({ where:{supplierId:req.params.id}, data:{ isActive:false }});
    if(status==='نشط') await prisma.product.updateMany({ where:{supplierId:req.params.id}, data:{ isActive:true }});
    res.json({supplier: withInfo(up)});
  }catch(e){ res.status(500).json({error:e.message}) }
});

// --- FIX: كشف حساب المورد ---


async function getAccount(supplierId){
  const supplier = await prisma.supplier.findUnique({ where:{ id:supplierId }});
  if(!supplier) return null;
  const products = await prisma.product.findMany({ where:{ supplierId }, orderBy:{ createdAt:'desc' } }).catch(()=>[]);
  const orders = await prisma.order.findMany({ where:{ supplierId }, orderBy:{ createdAt:'desc' } }).catch(()=>[]);
  const ledger = await prisma.supplierLedger.findMany({ where:{ supplierId }, orderBy:{ createdAt:'desc' } }).catch(()=>[]);
  const totalSales = orders.reduce((s,o)=> s + (o.total||0), 0);
  const totalCommission = ledger.reduce((s,l)=> s + (l.commission||0), 0);
  const totalVat = ledger.reduce((s,l)=> s + (l.vat||0), 0);
  const totalNet = ledger.reduce((s,l)=> s + (l.net||0), 0);
  const stockValue = products.reduce((s,pr)=> s + ((pr.price||0)*(pr.stock||0)), 0);
  const byStatus = {};
  for(const o of orders) byStatus[o.status||'PENDING'] = (byStatus[o.status||'PENDING']||0)+1;
  const lowStock = products.filter(pr=>(pr.stock||0)<=5);
  const { password:_, token:__, ...safe } = supplier;
  return {
    supplier: withInfo(safe),
    // نفس شكل لوحة المورد
    dashboard: {
      productsCount: products.length,
      ordersCount: orders.length,
      totalSales, totalCommission, totalVat, totalNet,
      stockValue, byStatus,
      activeProducts: products.filter(x=>x.isActive).length,
      deletedProducts: products.filter(x=>x.isDeleted).length,
    },
    stats:{ productsCount: products.length, ordersCount: orders.length, totalSales },
    products, orders, ledger, lowStock
  };
}

router.get('/:id/account', async (req,res)=>{
  try{ const a = await getAccount(req.params.id); if(!a) return res.status(404).json({error:'supplier not found'}); res.json(a); }
  catch(e){ res.status(500).json({error:e.message}) }
});
router.get('/:id/statement', async (req,res)=>{
  try{ const a = await getAccount(req.params.id); if(!a) return res.status(404).json({error:'supplier not found'}); res.json(a); }
  catch(e){ res.status(500).json({error:e.message}) }
});

module.exports = router;
