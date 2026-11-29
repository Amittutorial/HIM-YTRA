// Comprehensive SEO Verification & Schema Validation Suite for HIM YTRA

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function runSEOVerification() {
  console.log('🔍 Starting HIM YTRA Comprehensive SEO Verification...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ [PASSED] ${message}`);
      passed++;
    } else {
      console.error(`❌ [FAILED] ${message}`);
      failed++;
    }
  }

  // 1. Check index.html Meta Tags & Structure
  const indexPath = path.join(rootDir, 'index.html');
  const indexHtml = fs.readFileSync(indexPath, 'utf-8');

  assert(indexHtml.includes('<title>HIM YTRA – Premium Himachal & Uttarakhand Tours & Travels'), 'index.html has official title with brand and contact info');
  assert(indexHtml.includes('name="robots" content="index, follow'), 'index.html has permissive robots index, follow tag');
  assert(indexHtml.includes('name="google-site-verification"'), 'index.html has Google Search Console verification meta tag');
  assert(indexHtml.includes('rel="canonical" href="https://him-ytra.vercel.app/"'), 'index.html has canonical HTTPS URL');
  assert(indexHtml.includes('property="og:site_name" content="HIM YTRA"'), 'index.html has og:site_name');
  assert(indexHtml.includes('name="twitter:card" content="summary_large_image"'), 'index.html has twitter:card summary_large_image');
  assert(indexHtml.includes('rel="preload" as="image"'), 'index.html has high priority preload for critical hero image');

  // 2. Validate JSON-LD in index.html
  const jsonLdMatches = [...indexHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert(jsonLdMatches.length >= 4, `index.html contains at least 4 JSON-LD schemas (found: ${jsonLdMatches.length})`);

  let parsedSchemas = [];
  jsonLdMatches.forEach((m, idx) => {
    try {
      const parsed = JSON.parse(m[1].trim());
      parsedSchemas.push(parsed);
    } catch (e) {
      assert(false, `JSON-LD Schema #${idx + 1} parses as valid JSON: ${e.message}`);
    }
  });

  const schemaTypes = parsedSchemas.map(s => s['@type']);
  assert(schemaTypes.includes('WebSite'), 'Contains WebSite schema');
  assert(schemaTypes.includes('TravelAgency'), 'Contains TravelAgency schema');
  assert(schemaTypes.includes('BreadcrumbList'), 'Contains BreadcrumbList schema');
  assert(schemaTypes.includes('FAQPage'), 'Contains FAQPage schema');

  // Check WebSite SearchAction
  const websiteSchema = parsedSchemas.find(s => s['@type'] === 'WebSite');
  assert(Boolean(websiteSchema?.potentialAction), 'WebSite schema contains SearchAction for Google Sitelinks Search Box');

  // 3. Validate sitemap.xml
  const sitemapPath = path.join(rootDir, 'public', 'sitemap.xml');
  assert(fs.existsSync(sitemapPath), 'public/sitemap.xml exists');
  const sitemapContent = fs.readFileSync(sitemapPath, 'utf-8');

  assert(sitemapContent.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), 'sitemap.xml has valid XML declaration');
  assert(sitemapContent.includes('<loc>https://him-ytra.vercel.app/</loc>'), 'sitemap.xml contains root URL');
  assert(sitemapContent.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'), 'sitemap.xml has Google Image Sitemap namespace');
  assert(sitemapContent.includes('<image:image>'), 'sitemap.xml includes image metadata tags');

  const locCount = (sitemapContent.match(/<loc>/g) || []).length;
  assert(locCount >= 50, `sitemap.xml contains comprehensive indexable URLs (found: ${locCount})`);

  // 4. Validate robots.txt
  const robotsPath = path.join(rootDir, 'public', 'robots.txt');
  assert(fs.existsSync(robotsPath), 'public/robots.txt exists');
  const robotsContent = fs.readFileSync(robotsPath, 'utf-8');
  assert(robotsContent.includes('Sitemap: https://him-ytra.vercel.app/sitemap.xml'), 'robots.txt declares official sitemap');
  assert(robotsContent.includes('Disallow: /api/'), 'robots.txt prevents crawling internal APIs');
  assert(robotsContent.includes('User-agent: Googlebot'), 'robots.txt has dedicated Googlebot directives');

  // 5. Validate 404 page
  const notFoundPath = path.join(rootDir, 'public', '404.html');
  assert(fs.existsSync(notFoundPath), 'public/404.html exists');
  const notFoundContent = fs.readFileSync(notFoundPath, 'utf-8');
  assert(notFoundContent.includes('404') && notFoundContent.includes('HIM YTRA'), '404.html is branded with HIM YTRA');

  // 6. Validate Prerendered Package Pages
  const samplePkgPath = path.join(rootDir, 'public', 'packages', 'pkg-himachal-magic', 'index.html');
  assert(fs.existsSync(samplePkgPath), 'Sample prerendered package page exists (pkg-himachal-magic)');
  if (fs.existsSync(samplePkgPath)) {
    const pkgHtml = fs.readFileSync(samplePkgPath, 'utf-8');
    assert(pkgHtml.includes('TouristTrip'), 'Package page contains TouristTrip JSON-LD');
    assert(pkgHtml.includes('BreadcrumbList'), 'Package page contains BreadcrumbList JSON-LD');
    assert(pkgHtml.includes('FAQPage'), 'Package page contains FAQPage JSON-LD');
    assert(pkgHtml.includes('rel="canonical"'), 'Package page has canonical link');
  }

  // 7. Validate Prerendered Destination Pages
  const sampleDestPath = path.join(rootDir, 'public', 'destinations', 'hp-manali', 'index.html');
  assert(fs.existsSync(sampleDestPath), 'Sample prerendered destination page exists (hp-manali)');
  if (fs.existsSync(sampleDestPath)) {
    const destHtml = fs.readFileSync(sampleDestPath, 'utf-8');
    assert(destHtml.includes('TouristDestination'), 'Destination page contains TouristDestination JSON-LD');
    assert(destHtml.includes('BreadcrumbList'), 'Destination page contains BreadcrumbList JSON-LD');
  }

  console.log(`\n========================================`);
  console.log(`Results: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runSEOVerification();
