// Seeds products via Supabase REST API (service role) — no DB password needed.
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
    slug: 'lingaux-platform',
    name: 'LINGAUX — Public Speaking & Communication Academy',
    createdAt: now,
    updatedAt: now,
    description: 'AI-powered communication training: record, diagnose your #1 weakness, train it, measure real improvement.',
    price: 299900,
    currency: 'INR',
    isActive: true,
    shortDesc: 'The complete AI-powered speaking coach — record, get a Triple-Scan diagnosis, train your #1 weakness, and prove improvement.',
    fullDesc: 'LINGAUX is a personal training system for communication. Record yourself on any topic, get an AI Triple-Scan that names your single highest-impact weakness, train it with 42 structured lessons and daily drills, then re-record and measure exactly what changed. Includes the practice studio, games, streaks, coins, and progress proof. One payment — lifetime access, forever.',
    category: 'Learning Platform',
    subcategory: 'Communication',
    regularPrice: 499900,
    salePrice: 299900,
    format: 'Web App',
    whatsIncluded: 'Unlimited recordings with AI Triple-Scan diagnosis\n42-lesson structured Academy\nDaily practice drills & speaking games\nProgress proof & score cards\nStreaks, coins & leaderboards\nLifetime access — all future updates included',
    targetAudience: 'Professionals preparing for interviews & promotions\nStudents building confidence early\nCreators who speak on camera\nAnyone who freezes in meetings or on stage',
    benefits: 'Stop guessing what to fix — the AI names your #1 weakness\nTrain 10 minutes a day with a structured plan\nSee measurable proof of improvement over time\nOne payment, lifetime access — no subscription',
    requirements: 'A phone or computer with a microphone\nModern browser (Chrome, Safari, Edge)',
    license: 'One account per purchase. Lifetime personal access to the LINGAUX platform.',
    filePath: 'https://lingaux.online/platform',
    fileName: 'lingaux-platform-access',
    ctaType: 'access',
    ctaLabel: 'Access the Academy',
    status: 'published',
    featured: true,
    seoTitle: 'LINGAUX — AI Public Speaking & Communication Academy (Lifetime)',
    seoDescription: 'Record, diagnose your #1 speaking weakness, train it, and prove improvement. Lifetime access, one payment.'
  },
  {
    id: cuid(),
    slug: '2000-worksheets-final',
    createdAt: now,
    updatedAt: now,
    name: '2000+ Pages Worksheet Bundle',
    description: '2000+ printable educational worksheets for kids ages 3-8.',
    price: 49900,
    currency: 'INR',
    isActive: true,
    shortDesc: '2000+ printable educational worksheets for kids ages 3-8.',
    fullDesc: 'A massive bundle of 2000+ printable worksheets covering math, reading, writing, and activities for children ages 3-8. Includes alphabet tracing, number counting, phonics, sight words, shapes, colors, and seasonal activities. Perfect for homeschooling, preschool, and kindergarten prep.',
    category: 'Education',
    subcategory: 'Worksheets',
    regularPrice: 49900,
    salePrice: 29900,
    format: 'PDF',
    whatsIncluded: '2000+ printable PDF worksheets\nMath, reading, writing, and activity pages\nAges 3-8\nInstant PDF download\nPrint unlimited times',
    targetAudience: 'Parents, teachers, homeschoolers with kids ages 3-8',
    benefits: 'Massive variety keeps kids engaged\nCovers all core early-learning skills\nPrint as many copies as needed\nNo subscription - buy once, own forever',
    requirements: 'PDF reader, printer',
    license: 'Personal use only - print for your household/classroom',
    filePath: 'products/2000-worksheets-final.pdf',
    fileName: '2000-worksheets-final.pdf',
    status: 'published',
    featured: true,
    seoTitle: '2000+ Kids Worksheets Bundle - Printable Learning Activities',
    seoDescription: 'Massive 2000+ page worksheet bundle for ages 3-8. Math, reading, writing, and activities. Instant PDF download.'
  },
  {
    slug: '300-numbers-counting',
    name: '300 Numbers & Counting Activities',
    id: cuid(),
    createdAt: now,
    updatedAt: now,
    description: '300+ number tracing and counting worksheets for ages 3-6.',
    price: 29900,
    currency: 'INR',
    isActive: true,
    shortDesc: '300+ number tracing and counting worksheets for ages 3-6.',
    fullDesc: '300+ pages of number tracing, counting exercises, and math readiness activities for preschoolers and kindergarteners. Covers numbers 1-100 with tracing, counting objects, missing numbers, and simple addition.',
    category: 'Education',
    subcategory: 'Worksheets',
    regularPrice: 29900,
    salePrice: 19900,
    format: 'PDF',
    whatsIncluded: '300+ number tracing and counting worksheets\nNumbers 1-100 with guided tracing\nCounting objects and number recognition\nSimple addition prep\nAges 3-6',
    targetAudience: 'Parents, preschool teachers, homeschoolers',
    benefits: 'Builds number recognition and counting confidence\nPrepares for kindergarten math\nPrint unlimited copies for practice',
    requirements: 'PDF reader, printer',
    license: 'Personal use only - print for your household/classroom',
    filePath: 'products/300-numbers-counting.pdf',
    fileName: '300-numbers-counting.pdf',
    status: 'published',
    featured: true,
    seoTitle: '300+ Numbers & Counting Worksheets - Preschool Math Practice',
    seoDescription: '300+ printable number tracing and counting worksheets for ages 3-6. Build math confidence with fun tracing and counting activities.'
  }
];

async function main() {
  const headers = {
    apikey: SERVICE_KEY,
    Authorization: `Bearer ${SERVICE_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation'
  };

  // Micro-niche categories (admin can rename/re-add anytime in /admin/store)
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
    'Learning Platform'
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
    // Upssert: try PATCH (update) first, if 0 rows then POST (insert)
    const patch = await fetch(`${SUPABASE_URL}/rest/v1/Product?slug=eq.${encodeURIComponent(p.slug)}`, {
      method: 'PATCH', headers, body: JSON.stringify(p)
    });
    let count = 0;
    try { count = (await patch.json()).length; } catch {}
    if (count === 0) {
      const post = await fetch(`${SUPABASE_URL}/rest/v1/Product`, {
        method: 'POST', headers, body: JSON.stringify(p)
      });
      const text = await post.text();
      console.log('Inserted', p.slug, 'status', post.status, text.slice(0, 120));
    } else {
      console.log('Updated', p.slug, 'rows', count);
    }
  }

  const list = await fetch(`${SUPABASE_URL}/rest/v1/Product?select=slug,name,regularPrice,salePrice,status,featured`, { headers });
  const data = await list.json();
  console.log('\nCatalog now has', data.length, 'product(s):');
  for (const d of data) console.log(' -', d.slug, '|', d.name, '| ₹' + d.regularPrice + '/₹' + d.salePrice, '|', d.status);
}

main().catch((e) => { console.error(e); process.exit(1); });