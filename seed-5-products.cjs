// Seeds 5 new PDF worksheet products into LINGAUX marketplace (Supabase REST).
// Gallery (image sections) and filePath/fileName (delivery file) left EMPTY per instruction —
// admin uploads those later via /admin/store.
const SUPABASE_URL = 'https://eeucibagtlkpgfbjmbgw.supabase.co';
const SERVICE_KEY = 'sb_secret_1is0-VO4REvAbw3CbesqqQ_EkToE1dl';

const now = new Date().toISOString();
function cuid() {
  const a = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const t = Date.now().toString(36);
  const r = Array.from({ length: 20 }, () => a[Math.floor(Math.random() * 36)]).join('');
  return 'cmu' + t + r.slice(0, 25 - t.length - 3);
}

const products = [
  {
    id: cuid(),
    createdAt: now,
    updatedAt: now,
    slug: 'kidlytical-worksheet-bundle-384',
    name: 'Kidlytical Early Learning Worksheet Bundle — 384 Pages',
    shortDesc: '384-page early learning worksheet bundle for kids ages 3-7.',
    fullDesc: '384 printable early learning worksheets for kids ages 3-7. A mixed bundle of preschool basics, tracing, and activity sheets for homeschooling, preschool, and kindergarten prep. A4 printable PDF format.',
    category: 'Preschool Basics',
    subcategory: 'Early Learning',
    image: '',
    gallery: '[]',
    filePath: '',
    fileName: '',
    description: '384-page early learning worksheet bundle for kids ages 3-7.',
    price: 24900,
    currency: 'INR',
    isActive: true,
    regularPrice: 34900,
    salePrice: 24900,
    format: 'PDF',
    whatsIncluded: '384 printable PDF worksheets\nPreschool basics, tracing & activity pages\nAges 3-7\nA4 printable format\nInstant PDF download\nPrint unlimited times',
    targetAudience: 'Parents, preschool teachers, homeschoolers with kids ages 3-7',
    benefits: 'Mixed variety keeps early learners engaged\nCovers core early-learning skills\nPrint as many copies as needed\nBuy once, use forever — no subscription',
    requirements: 'PDF reader, printer',
    license: 'Personal use only — print for your household/classroom',
    ctaType: 'buy',
    ctaLabel: 'Buy Worksheet Bundle',
    urgencyNote: 'Introductory price — limited time',
    socialProofNote: 'Loved by parents and preschool teachers',
    guaranteeNote: 'Broken file? Fixed or replaced within 12 hours',
    seoTitle: '384-Page Kids Worksheet Bundle - Preschool Printables PDF',
    seoDescription: '384 printable early learning worksheets for kids ages 3-7. Preschool basics, tracing & activities. Instant PDF download.',
    status: 'published',
    featured: false,
  },
  {
    id: cuid(),
    createdAt: now,
    updatedAt: now,
    slug: 'alphabet-writing-practice-1300',
    name: '1300+ Alphabet Worksheets Bundle — A to Z Writing Practice',
    shortDesc: '1300+ printable alphabet worksheets A-Z with tracing and writing practice.',
    fullDesc: '1300+ alphabet worksheets covering every letter A to Z. Alphabet tracing practice, letter writing, letter recognition, and phonics activities. A4 printable PDF — 1379 pages.',
    category: 'Alphabet & Phonics',
    subcategory: 'Alphabet & Letters',
    image: '',
    gallery: '[]',
    filePath: '',
    fileName: '',
    description: '1300+ printable alphabet worksheets A-Z with tracing and writing practice.',
    price: 44900,
    currency: 'INR',
    isActive: true,
    regularPrice: 59900,
    salePrice: 44900,
    format: 'PDF',
    whatsIncluded: '1300+ alphabet worksheets A-Z\nAlphabet tracing practice sheets\nLetter writing & recognition activities\nPhonics activities\nA4 printable PDF — 1379 pages\nInstant PDF download',
    targetAudience: 'Parents, preschool & kindergarten teachers, homeschoolers',
    benefits: 'Complete A-Z coverage in one bundle\nBuilds letter recognition and handwriting\nPrint unlimited copies for practice\nBuy once, own forever',
    requirements: 'PDF reader, printer',
    license: 'Personal use only — print for your household/classroom',
    ctaType: 'buy',
    ctaLabel: 'Buy Alphabet Worksheets',
    urgencyNote: 'Over 1300 pages at launch price',
    socialProofNote: 'Thousands of alphabet pages ready to print',
    guaranteeNote: 'Broken file? Fixed or replaced within 12 hours',
    seoTitle: '1300+ Alphabet Worksheets for Kids - A-Z Tracing Practice PDF',
    seoDescription: '1300+ printable alphabet worksheets A-Z with tracing and writing practice. A4 printable PDF for preschoolers.',
    status: 'published',
    featured: false,
  },
  {
    id: cuid(),
    createdAt: now,
    updatedAt: now,
    slug: 'cut-glue-worksheets-1000',
    name: 'Cut & Glue Worksheets Bundle — 1000+ Fine Motor Activities',
    shortDesc: '1000+ cut and glue worksheets to build fine motor skills for kids.',
    fullDesc: '1000+ cut and glue activity worksheets for kids. Build fine motor skills, hand-eye coordination, and scissor practice with cut-and-paste exercises. A4 printable PDF — 1157 pages.',
    category: 'Cutting, Matching & Fine Motor',
    subcategory: 'Fine Motor',
    image: '',
    gallery: '[]',
    filePath: '',
    fileName: '',
    description: '1000+ cut and glue worksheets to build fine motor skills for kids.',
    price: 34900,
    currency: 'INR',
    isActive: true,
    regularPrice: 49900,
    salePrice: 34900,
    format: 'PDF',
    whatsIncluded: '1000+ cut and glue worksheets\nFine motor & scissor practice\nCut-and-paste activities\nA4 printable PDF — 1157 pages\nInstant PDF download',
    targetAudience: 'Parents, preschool teachers, occupational therapy, homeschoolers',
    benefits: 'Builds hand-eye coordination\nDevelops scissor skills and fine motor control\nPrint unlimited copies\nNo subscription — buy once',
    requirements: 'PDF reader, printer, scissors, glue',
    license: 'Personal use only — print for your household/classroom',
    ctaType: 'buy',
    ctaLabel: 'Buy Cut & Glue Worksheets',
    urgencyNote: '1157 pages at intro price',
    socialProofNote: 'Popular fine motor bundle for early learners',
    guaranteeNote: 'Broken file? Fixed or replaced within 12 hours',
    seoTitle: 'Cut and Glue Worksheets for Kids - 1000+ Fine Motor Activities PDF',
    seoDescription: '1000+ cut and glue worksheets for kids to build fine motor skills. A4 printable PDF bundle with instant download.',
    status: 'published',
    featured: false,
  },
  {
    id: cuid(),
    createdAt: now,
    updatedAt: now,
    slug: 'drawing-coloring-worksheets-500',
    name: '500+ Drawing & Coloring Worksheets Bundle',
    shortDesc: '500+ drawing and coloring worksheets — color by number, connect dots, trace and color.',
    fullDesc: '500+ drawing worksheets for kids: color by number, connect the dots, copy the picture, dot coloring, finish the picture, imagination coloring, learn to draw, line art, trace and color. A4 printable PDF — 512 pages.',
    category: 'Colors, Shapes & Patterns',
    subcategory: 'Drawing & Coloring',
    image: '',
    gallery: '[]',
    filePath: '',
    fileName: '',
    description: '500+ drawing and coloring worksheets — color by number, connect dots, trace and color.',
    price: 24900,
    currency: 'INR',
    isActive: true,
    regularPrice: 34900,
    salePrice: 24900,
    format: 'PDF',
    whatsIncluded: '500+ drawing & coloring worksheets\nColor by Number, Connect the Dots, Trace and Color\nFinish the Picture, Imagination Coloring\nA4 printable PDF — 512 pages\nInstant PDF download',
    targetAudience: 'Parents, art teachers, homeschoolers, kids ages 4-10',
    benefits: 'Sparks creativity and imagination\nBuilds pencil control and color sense\nPrint unlimited copies\nOne payment, lifetime access',
    requirements: 'PDF reader, printer, crayons or colored pencils',
    license: 'Personal use only — print for your household/classroom',
    ctaType: 'buy',
    ctaLabel: 'Buy Drawing Worksheets',
    urgencyNote: '500+ activities at intro price',
    socialProofNote: 'Hundreds of coloring and drawing pages',
    guaranteeNote: 'Broken file? Fixed or replaced within 12 hours',
    seoTitle: '500+ Drawing & Coloring Worksheets for Kids - Color by Number PDF',
    seoDescription: '500+ printable drawing worksheets — color by number, connect dots, trace and color, finish the picture. Instant PDF download.',
    status: 'published',
    featured: false,
  },
  {
    id: cuid(),
    createdAt: now,
    updatedAt: now,
    slug: 'word-search-worksheets-300',
    name: '300+ Word Search Worksheets Bundle for Kids',
    shortDesc: '300+ printable word search worksheets to build vocabulary and spelling.',
    fullDesc: '300+ word search worksheets for kids to build vocabulary, spelling, and word recognition. Fun themed word finds in A4 printable PDF format — 318 pages.',
    category: 'Reading & Sight Words',
    subcategory: 'Vocabulary',
    image: '',
    gallery: '[]',
    filePath: '',
    fileName: '',
    description: '300+ printable word search worksheets to build vocabulary and spelling.',
    price: 19900,
    currency: 'INR',
    isActive: true,
    regularPrice: 29900,
    salePrice: 19900,
    format: 'PDF',
    whatsIncluded: '300+ word search worksheets\nVocabulary & spelling activities\nThemed word finds\nA4 printable PDF — 318 pages\nInstant PDF download',
    targetAudience: 'Parents, elementary teachers, homeschoolers, kids ages 6-10',
    benefits: 'Builds vocabulary and spelling skills\nImproves word recognition and focus\nPrint unlimited copies\nBuy once, own forever',
    requirements: 'PDF reader, printer, pencil',
    license: 'Personal use only — print for your household/classroom',
    ctaType: 'buy',
    ctaLabel: 'Buy Word Search Worksheets',
    urgencyNote: '300+ word finds at launch price',
    socialProofNote: 'Vocabulary-building fun for early readers',
    guaranteeNote: 'Broken file? Fixed or replaced within 12 hours',
    seoTitle: '300+ Word Search Worksheets for Kids - Vocabulary Printable PDF',
    seoDescription: '300+ printable word search worksheets for kids to build vocabulary and spelling. Instant PDF download.',
    status: 'published',
    featured: false,
  },
];

