// Dependency-free static-site and catalogue checks. Run: node scripts/check.mjs
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, dirname, relative, sep } from 'node:path';
let errors = 0;
const fail = (m) => { errors++; console.error('FAIL ' + m); };
const BASE = 'https://shalimoosavi.github.io/Tashan/';
const read = (p) => readFileSync(p, 'utf8');
function webpDimensions(path) {
  const b = readFileSync(path);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  let offset = 12;
  while (offset + 8 <= b.length) {
    const chunk = b.toString('ascii', offset, offset + 4);
    const size = b.readUInt32LE(offset + 4);
    const p = offset + 8;
    if (chunk === 'VP8X' && p + 10 <= b.length) {
      return { width: 1 + b.readUIntLE(p + 4, 3), height: 1 + b.readUIntLE(p + 7, 3) };
    }
    if (chunk === 'VP8L' && p + 5 <= b.length && b[p] === 0x2f) {
      return {
        width: 1 + b[p + 1] + ((b[p + 2] & 0x3f) << 8),
        height: 1 + (b[p + 2] >> 6) + (b[p + 3] << 2) + ((b[p + 4] & 0x0f) << 10)
      };
    }
    if (chunk === 'VP8 ' && p + 10 <= b.length && b[p + 3] === 0x9d && b[p + 4] === 0x01 && b[p + 5] === 0x2a) {
      return { width: b.readUInt16LE(p + 6) & 0x3fff, height: b.readUInt16LE(p + 8) & 0x3fff };
    }
    offset = p + size + (size % 2);
  }
  return null;
}
const html = read('index.html');
const catalogue = JSON.parse(read('data/catalogue.json'));
const oldFiles = [
  'assets/img/tashan-store-signage.webp',
  'assets/img/tashan-store-signage-400.webp',
  'assets/img/mens-dark-wide-leg-jeans.webp',
  'assets/img/mens-light-wash-distressed-jeans.webp',
  'assets/img/mens-grey-crew-neck-sweatshirt.webp',
  'assets/img/favicon.svg'
];
for (const p of oldFiles) if (existsSync(p)) fail('removed legacy asset still exists: ' + p);
const scanFiles = ['index.html','404.html','assets/css/styles.css','assets/js/main.js','site.webmanifest','data/catalogue.json','README.md'];
for (const p of scanFiles) {
  const body = read(p);
  for (const old of oldFiles) if (body.includes(old)) fail(p + ': references removed asset ' + old);
}
for (const file of ['index.html', '404.html']) {
  const source = read(file);
  const ids = new Set([...source.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of source.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const u = m[1];
    if (!u || /^(https?:|mailto:|tel:|data:|javascript:)/.test(u)) continue;
    if (u.startsWith('#')) { if (u.length > 1 && !ids.has(u.slice(1))) fail(file + ': missing anchor ' + u); continue; }
    const p = u.startsWith('/Tashan/') ? (u.slice(8) || 'index.html') : resolve(dirname(file), u);
    if (!existsSync(p)) fail(file + ': missing asset ' + u);
  }
  for (const m of source.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const candidate of m[1].split(',')) {
      const u = candidate.trim().split(/\s+/)[0];
      if (u && !/^(https?:|data:)/.test(u) && !existsSync(resolve(dirname(file), u))) fail(file + ': missing srcset asset ' + u);
    }
  }
  for (const m of source.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt="[^"]+"/.test(m[0])) fail(file + ': img without descriptive alt');
    if (!/\bwidth="\d+"/.test(m[0]) || !/\bheight="\d+"/.test(m[0])) fail(file + ': img without explicit dimensions');
  }
  if ((source.match(/<h1\b/g) || []).length !== 1) fail(file + ': needs exactly one h1');
  for (const m of source.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch (e) { fail(file + ': invalid JSON-LD: ' + e.message); }
  }
}
if (!html.includes('<link rel="canonical" href="' + BASE + '">')) fail('canonical URL missing');
for (const n of ['og:title','twitter:card','application/ld+json','https://wa.me/919000900130','tel:+919000900130','instagram.com/tashann2026','assets/img/favicon-64.png','assets/img/apple-touch-icon.png']) if (!html.includes(n)) fail('index.html missing ' + n);
if (html.includes('assets/img/tashan-clothing-og.jpg') === false || !html.includes('twitter:image')) fail('logo OG/Twitter image missing');
if (/\b(Product|Offer|AggregateRating)\b/.test((html.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g)||[]).join(' '))) fail('Product/Offer/AggregateRating schema must not be present');
if (!html.includes('Orders are confirmed on WhatsApp. Prices and sizes vary by design.')) fail('order confirmation note missing');
if (!html.includes('Delivery available. Delivery charges apply.')) fail('delivery wording missing');
if (!html.includes('Sharp by default.')) fail('hero headline changed');
if (!html.includes('Your everyday wardrobe, upgraded. Curated men\'s fashion. New drops every week.')) fail('catalogue tagline missing');
if (!html.includes('logo-panel')) fail('hero logo panel missing');
if (!html.includes('assets/img/tashan-logo.webp')) fail('store logo missing');
if (html.includes('assets/img/tashan-store-signage') || html.includes('mens-dark-wide-leg-jeans.webp') || html.includes('mens-light-wash-distressed-jeans.webp') || html.includes('mens-grey-crew-neck-sweatshirt.webp')) fail('legacy image reference remains');
const expectedFaq = [...html.matchAll(/<details><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)].map(m => [m[1].replace(/<[^>]*>/g,''),m[2].replace(/<[^>]*>/g,'').replace(/&amp;/g,'&')]);
const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
const faqPage = ld.flatMap(x=>x['@graph']||[]).find(x=>x['@type']==='FAQPage');
const schemaFaq = (faqPage?.mainEntity||[]).map(x=>[x.name,x.acceptedAnswer.text]);
if (JSON.stringify(expectedFaq)!==JSON.stringify(schemaFaq)) fail('visible FAQ and FAQPage JSON-LD do not match exactly');
const cards = [...html.matchAll(/<li class="cat-card">([\s\S]*?)<\/li>/g)].map(m=>m[1]);
for (const p of catalogue.products) {
  const card = cards.find(c => c.includes('products/' + p.slug + '.webp') || c.includes('>' + p.name + '<') || c.includes('>' + p.name.replace(/&/g,'&amp;') + '<'));
  if (!card) fail('missing category card: ' + p.name);
  if (!html.includes(p.name)) fail('category name missing: ' + p.name);
  if (!html.includes('From ₹' + p.price)) fail('starting price missing: ' + p.name);
  if (!html.includes(p.line)) fail('category line missing: ' + p.name);
  if (!html.includes(p.keyword)) fail('WhatsApp keyword missing: ' + p.name);
  if (p.slug !== 'jeans' && p.slug !== 'track-pants') {
    for (const [suffix, expected] of [['.webp',{width:720,height:900}],['-400.webp',{width:400,height:500}]]) {
      const path = 'assets/img/products/' + p.slug + suffix;
      if (!existsSync(path)) fail('missing product photo: ' + path);
      else {
        const actual = webpDimensions(path);
        if (!actual || actual.width !== expected.width || actual.height !== expected.height) fail(path + ': expected ' + expected.width + 'x' + expected.height + ', got ' + JSON.stringify(actual));
      }
    }
    if (!card?.includes('srcset=') || !card?.includes('loading="lazy"') || !card?.includes('width="720"') || !card?.includes('height="900"') || !card?.includes('alt="')) fail('product photo missing srcset/lazy/dimensions/alt: ' + p.name);
  }
  const link = card?.match(/<a class="btn btn-red order-btn" href="([^"]+)" target="_blank" rel="noopener">Order on WhatsApp<\\/a>/);
  const message = link ? decodeURIComponent((link[1].split('?text=')[1] || '')) : '';
  const expectedMessage = "Hi Tashan Clothing, I'd like to order " + p.name + " (from ₹" + p.price + "). Please share available sizes, colours and the final price. (" + p.keyword + ")";
  if (!link || message !== expectedMessage) fail('WhatsApp order link/message mismatch: ' + p.name);
}
for (const name of ['Jeans','Track Pants','Sweatshirts']) if (!html.includes(name) || !html.includes('Photo coming soon')) fail('dark photo-coming-soon tile missing: ' + name);
if (!html.includes('Ask for price')) fail('Sweatshirts price note missing');
if (!read('sitemap.xml').includes('<loc>' + BASE + '</loc>')) fail('sitemap missing homepage');
if (!read('robots.txt').includes(BASE + 'sitemap.xml')) fail('robots.txt missing sitemap');
const manifest = JSON.parse(read('site.webmanifest'));
for (const icon of manifest.icons) if (!existsSync(icon.src)) fail('manifest icon missing: ' + icon.src);
const allowed = new Set([
  'assets/css/styles.css','assets/js/main.js',
  'assets/img/tashan-logo.webp','assets/img/tashan-logo-450.webp','assets/img/favicon-64.png',
  'assets/img/icon-192.png','assets/img/icon-512.png','assets/img/apple-touch-icon.png','assets/img/tashan-clothing-og.jpg',
  ...catalogue.products.filter(p=>!['jeans','track-pants'].includes(p.slug)).flatMap(p=>['assets/img/products/'+p.slug+'.webp','assets/img/products/'+p.slug+'-400.webp'])
]);
function walk(dir) {
  for (const ent of readdirSync(dir,{withFileTypes:true})) {
    const p=dir+'/'+ent.name;
    if (ent.isDirectory()) walk(p);
    else if (!allowed.has(p)) fail('orphan or unapproved asset: ' + p);
  }
}
walk('assets');
if (!existsSync('assets/js/main.js')) fail('missing main.js');
console.log(errors ? errors + ' problem(s)' : 'All checks passed');
process.exit(errors ? 1 : 0);
