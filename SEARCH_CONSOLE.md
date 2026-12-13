# Google Search Console setup (not yet done)

Nothing here has been completed. Do each step yourself and confirm it in Search Console.

1. Open https://search.google.com/search-console and add a **URL-prefix** property: `https://shalimoosavi.github.io/Tashan/`.
2. Verify ownership. Easiest: choose the **HTML tag** method, copy the `<meta name="google-site-verification" ...>` line into `<head>` of `index.html`, deploy, then click Verify.
3. Sitemaps > submit `sitemap.xml` (full URL: `https://shalimoosavi.github.io/Tashan/sitemap.xml`).
4. URL Inspection > paste the homepage URL > Test live URL > Request indexing.
5. Open `https://shalimoosavi.github.io/Tashan/robots.txt` and confirm it loads and lists the sitemap.
6. Validate structured data with the Rich Results Test and the Schema Markup Validator (schema.org).
7. Check Pages > Indexing and Experience > Page experience for mobile problems. Run Lighthouse (Chrome DevTools) in mobile mode.
8. Monitor Performance > Search results weekly: queries, clicks, impressions, position.

Note: GitHub Pages project sites on github.io cannot use a root-level robots.txt for the whole domain; Google reads it only for the host. Using a custom domain later is better for SEO. If you add one, update every `shalimoosavi.github.io/Tashan` URL (canonical, Open Graph, JSON-LD, sitemap, robots, check script).
