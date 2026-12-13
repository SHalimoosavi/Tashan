// Change this one constant when moving to a custom domain, then run:
// node scripts/set-site-url.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const SITE_URL = 'https://shalimoosavi.github.io/Tashan/';
const OLD_URL = 'https://shalimoosavi.github.io/Tashan/';
const roots = ['index.html','404.html','sitemap.xml','robots.txt','llms.txt','data','shirts','cargos','windcheaters','hoodies','jackets','polo-t-shirts','full-sleeve-t-shirts','oversized-t-shirts','t-shirts','jeans','track-pants','README.md','SEARCH_CONSOLE.md','OWNER_CHECKLIST.md'];
const extensions = new Set(['.html','.xml','.txt','.json','.md']);
function walk(path) {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).flatMap(name => walk(join(path,name)));
}
const files = roots.flatMap(path => walk(path)).filter(path => extensions.has(path.slice(path.lastIndexOf('.'))));
let changed = 0;
for (const path of files) {
  const before = readFileSync(path,'utf8');
  const after = before.replaceAll(OLD_URL,SITE_URL);
  if (after !== before) { writeFileSync(path,after); changed++; console.log('Updated '+path); }
}
console.log('SITE_URL is '+SITE_URL+'; updated '+changed+' file(s).');
