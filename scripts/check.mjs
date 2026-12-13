// Dependency-free site check. Run: node scripts/check.mjs
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
let errors = 0;
const fail = (m) => { errors++; console.error('FAIL ' + m); };
const BASE = 'https://shalimoosavi.github.io/Tashan/';
for (const file of ['index.html', '404.html']) {
  const html = readFileSync(file, 'utf8');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of html.matchAll(/\s(?:href|src|srcset)="([^"]+)"/g)) {
    for (const part of m[1].split(',')) {
      const u = part.trim().split(/\s+/)[0];
      if (!u || /^(https?:|mailto:|tel:|data:)/.test(u)) continue;
      if (u.startsWith('#')) { if (u.length > 1 && !ids.has(u.slice(1))) fail(`${file}: missing anchor ${u}`); continue; }
      const p = u.startsWith('/Tashan/') ? (u.slice(8) || 'index.html') : resolve(dirname(file), u);
      if (!existsSync(p)) fail(`${file}: missing asset ${u}`);
    }
  }
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt="/.test(m[0])) fail(`${file}: img without alt ${m[0].slice(0, 60)}`);
    if (!/\bwidth="/.test(m[0]) || !/\bheight="/.test(m[0])) fail(`${file}: img without dimensions`);
  }
  if ((html.match(/<h1\b/g) || []).length !== 1) fail(`${file}: needs exactly one h1`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch (e) { fail(`${file}: invalid JSON-LD: ${e.message}`); }
  }
}
const idx = readFileSync('index.html', 'utf8');
for (const needle of [`<link rel="canonical" href="${BASE}">`, 'og:title', 'twitter:card', 'application/ld+json', 'https://wa.me/919000900130', 'tel:+919000900130', 'instagram.com/tashann2026'])
  if (!idx.includes(needle)) fail('index.html missing ' + needle);
if (!readFileSync('sitemap.xml', 'utf8').includes(`<loc>${BASE}</loc>`)) fail('sitemap missing homepage');
if (!readFileSync('robots.txt', 'utf8').includes(BASE + 'sitemap.xml')) fail('robots.txt missing sitemap');
JSON.parse(readFileSync('site.webmanifest', 'utf8'));
for (const f of ['assets/js/main.js']) if (!existsSync(f)) fail('missing ' + f);
console.log(errors ? `${errors} problem(s)` : 'All checks passed');
process.exit(errors ? 1 : 0);
