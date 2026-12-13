# Tashan Clothing website

Static GitHub Pages website: https://shalimoosavi.github.io/Tashan/ (project base path: `/Tashan/`).

## Site structure
- `index.html`: homepage, catalogue, store details, FAQs and Google Maps embed.
- `<category>/index.html`: 11 crawlable category landing pages.
- `data/catalogue.json`: single source of truth for catalogue names, starting prices, copy and WhatsApp keywords.
- `assets/img/products/`: original 4:5 category photography and 400px responsive versions.
- `assets/img/`: brand logo, favicon, app icons and social sharing image.
- `llms.txt`: short factual entity and catalogue summary.
- `OWNER_CHECKLIST.md`: owner-managed Google Business Profile, search engine and launch tasks.
- `scripts/check.mjs`: dependency-free validation for pages, internal links, images, SEO, structured data and sitemap coverage.
- `scripts/set-site-url.mjs`: one-constant URL migration helper.
- `assets/css/styles.css` and `assets/js/main.js`: responsive presentation and progressive enhancement.

## Local validation
Run with Node.js 22 or newer:

```sh
node scripts/check.mjs
```

GitHub Actions runs this check for pull requests. The Pages workflow publishes the root page and all category folders when changes are pushed to `main`. GitHub Pages source must be configured as **GitHub Actions**.

## Changing to a custom domain
1. Configure the custom domain and DNS in GitHub Pages.
2. In `scripts/set-site-url.mjs`, change the single `SITE_URL` constant to the new HTTPS origin with trailing slash.
3. Run `node scripts/set-site-url.mjs`. It updates canonical, social, JSON-LD, sitemap, robots, and entity URL references in the static pages and supporting files.
4. Review the generated diff, run `node scripts/check.mjs`, commit and deploy. Update the GitHub Pages custom-domain setting as instructed by GitHub.

Orders are confirmed directly on WhatsApp. The site has no cart, checkout, payment or email form. Prices and sizes vary by design. Delivery available. Delivery charges apply.
