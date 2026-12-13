// Dependency-free validation for Tashan's static site. Run: node scripts/check.mjs
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
let errors = 0;
const fail = (m) => { errors++; console.error('FAIL ' + m); };
const configText = readFileSync('scripts/set-site-url.mjs','utf8');
const BASE = configText.match(/export const SITE_URL = '([^']+)'/)?.[1];
if (!BASE) fail('SITE_URL constant missing from scripts/set-site-url.mjs');
const read = (p) => readFileSync(p,'utf8');
const catalogue = JSON.parse(read('data/catalogue.json'));
const slugs = catalogue.products.map(p=>p.slug);
const pages = ['index.html',...slugs.map(s=>s+'/index.html'),'404.html'];
const removedLogoFiles = ['assets/img/favicon.svg'];
const oldFiles = [
 'assets/img/tashan-store-signage.webp','assets/img/tashan-store-signage-400.webp',
 'assets/img/mens-dark-wide-leg-jeans.webp','assets/img/mens-light-wash-distressed-jeans.webp',
 'assets/img/mens-grey-crew-neck-sweatshirt.webp','assets/img/favicon.svg'
];
for (const p of oldFiles) if (existsSync(p)) fail('legacy asset still exists: '+p);
for (const p of removedLogoFiles) if (existsSync(p)) fail('removed logo asset still exists: '+p);
const textFiles = [];
function collectText(dir) {
 for (const ent of readdirSync(dir,{withFileTypes:true})) {
  const p=join(dir,ent.name);
  if(ent.isDirectory()) collectText(p);
  else if(/\.(html|css|js|json|xml|txt|md|mjs)$/.test(p)) textFiles.push(p);
 }
}
for(const d of ['.github','assets','data','scripts',...slugs]) if(existsSync(d)) collectText(d);
for(const p of ['index.html','404.html','README.md','robots.txt','sitemap.xml','llms.txt','OWNER_CHECKLIST.md']) if(existsSync(p)) textFiles.push(p);
for(const file of textFiles) {
 if(file==='scripts/check.mjs') continue;
 const body=read(file);
 for(const old of oldFiles) if(body.includes(old)) fail(file+': references removed asset '+old);
 if(/\bRehmatbowli\b|\bRehtibowli\b/i.test(body)) fail(file+': obsolete/incorrect address spelling found');
}
function webpDimensions(path) {
 const b=readFileSync(path);
 if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP') return null;
 let o=12;
 while(o+8<=b.length){
  const chunk=b.toString('ascii',o,o+4), size=b.readUInt32LE(o+4), p=o+8;
  if(chunk==='VP8X'&&p+10<=b.length)return{width:1+b.readUIntLE(p+4,3),height:1+b.readUIntLE(p+7,3),alpha:!!(b[p]&16)};
  if(chunk==='VP8L'&&p+5<=b.length&&b[p]===0x2f)return{width:1+b[p+1]+((b[p+2]&0x3f)<<8),height:1+(b[p+2]>>6)+(b[p+3]<<2)+((b[p+4]&0x0f)<<10),alpha:!!(b[p+4]&16)};
  if(chunk==='VP8 '&&p+10<=b.length&&b[p+3]===0x9d&&b[p+4]===1&&b[p+5]===0x2a)return{width:b.readUInt16LE(p+6)&0x3fff,height:b.readUInt16LE(p+8)&0x3fff};
  o=p+size+(size%2);
 }
 return null;
}
function pngDimensions(path){const b=readFileSync(path);if(b.toString('hex',0,8)!=='89504e470d0a1a0a')return null;return{width:b.readUInt32BE(16),height:b.readUInt32BE(20),alpha:[4,6].includes(b[25])};}
function jpegDimensions(path){const b=readFileSync(path);if(b[0]!==0xff||b[1]!==0xd8)return null;let o=2;while(o<b.length){if(b[o]!==0xff){o++;continue;}const m=b[o+1],n=b.readUInt16BE(o+2);if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(m))return{width:b.readUInt16BE(o+7),height:b.readUInt16BE(o+5)};o+=2+n;}return null;}
const expectedImages=[['assets/img/tashan-logo.webp',1000,749,'webp',true],['assets/img/tashan-logo.png',1000,749,'png',true],['assets/img/tashan-logo-450.webp',450,337,'webp',true],['assets/img/favicon-64.png',64,64,'png',true],['assets/img/icon-192.png',192,192,'png',false],['assets/img/icon-512.png',512,512,'png',false],['assets/img/apple-touch-icon.png',180,180,'png',false],['assets/img/tashan-clothing-og.jpg',1200,630,'jpg',false]];
for(const [p,w,h,fmt,alpha] of expectedImages){if(!existsSync(p)){fail('required brand image missing: '+p);continue;}const d=fmt==='webp'?webpDimensions(p):fmt==='png'?pngDimensions(p):jpegDimensions(p);if(!d||d.width!==w||d.height!==h)fail(p+' expected '+w+'x'+h+' got '+JSON.stringify(d));if(alpha&&d&&d.alpha!==true)fail(p+' must retain transparency');if(!alpha&&fmt==='png'&&d&&d.alpha!==false)fail(p+' must be opaque white artwork');}
function plain(s){return s.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();}
const titles=[],descriptions=[];
for(const file of pages){
 if(!existsSync(file)){fail('missing page '+file);continue;}
 const source=read(file), is404=file==='404.html', isHome=file==='index.html';
 const title=source.match(/<title>([\s\S]*?)<\/title>/)?.[1]||'';
 const desc=source.match(/<meta name="description" content="([^"]*)"/)?.[1]||'';
 if(!is404){
  if(!title)fail(file+': missing title');
  if(!isHome&&title.length>60)fail(file+': title exceeds 60 characters ('+title.length+')');
  if(titles.includes(title))fail(file+': duplicate title '+title);
  titles.push(title);
  if(!desc)fail(file+': missing meta description');
  if(desc.length>155)fail(file+': meta description exceeds 155 characters ('+desc.length+')');
  if(descriptions.includes(desc))fail(file+': duplicate meta description');
  descriptions.push(desc);
  if(!source.includes('rel="canonical"'))fail(file+': missing canonical');
  if((source.match(/<h1\b/g)||[]).length!==1)fail(file+': must contain exactly one H1');
 }
 const ids=new Set([...source.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]));
 for(const m of source.matchAll(/\s(?:href|src)="([^"]+)"/g)){
  const raw=m[1];
  if(!raw||/^(https?:|mailto:|tel:|data:|javascript:)/i.test(raw))continue;
  const [pathAndQuery,hashPart] = raw.split('#');
  const pathOnly = (pathAndQuery||'').split('?')[0];
  let target;
  if(pathOnly.startsWith('/Tashan/')) target=resolve(pathOnly.slice(8));
  else if(pathOnly.startsWith('/')) target=resolve(pathOnly.slice(1));
  else if(pathOnly) target=resolve(dirname(file),decodeURIComponent(pathOnly));
  else target=resolve(file);
  if(existsSync(target)&&statSync(target).isDirectory())target=join(target,'index.html');
  if(!existsSync(target))fail(file+': broken internal reference '+raw+' -> '+target);
  else if(hashPart){
   const targetHtml=read(target);
   if(![...targetHtml.matchAll(/\sid="([^"]+)"/g)].some(x=>x[1]===decodeURIComponent(hashPart)))fail(file+': broken fragment '+raw);
  }
 }
 for(const m of source.matchAll(/\ssrcset="([^"]+)"/g)){
  for(const candidate of m[1].split(',')){
   const u=candidate.trim().split(/\s+/)[0];
   if(!u||/^(https?:|data:)/.test(u))continue;
   const target=resolve(dirname(file),u.split('?')[0]);
   if(!existsSync(target))fail(file+': missing srcset image '+u);
  }
 }
 for(const m of source.matchAll(/<img\b[^>]*>/g)){
  if(!/\balt="[^"]+"/.test(m[0]))fail(file+': image missing descriptive alt');
  if(!/\bwidth="\d+"/.test(m[0])||!/\bheight="\d+"/.test(m[0]))fail(file+': image missing intrinsic width/height');
 }
 const scripts=[...source.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
 if(!is404){
  if(scripts.length!==1)fail(file+': expected exactly one JSON-LD graph');
  for(const m of scripts){try{
   const json=JSON.parse(m[1]);
   if(!Array.isArray(json['@graph']))fail(file+': JSON-LD must use one @graph');
   if(/\b(Product|Offer|AggregateRating)\b/.test(m[1]))fail(file+': forbidden Product/Offer/AggregateRating schema');
   const graph=json['@graph']||[];
   if(!graph.some(x=>x['@type']==='WebSite'))fail(file+': WebSite schema missing');
   const store=graph.find(x=>x['@type']==='ClothingStore');
   if(!store)fail(file+': ClothingStore schema missing');
   else{
    if(store.address?.postalCode!=='500006'||store.address?.addressLocality!=='Hyderabad')fail(file+': store postal address incomplete');
    if(store.telephone!=='+919000900130'||store.email!=='clothingtashan@gmail.com')fail(file+': store contact schema incorrect');
    if(store.hasMap!=='https://maps.app.goo.gl/PUaPwjbn9ULBw21NA')fail(file+': store hasMap missing');
    if(store.sameAs?.length!==2)fail(file+': store sameAs should include Instagram and Google Maps');
   }
   const person=graph.find(x=>x['@type']==='Person');
   if(!person||person.name!=='Zaki Ali Najafi'||person.jobTitle!=='Owner'||person.worksFor?.['@id']!==BASE+'#store')fail(file+': owner Person schema incorrect');
   if(!isHome&&!graph.some(x=>x['@type']==='BreadcrumbList'))fail(file+': BreadcrumbList missing');
   if(!isHome&&!graph.some(x=>x['@type']==='CollectionPage'))fail(file+': CollectionPage missing');
   const faqSection=source.match(/<section\b[^>]*id="faq"[\s\S]*?<\/section>/)?.[0]||'';
   if(!faqSection)fail(file+': visible FAQ section with id=faq missing');
   const visible=[...faqSection.matchAll(/<details><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)].map(x=>[plain(x[1]),plain(x[2])]);
   const faq=graph.find(x=>x['@type']==='FAQPage');
   const structured=(faq?.mainEntity||[]).map(x=>[x.name,x.acceptedAnswer?.text]);
   if(JSON.stringify(visible)!==JSON.stringify(structured))fail(file+': visible FAQ does not match FAQPage JSON-LD');
  }catch(e){fail(file+': invalid JSON-LD '+e.message)}}
 }
 if(!is404&&!isHome){
  const text=plain(source);
  const count=text.split(/\s+/).filter(Boolean).length;
  if(count<250)fail(file+': category page has only '+count+' words; needs 250+');
  if(!source.includes('Order on WhatsApp'))fail(file+': direct WhatsApp order CTA missing');
  if(!source.includes('Delivery available. Delivery charges apply.'))fail(file+': delivery wording missing');
  if(!source.includes('Google Maps directions'))fail(file+': directions link text missing');
  if(!source.includes('BreadcrumbList'))fail(file+': breadcrumb schema missing');
 }
}
for(const p of catalogue.products){
 const page=p.slug+'/index.html';
 if(!existsSync(page))fail('category page missing for '+p.name);
 const home=read('index.html');
 if(!home.includes('href="'+p.slug+'/"'))fail('homepage does not link category '+p.name);
 if(!home.includes('From ₹'+p.price))fail('homepage missing price for '+p.name);
 if(p.photo){
  for(const [suffix,w,h] of [['.webp',720,900],['-400.webp',400,500]]){
   const path='assets/img/products/'+p.slug+suffix;
   if(!existsSync(path))fail('missing product photo '+path);
   else{const d=webpDimensions(path);if(!d||d.width!==w||d.height!==h)fail(path+' expected '+w+'x'+h+' got '+JSON.stringify(d))}
  }
  const pageHtml=read(page);
  if(!pageHtml.includes('srcset=')||!pageHtml.includes('loading="lazy"')&&!pageHtml.includes('fetchpriority="high"'))fail(page+': responsive image/lazy loading missing');
 }
 const card=[...home.matchAll(/<li class="cat-card">([\s\S]*?)<\/li>/g)].map(x=>x[1]).find(x=>x.includes('href="'+p.slug+'/'));
 if(!card)fail('homepage card missing '+p.name);
 else if(!card.includes('Order on WhatsApp'))fail('homepage card CTA missing '+p.name);
 const pageHtml=read(page);
 const link=pageHtml.match(/<a class="btn btn-red" href="([^"]+)" target="_blank" rel="noopener">Order on WhatsApp<\/a>/);
 const message=link?decodeURIComponent(new URL(link[1]).searchParams.get('text')||''):'';
 const expected="Hi Tashan Clothing, I'd like to order "+p.name+" (from ₹"+p.price+"). Please share available sizes, colours and the final price.";
 if(message!==expected)fail(page+': incorrect WhatsApp order message for '+p.name);
}
if(!read('index.html').includes('Pillar No. 36, Mehdipatnam Road, Rethibowli, Gudimalkapur, Mehdipatnam area, Hyderabad, Telangana 500006, India'))fail('homepage full verified address missing');
if(!read('index.html').includes('Zaki Ali Najafi'))fail('owner not visible on homepage');
if(!read('index.html').includes('name="twitter:image"'))fail('Twitter image missing');
const homeHtml=read('index.html');
if(!homeHtml.includes('Photos from our store'))fail('store gallery heading missing');
if((homeHtml.match(/class="g-item"/g)||[]).length!==8)fail('gallery must contain exactly 8 photo buttons');
if(!homeHtml.includes('class="hero-mosaic"'))fail('product photo hero mosaic missing');
for(const slug of ['t-shirts','hoodies','jackets']){if(!homeHtml.includes('data-catalogue-price="'+slug+'"'))fail('hero price must load from catalogue for '+slug);if(!homeHtml.includes('href="'+slug+'/"'))fail('hero category link missing '+slug);}
if(!homeHtml.includes('id="lightbox"')||!homeHtml.includes('class="lb-close"'))fail('accessible gallery lightbox markup missing');
for(const file of pages){const body=read(file);for(const m of body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){try{const graph=JSON.parse(m[1]);const withoutLogo=JSON.parse(JSON.stringify(graph));for(const item of withoutLogo['@graph']||[])if(item&&typeof item==='object')delete item.logo;if(JSON.stringify(withoutLogo).includes('tashan-logo'))fail(file+': logo URL is allowed only in JSON-LD logo property');}catch(e){fail(file+': could not validate JSON-LD logo placement');}}for(const tag of body.match(/<img\b[^>]*>/g)||[]){if(/tashan-logo(?:-450)?\.webp|tashan-logo\.png/.test(tag))fail(file+': logo used as an in-content image');if(/class="(?:hero-tile|g-item)[^"]*"/.test(tag)&&(!/\balt="[^"]+"/.test(tag)||!/\bwidth="\d+"/.test(tag)||!/\bheight="\d+"/.test(tag)))fail(file+': hero/gallery image missing alt, width or height');}for(const m of body.matchAll(/\bsrcset="([^"]+)"/g))if(/tashan-logo(?:-450)?\.webp|tashan-logo\.png/.test(m[1]))fail(file+': logo used in srcset');}
if(!homeHtml.includes('src="assets/img/products/t-shirts-400.webp"')||!homeHtml.includes('fetchpriority="high" loading="eager"'))fail('first hero tile must load eagerly with high priority');
if(!homeHtml.includes('assets/img/products/hoodies-400.webp')||!homeHtml.includes('assets/img/products/jackets-400.webp'))fail('hero hoodie/jacket product images missing');