async function main() {
  const headers = {
    apikey: SERVICE_KEY,
    Authorization: `Bearer ${SERVICE_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };

  // Micro-niche categories (idempotent — duplicates ignored)
  const niches = [
    'Preschool Basics',
    'Alphabet & Phonics',
    'Numbers & Counting',
    'Handwriting & Tracing',
    'Math Practice',
    'Reading & Sight Words',
    'Colors, Shapes & Patterns',
    'Cutting, Matching & Fine Motor',
    'Seasonal & Holiday Activities',
    'Learning Platform',
  ];
  for (const name of niches) {
    const body = { id: cuid(), name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''), createdAt: now, updatedAt: now };
    const res = await fetch(`${SUPABASE_URL}/rest/v1/Category`, { method: 'POST', headers, body: JSON.stringify(body) });
    if (res.ok) console.log('Category added:', name);
    else {
      const t = await res.text();
      if (t.includes('duplicate key')) console.log('Category exists:', name);
      else console.log('Category failed:', name, res.status, t.slice(0, 120));
    }
  }

  for (const p of products) {
    const patch = await fetch(`${SUPABASE_URL}/rest/v1/Product?slug=eq.${encodeURIComponent(p.slug)}`, {
      method: 'PATCH', headers, body: JSON.stringify(p),
    });
    let count = 0;
    try { count = (await patch.json()).length; } catch {}
    if (count === 0) {
      const post = await fetch(`${SUPABASE_URL}/rest/v1/Product`, {
        method: 'POST', headers, body: JSON.stringify(p),
      });
      const text = await post.text();
      console.log('Inserted', p.slug, 'status', post.status, text.slice(0, 150));
    } else {
      console.log('Updated', p.slug, 'rows', count);
    }
  }

  const list = await fetch(`${SUPABASE_URL}/rest/v1/Product?select=slug,name,category,regularPrice,salePrice,status,gallery,filePath`, { headers });
  const data = await list.json();
  console.log('\nCatalog now has', data.length, 'product(s):');
  for (const d of data) console.log(' -', d.slug, '|', d.name, '|', d.category, '| ₹' + d.regularPrice + '/₹' + d.salePrice, '|', d.status, '| gallery:', d.gallery, '| file:', d.filePath);
}

main().catch((e) => { console.error(e); process.exit(1); });