if(!read('index.html').includes('assets/img/tashan-clothing-og.jpg'))fail('OG image missing');
if(!read('index.html').includes('maps.app.goo.gl/PUaPwjbn9ULBw21NA'))fail('Google Maps directions link missing');
if(!read('index.html').includes('output=embed')||!read('index.html').includes('loading="lazy"'))fail('lazy Google Maps iframe missing');
if(!read('index.html').includes('Sharp by default.'))fail('hero headline missing');
if(!read('index.html').includes('Orders are confirmed on WhatsApp.'))fail('WhatsApp order note missing');
if(!read('index.html').includes('Delivery available. Delivery charges apply.'))fail('delivery note missing');
if(/<form\b|checkout|add to cart|payment form/i.test(read('index.html')))fail('cart, checkout or form UI detected');
if(!read('OWNER_CHECKLIST.md').includes('TODO — owner to supply the direct review link'))fail('Google review link TODO missing from owner checklist');
const sitemap=read('sitemap.xml');
for(const p of ['',...slugs.map(s=>s+'/')])if(!sitemap.includes('<loc>'+BASE+p+'</loc>'))fail('sitemap missing '+BASE+p);
if(!read('robots.txt').includes(BASE+'sitemap.xml'))fail('robots.txt sitemap URL missing');
const manifest=JSON.parse(read('site.webmanifest'));
for(const icon of manifest.icons)if(!existsSync(icon.src.split('?')[0]))fail('manifest icon missing '+icon.src);

const allowedVideoFiles = new Set([
 'assets/video/baggy-jeans-dark.mp4','assets/video/baggy-jeans-dark-poster.webp',
 'assets/video/baggy-jeans-light-wash.mp4','assets/video/baggy-jeans-light-wash-poster.webp',
 'assets/video/track-suit-cream.mp4','assets/video/track-suit-cream-poster.webp'
]);
const referencedVideoFiles = new Set();
for (const file of pages) {
 const html=read(file);
 const assetPath=(value)=>file==='index.html'?value:(value.startsWith('../')?value.slice(3):value);
 const videoTags=[...html.matchAll(/<video\\b[\\s\\S]*?<\\/video>/g)];
 const videoCards=[...html.matchAll(/<article class="store-video-card">[\\s\\S]*?<\\/article>/g)];
 for(const card of videoCards) {
  if(!card[0].includes('data-video-price=')||!card[0].includes('data-video-order='))fail(file+': video card price/order must be catalogue-backed');
 }
 for (const match of videoTags) {
  const tag=match[0];
  const poster=tag.match(/\\bposter="([^"]+)"/)?.[1];
  const width=tag.match(/\\bwidth="(\\d+)"/)?.[1];
  const height=tag.match(/\\bheight="(\\d+)"/)?.[1];
  const aria=tag.match(/\\baria-label="([^"]+)"/)?.[1];
  const source=tag.match(/<source\\b[^>]*src="([^"]+)"[^>]*type="video\\/mp4"/)?.[1];
  if(!poster||!existsSync(assetPath(poster)))fail(file+': video poster missing or does not exist');
  else {const d=webpDimensions(assetPath(poster));if(!d||d.width!==540||d.height!==960)fail(file+': video poster must be 540x960');}
  if(width!=='540'||height!=='960')fail(file+': video must declare 540x960 dimensions');
  if(!aria)fail(file+': video missing aria-label');
  if(!tag.includes('muted')||!tag.includes('loop')||!tag.includes('playsinline')||!tag.includes('preload="none"')||!tag.includes('controls'))fail(file+': video missing required playback attributes');
  if(!source||!source.endsWith('.mp4')||!existsSync(assetPath(source)))fail(file+': video MP4 source missing or does not exist');
  if(source&&!assetPath(source).startsWith('assets/video/'))fail(file+': video source must be under assets/video/');
  if(poster&&!assetPath(poster).startsWith('assets/video/'))fail(file+': video poster must be under assets/video/');
  if(source)referencedVideoFiles.add(assetPath(source));
  if(poster)referencedVideoFiles.add(assetPath(poster));
  if(/\\bautoplay\\b/.test(tag))fail(file+': video must not use autoplay attribute');
 }
 const expectedVideos=file==='index.html'?3:file==='jeans/index.html'?2:file==='track-pants/index.html'?1:0;
 if(videoTags.length!==expectedVideos)fail(file+': expected '+expectedVideos+' video(s), found '+videoTags.length);
}
for(const path of allowedVideoFiles)if(!referencedVideoFiles.has(path))fail('video asset is not referenced by a page: '+path);
for(const file of readdirSync('assets/video')){
 const path='assets/video/'+file;
 if(!allowedVideoFiles.has(path))fail('unapproved video asset: '+path);
 if(file.endsWith('.mp4')&&statSync(path).size>2*1024*1024)fail(path+': video exceeds 2 MB');
}

const allowed=new Set([
 'assets/css/styles.css','assets/js/main.js',
 ...allowedVideoFiles,
 'assets/img/tashan-logo.webp','assets/img/tashan-logo.png','assets/img/tashan-logo-450.webp','assets/img/favicon-64.png',
 'assets/img/icon-192.png','assets/img/icon-512.png','assets/img/apple-touch-icon.png','assets/img/tashan-clothing-og.jpg',
 ...catalogue.products.filter(p=>p.photo).flatMap(p=>['assets/img/products/'+p.slug+'.webp','assets/img/products/'+p.slug+'-400.webp'])
]);
function checkAssets(dir){
 for(const ent of readdirSync(dir,{withFileTypes:true})){
  const p=dir+'/'+ent.name;
  if(ent.isDirectory())checkAssets(p);
  else if(!allowed.has(p))fail('orphan/unapproved asset: '+p);
 }
}
checkAssets('assets');
console.log(errors?errors+' validation error(s)':'All checks passed');
process.exit(errors?1:0);
