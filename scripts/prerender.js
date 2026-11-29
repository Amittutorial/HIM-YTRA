import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOUR_PACKAGES, DESTINATIONS, FAQS } from '../src/data/travelData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, '../public');
const distDir = path.resolve(__dirname, '../dist');

function writeBoth(subPath, content) {
  const pubTarget = path.join(publicDir, subPath);
  fs.mkdirSync(path.dirname(pubTarget), { recursive: true });
  fs.writeFileSync(pubTarget, content, 'utf-8');

  if (fs.existsSync(distDir)) {
    const distTarget = path.join(distDir, subPath);
    fs.mkdirSync(path.dirname(distTarget), { recursive: true });
    fs.writeFileSync(distTarget, content, 'utf-8');
  }
}

const TODAY_DATE = new Date().toISOString().split('T')[0];

console.log('🏔️ Starting HIM YTRA Advanced SEO & Pre-rendering Engine...');

// Build standard FAQ schema objects
const faqSchemaList = FAQS.slice(0, 6).map((faq) => ({
  '@type': 'Question',
  'name': faq.question,
  'acceptedAnswer': {
    '@type': 'Answer',
    'text': faq.answer
  }
}));

// ==========================================
// 1. Generate Static Pre-rendered Pages for Every Tour Package
// ==========================================
TOUR_PACKAGES.forEach((pkg) => {
  const canonicalUrl = `https://him-ytra.vercel.app/packages/${pkg.id}`;
  const interactiveUrl = `https://him-ytra.vercel.app/?pkg=${pkg.id}`;
  const ogImage = pkg.image || 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&h=630&q=85';
  const pageTitle = `${pkg.title} (${pkg.duration}) — ₹${pkg.discountedPrice?.toLocaleString('en-IN') || pkg.price} | HIM YTRA`;
  const metaDesc = `${pkg.desc || pkg.subtitle || ''} Experience ${pkg.title} across ${pkg.state}. Includes ${pkg.transport || 'private cab'}, hotel stays, meals & 24/7 mountain support. Founder: Amit Verma (+91 76199 17057).`;

  const itineraryHtml = (pkg.itinerary || [])
    .map(
      (day) => `
      <div style="margin-bottom: 1.5rem; padding: 1.25rem; background: #0f172a; border-radius: 1rem; border: 1px solid rgba(20, 184, 166, 0.2);">
        <h3 style="color: #2dd4bf; font-size: 1.15rem; margin-top: 0; margin-bottom: 0.5rem;">Day ${day.day}: ${day.title}</h3>
        <p style="color: #cbd5e1; font-size: 0.95rem; line-height: 1.6; margin: 0;">${day.desc}</p>
        ${day.meals ? `<div style="margin-top: 0.5rem; font-size: 0.85rem; color: #94a3b8;">🍽️ Meals Included: <strong>${day.meals}</strong> | 🏨 Stay: <strong>${day.stay || 'Premium Hotel'}</strong></div>` : ''}
      </div>
    `
    )
    .join('');

  const inclusionsHtml = (pkg.inclusions || [])
    .map((inc) => `<li style="margin-bottom: 0.5rem; color: #cbd5e1;">✅ ${inc}</li>`)
    .join('');

  const exclusionsHtml = (pkg.exclusions || [])
    .map((exc) => `<li style="margin-bottom: 0.5rem; color: #94a3b8;">❌ ${exc}</li>`)
    .join('');

  const packageJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TouristTrip',
        'name': pkg.title,
        'description': metaDesc,
        'touristType': ['Pilgrims', 'Families', 'Couples', 'Adventure Enthusiasts'],
        'offers': {
          '@type': 'Offer',
          'price': String(pkg.discountedPrice || pkg.price),
          'priceCurrency': 'INR',
          'availability': 'https://schema.org/InStock',
          'validFrom': '2026-01-01',
          'url': canonicalUrl
        },
        'provider': {
          '@type': 'TravelAgency',
          'name': 'HIM YTRA – Premium Himachal & Uttarakhand Tours & Travels',
          'founder': {
            '@type': 'Person',
            'name': 'Amit Verma',
            'telephone': '+917619917057'
          },
          'telephone': '+917619917057',
          'email': 'amitpatel42203@gmail.com',
          'url': 'https://him-ytra.vercel.app/'
        }
      },
      {
        '@type': 'BreadcrumbList',
        'itemListElement': [
          {
            '@type': 'ListItem',
            'position': 1,
            'name': 'Home',
            'item': 'https://him-ytra.vercel.app/'
          },
          {
            '@type': 'ListItem',
            'position': 2,
            'name': 'Tour Packages',
            'item': 'https://him-ytra.vercel.app/?section=packages'
          },
          {
            '@type': 'ListItem',
            'position': 3,
            'name': pkg.title,
            'item': canonicalUrl
          }
        ]
      },
      {
        '@type': 'FAQPage',
        'mainEntity': faqSchemaList
      }
    ]
  };

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <meta name="description" content="${metaDesc.replace(/"/g, '&quot;')}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <meta name="theme-color" content="#12372F" />
  <meta name="application-name" content="HIM YTRA" />
  <meta name="apple-mobile-web-app-title" content="HIM YTRA" />
  <meta name="author" content="Amit Verma (+91 76199 17057)" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" href="/mountain-logo.jpg" />
  <meta property="og:site_name" content="HIM YTRA" />

  <!-- Open Graph / Facebook / WhatsApp (1200x630) -->
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:title" content="${pageTitle.replace(/"/g, '&quot;')}" />
  <meta property="og:description" content="${metaDesc.replace(/"/g, '&quot;')}" />
  <meta property="og:image" content="${ogImage}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${pkg.title}" />

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${pageTitle.replace(/"/g, '&quot;')}" />
  <meta name="twitter:description" content="${metaDesc.replace(/"/g, '&quot;')}" />
  <meta name="twitter:image" content="${ogImage}" />

  <!-- Schema.org JSON-LD Structured Data (TouristTrip, BreadcrumbList, FAQPage) -->
  <script type="application/ld+json">
  ${JSON.stringify(packageJsonLd, null, 2)}
  </script>

  <style>
    body { font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #070b14; color: #f8fafc; margin: 0; padding: 0; line-height: 1.5; }
    .container { max-width: 900px; margin: 0 auto; padding: 2rem 1rem; }
    .breadcrumbs { font-size: 0.85rem; color: #94a3b8; margin-bottom: 1.5rem; display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .breadcrumbs a { color: #2dd4bf; text-decoration: none; font-weight: 500; }
    .breadcrumbs a:hover { text-decoration: underline; }
    .hero-img { width: 100%; max-height: 440px; object-fit: cover; border-radius: 1.5rem; margin-bottom: 2rem; border: 1px solid rgba(255,255,255,0.1); }
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 0.85rem 1.75rem; border-radius: 9999px; font-weight: 700; text-decoration: none; font-size: 0.95rem; cursor: pointer; transition: 0.2s; }
    .btn-primary { background: linear-gradient(135deg, #14b8a6, #10b981); color: #022c22; }
    .btn-secondary { background: #1e293b; color: #f8fafc; border: 1px solid rgba(255,255,255,0.15); }
    .badge { display: inline-block; padding: 0.35rem 0.85rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; background: rgba(20, 184, 166, 0.2); color: #2dd4bf; border: 1px solid rgba(20, 184, 166, 0.3); margin-right: 0.5rem; }
    .price-box { background: linear-gradient(135deg, #042f2e, #0f172a); border: 1px solid #14b8a6; padding: 1.5rem; border-radius: 1.25rem; margin: 2rem 0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    h1 { font-size: 2.25rem; font-weight: 900; margin: 0.75rem 0; letter-spacing: -0.025em; }
    h2 { font-size: 1.6rem; font-weight: 800; color: #ffffff; margin-top: 2rem; }
  </style>

  <script>
    // Progressive Enhancement: Redirect human visitors to the interactive React experience
    if (typeof window !== 'undefined' && !navigator.userAgent.match(/bot|crawl|spider|slurp|facebookexternalhit|whatsapp|googlebot|bingbot/i)) {
      window.location.replace('/?pkg=${pkg.id}');
    }
  </script>
</head>
<body>
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a> <span>›</span>
      <a href="/?section=packages">Tour Packages</a> <span>›</span>
      <span style="color: #cbd5e1;">${pkg.title}</span>
    </nav>

    <div>
      <span class="badge">${pkg.state}</span>
      <span class="badge">⏱️ ${pkg.duration}</span>
      ${pkg.badge ? `<span class="badge" style="background: rgba(245, 158, 11, 0.2); color: #fbbf24; border-color: rgba(245, 158, 11, 0.3);">${pkg.badge}</span>` : ''}
    </div>

    <h1>${pkg.title}</h1>
    <p style="color: #94a3b8; font-size: 1.1rem; margin-top: 0;">📍 Route: <strong>${pkg.route}</strong></p>

    <img src="${ogImage}" alt="${pkg.title} - HIM YTRA Himalayan Tour" class="hero-img" width="900" height="440" />

    <div class="price-box">
      <div>
        <div style="color: #94a3b8; font-size: 0.85rem; text-transform: uppercase;">Starting All-Inclusive Price</div>
        <div style="font-size: 2rem; font-weight: 900; color: #ffffff;">
          ₹${pkg.discountedPrice?.toLocaleString('en-IN') || pkg.price}
          <span style="font-size: 0.9rem; font-weight: 400; color: #94a3b8;"> / person (Taxes Included)</span>
        </div>
      </div>
      <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
        <a href="https://wa.me/917619917057?text=${encodeURIComponent(`Hi HIM YTRA! I want to inquire about "${pkg.title}" (₹${pkg.discountedPrice}/person). Please share details!`)}" class="btn btn-primary">
          💬 WhatsApp Inquiry
        </a>
        <a href="${interactiveUrl}" class="btn btn-secondary">
          ✨ Open Interactive Itinerary
        </a>
      </div>
    </div>

    <h2>Day-by-Day Himalayan Itinerary</h2>
    <div style="margin-top: 1rem;">
      ${itineraryHtml}
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; margin-top: 2rem;">
      <div style="background: #0f172a; padding: 1.5rem; border-radius: 1.25rem; border: 1px solid rgba(255,255,255,0.08);">
        <h3 style="color: #2dd4bf; margin-top: 0;">What is Included</h3>
        <ul style="padding-left: 1.25rem; margin: 0;">
          ${inclusionsHtml}
        </ul>
      </div>

      <div style="background: #0f172a; padding: 1.5rem; border-radius: 1.25rem; border: 1px solid rgba(255,255,255,0.08);">
        <h3 style="color: #f87171; margin-top: 0;">What is Excluded</h3>
        <ul style="padding-left: 1.25rem; margin: 0;">
          ${exclusionsHtml}
        </ul>
      </div>
    </div>

    <div style="margin-top: 2.5rem; padding: 1.5rem; background: #042f2e; border-radius: 1.25rem; border: 1px solid #0d9488;">
      <h3 style="margin-top: 0; color: #5eead4;">Pickup Points & Mountain Altitude Health Advice</h3>
      <p style="color: #ccfbf1; font-size: 0.95rem;">
        <strong>Pickup Points:</strong> Delhi NCR (Airport / Railway Stations), Chandigarh, Kalka, Haridwar, Dehradun.<br />
        <strong>Mountain Safety:</strong> Dedicated local driver with 10+ years experience on snow and mountain hairpin bends. Keep yourself hydrated, carry warm thermal layers, and take rest during initial ascent.
      </p>
      <p style="margin-bottom: 0;">
        <strong>Helpline:</strong> <a href="tel:+917619917057" style="color: #ffffff; font-weight: bold;">+91 76199 17057</a> | <strong>Email:</strong> amitpatel42203@gmail.com
      </p>
    </div>

    <footer style="margin-top: 4rem; padding-top: 2rem; border-top: 1px solid rgba(255,255,255,0.1); color: #64748b; font-size: 0.85rem; text-align: center;">
      <p>© 2026 HIM YTRA Tours & Travels. Founder: Amit Verma (+91 76199 17057). Registered Travel Agency (HP-TO-2024-8841). GSTIN: 02AAACH7891K1Z5. Himachal Pradesh & Uttarakhand Specialist.</p>
    </footer>
  </div>
</body>
</html>`;

  writeBoth(path.join('packages', pkg.id, 'index.html'), html);
});

console.log(`✅ Pre-rendered ${TOUR_PACKAGES.length} individual tour package pages!`);

// ==========================================
// 2. Generate Static Pre-rendered Pages for Every Destination
// ==========================================
DESTINATIONS.forEach((dest) => {
  const canonicalUrl = `https://him-ytra.vercel.app/destinations/${dest.id}`;
  const interactiveUrl = `https://him-ytra.vercel.app/?dest=${dest.id}`;
  const ogImage = dest.image || 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&h=630&q=85';
  const pageTitle = `${dest.name} Tour Packages, Cabs & Travel Guide (${dest.state}) — HIM YTRA`;
  const metaDesc = `Explore ${dest.name} in ${dest.state}. ${dest.tagline || ''}. Altitude: ${dest.altitude || 'Himalayas'}. Best time to visit: ${dest.bestTime}. Starting ₹${dest.startingPrice?.toLocaleString('en-IN') || '4,999'} per person. Founder: Amit Verma (+91 76199 17057).`;

  const highlightsHtml = (dest.highlights || [])
    .map((h) => `<li style="margin-bottom: 0.5rem; color: #cbd5e1;">⭐ ${h}</li>`)
    .join('');

  const destJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TouristDestination',
        'name': dest.name,
        'description': dest.description || metaDesc,
        'containedInPlace': {
          '@type': 'State',
          'name': dest.state
        },
        'touristType': ['Families', 'Pilgrims', 'Couples', 'Trekkers']
      },
      {
        '@type': 'BreadcrumbList',
        'itemListElement': [
          {
            '@type': 'ListItem',
            'position': 1,
            'name': 'Home',
            'item': 'https://him-ytra.vercel.app/'
          },
          {
            '@type': 'ListItem',
            'position': 2,
            'name': 'Himalayan Destinations',
            'item': 'https://him-ytra.vercel.app/?section=destinations'
          },
          {
            '@type': 'ListItem',
            'position': 3,
            'name': dest.name,
            'item': canonicalUrl
          }
        ]
      },
      {
        '@type': 'FAQPage',
        'mainEntity': faqSchemaList
      }
    ]
  };

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <meta name="description" content="${metaDesc.replace(/"/g, '&quot;')}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <meta name="theme-color" content="#12372F" />
  <meta name="application-name" content="HIM YTRA" />
  <meta name="apple-mobile-web-app-title" content="HIM YTRA" />
  <meta name="author" content="Amit Verma (+91 76199 17057)" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" href="/mountain-logo.jpg" />
  <meta property="og:site_name" content="HIM YTRA" />

  <!-- Open Graph / Facebook / WhatsApp (1200x630) -->
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:title" content="${pageTitle.replace(/"/g, '&quot;')}" />
  <meta property="og:description" content="${metaDesc.replace(/"/g, '&quot;')}" />
  <meta property="og:image" content="${ogImage}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${dest.name}" />

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${pageTitle.replace(/"/g, '&quot;')}" />
  <meta name="twitter:description" content="${metaDesc.replace(/"/g, '&quot;')}" />
  <meta name="twitter:image" content="${ogImage}" />

  <!-- Schema.org JSON-LD Structured Data (TouristDestination, BreadcrumbList, FAQPage) -->
  <script type="application/ld+json">
  ${JSON.stringify(destJsonLd, null, 2)}
  </script>

  <style>
    body { font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #070b14; color: #f8fafc; margin: 0; padding: 0; line-height: 1.5; }
    .container { max-width: 900px; margin: 0 auto; padding: 2rem 1rem; }
    .breadcrumbs { font-size: 0.85rem; color: #94a3b8; margin-bottom: 1.5rem; display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .breadcrumbs a { color: #2dd4bf; text-decoration: none; font-weight: 500; }
    .breadcrumbs a:hover { text-decoration: underline; }
    .hero-img { width: 100%; max-height: 440px; object-fit: cover; border-radius: 1.5rem; margin-bottom: 2rem; border: 1px solid rgba(255,255,255,0.1); }
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 0.85rem 1.75rem; border-radius: 9999px; font-weight: 700; text-decoration: none; font-size: 0.95rem; cursor: pointer; transition: 0.2s; }
    .btn-primary { background: linear-gradient(135deg, #14b8a6, #10b981); color: #022c22; }
    .btn-secondary { background: #1e293b; color: #f8fafc; border: 1px solid rgba(255,255,255,0.15); }
    .badge { display: inline-block; padding: 0.35rem 0.85rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; background: rgba(20, 184, 166, 0.2); color: #2dd4bf; border: 1px solid rgba(20, 184, 166, 0.3); margin-right: 0.5rem; }
    .price-box { background: linear-gradient(135deg, #042f2e, #0f172a); border: 1px solid #14b8a6; padding: 1.5rem; border-radius: 1.25rem; margin: 2rem 0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    h1 { font-size: 2.25rem; font-weight: 900; margin: 0.75rem 0; letter-spacing: -0.025em; }
    h2 { font-size: 1.6rem; font-weight: 800; color: #ffffff; margin-top: 2rem; }
  </style>

  <script>
    if (typeof window !== 'undefined' && !navigator.userAgent.match(/bot|crawl|spider|slurp|facebookexternalhit|whatsapp|googlebot|bingbot/i)) {
      window.location.replace('/?dest=${dest.id}');
    }
  </script>
</head>
<body>
  <div class="container">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a> <span>›</span>
      <a href="/?section=destinations">Himalayan Destinations</a> <span>›</span>
      <span style="color: #cbd5e1;">${dest.name}</span>
    </nav>

    <div>
      <span class="badge">${dest.state}</span>
      <span class="badge">🏔️ Altitude: ${dest.altitude || 'Himalayan Ridge'}</span>
      <span class="badge" style="background: rgba(56, 189, 248, 0.2); color: #38bdf8; border-color: rgba(56, 189, 248, 0.3);">🗓️ Best Time: ${dest.bestTime}</span>
    </div>

    <h1>${dest.name}</h1>
    <p style="color: #94a3b8; font-size: 1.1rem; margin-top: 0;"><em>"${dest.tagline}"</em></p>

    <img src="${ogImage}" alt="${dest.name} - HIM YTRA Travel Guide" class="hero-img" width="900" height="440" />

    <p style="font-size: 1.1rem; color: #cbd5e1; line-height: 1.7;">${dest.description || ''}</p>

    <div class="price-box">
      <div>
        <div style="color: #94a3b8; font-size: 0.85rem; text-transform: uppercase;">Tour Packages Available</div>
        <div style="font-size: 2rem; font-weight: 900; color: #ffffff;">
          Starting ₹${dest.startingPrice?.toLocaleString('en-IN') || '4,999'}
          <span style="font-size: 0.9rem; font-weight: 400; color: #94a3b8;"> / person</span>
        </div>
      </div>
      <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
        <a href="https://wa.me/917619917057?text=${encodeURIComponent(`Hi HIM YTRA! I want to plan a tour to ${dest.name} (${dest.state}). Please send available packages and cab options!`)}" class="btn btn-primary">
          💬 Plan on WhatsApp
        </a>
        <a href="${interactiveUrl}" class="btn btn-secondary">
          ✨ View Packages on HIM YTRA
        </a>
      </div>
    </div>

    <h2>Top Attractions & Sightseeing Highlights</h2>
    <ul style="padding-left: 1.25rem; font-size: 1.05rem; line-height: 1.8;">
      ${highlightsHtml}
    </ul>

    <footer style="margin-top: 4rem; padding-top: 2rem; border-top: 1px solid rgba(255,255,255,0.1); color: #64748b; font-size: 0.85rem; text-align: center;">
      <p>© 2026 HIM YTRA Tours & Travels. Founder: Amit Verma (+91 76199 17057). Registered Travel Agency (HP-TO-2024-8841). GSTIN: 02AAACH7891K1Z5. Himachal Pradesh & Uttarakhand Specialist.</p>
    </footer>
  </div>
</body>
</html>`;

  writeBoth(path.join('destinations', dest.id, 'index.html'), html);
});

console.log(`✅ Pre-rendered ${DESTINATIONS.length} individual destination pages!`);

// ==========================================
// 3. Generate Comprehensive XML Sitemap (sitemap.xml)
// ==========================================
console.log('🗺️ Generating comprehensive XML sitemap with Google Image extensions...');

let sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <!-- Core Website URLs -->
  <url>
    <loc>https://him-ytra.vercel.app/</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&amp;fit=crop&amp;w=1200&amp;h=630&amp;q=85</image:loc>
      <image:title>HIM YTRA – Premium Himachal &amp; Uttarakhand Tours &amp; Travels</image:title>
    </image:image>
  </url>
  <url>
    <loc>https://him-ytra.vercel.app/?section=packages</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>https://him-ytra.vercel.app/?section=destinations</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://him-ytra.vercel.app/?section=chardham</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>https://him-ytra.vercel.app/?section=cab-calculator</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>
  <url>
    <loc>https://him-ytra.vercel.app/?section=weather-alerts</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
  </url>
  <url>
    <loc>https://him-ytra.vercel.app/?section=fleet</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://him-ytra.vercel.app/?section=reviews</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://him-ytra.vercel.app/?section=faq</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://him-ytra.vercel.app/?section=contact</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.85</priority>
  </url>
`;

// Add Tour Packages to Sitemap (Both Clean /packages/:id and /?pkg=:id)
TOUR_PACKAGES.forEach((pkg) => {
  const cleanUrl = `https://him-ytra.vercel.app/packages/${pkg.id}`;
  const queryUrl = `https://him-ytra.vercel.app/?pkg=${pkg.id}`;
  const escapedImg = (pkg.image || '').replace(/&/g, '&amp;');
  const escapedTitle = (pkg.title || '').replace(/&/g, '&amp;');

  sitemapXml += `  <url>
    <loc>${cleanUrl}</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
    ${escapedImg ? `<image:image>
      <image:loc>${escapedImg}</image:loc>
      <image:title>${escapedTitle}</image:title>
    </image:image>` : ''}
  </url>
  <url>
    <loc>${queryUrl}</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>
`;
});

// Add Destinations to Sitemap (Both Clean /destinations/:id and /?dest=:id)
DESTINATIONS.forEach((dest) => {
  const cleanUrl = `https://him-ytra.vercel.app/destinations/${dest.id}`;
  const queryUrl = `https://him-ytra.vercel.app/?dest=${dest.id}`;
  const escapedImg = (dest.image || '').replace(/&/g, '&amp;');
  const escapedName = (dest.name || '').replace(/&/g, '&amp;');

  sitemapXml += `  <url>
    <loc>${cleanUrl}</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
    ${escapedImg ? `<image:image>
      <image:loc>${escapedImg}</image:loc>
      <image:title>${escapedName}</image:title>
    </image:image>` : ''}
  </url>
  <url>
    <loc>${queryUrl}</loc>
    <lastmod>${TODAY_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
`;
});

sitemapXml += `</urlset>`;

writeBoth('sitemap.xml', sitemapXml);
console.log('✅ sitemap.xml generated and updated successfully!');

// ==========================================
// 4. Generate Branded 404 Error Page (404.html)
// ==========================================
const notFoundHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>404: Page Not Found — HIM YTRA | Premium Himalayan Tours</title>
  <meta name="description" content="The page you are looking for has been moved or does not exist. Explore verified Himachal, Uttarakhand, Kashmir &amp; Ladakh holiday packages on HIM YTRA." />
  <meta name="robots" content="noindex, follow" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta name="theme-color" content="#12372F" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      min-height: 100vh;
      background-color: #070b14;
      color: #f8fafc;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 1.5rem;
    }
    .card {
      max-width: 600px;
      width: 100%;
      background: linear-gradient(180deg, rgba(15, 23, 42, 0.9) 0%, rgba(4, 47, 46, 0.6) 100%);
      border: 1px solid rgba(20, 184, 166, 0.3);
      border-radius: 2rem;
      padding: 3rem 2rem;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
    }
    .badge {
      display: inline-block;
      padding: 0.4rem 1rem;
      border-radius: 9999px;
      font-size: 0.8rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      background: rgba(239, 68, 68, 0.15);
      color: #f87171;
      border: 1px solid rgba(239, 68, 68, 0.3);
      margin-bottom: 1.5rem;
    }
    h1 {
      font-size: 4rem;
      margin: 0;
      font-weight: 900;
      background: linear-gradient(135deg, #2dd4bf, #10b981);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      line-height: 1;
    }
    h2 {
      font-size: 1.5rem;
      margin-top: 0.75rem;
      color: #ffffff;
    }
    p {
      color: #94a3b8;
      font-size: 1rem;
      line-height: 1.6;
      margin: 1.25rem 0 2rem;
    }
    .actions {
      display: flex;
      gap: 1rem;
      justify-content: center;
      flex-wrap: wrap;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.85rem 1.75rem;
      border-radius: 9999px;
      font-weight: 700;
      text-decoration: none;
      font-size: 0.95rem;
      transition: 0.2s;
    }
    .btn-primary {
      background: linear-gradient(135deg, #14b8a6, #10b981);
      color: #022c22;
    }
    .btn-secondary {
      background: #1e293b;
      color: #f8fafc;
      border: 1px solid rgba(255, 255, 255, 0.15);
    }
    .contact-line {
      margin-top: 2rem;
      font-size: 0.85rem;
      color: #64748b;
    }
    .contact-line a {
      color: #2dd4bf;
      text-decoration: none;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Error 404 • Lost in the Mountains</div>
    <h1>404</h1>
    <h2>Mountain Trail Not Found</h2>
    <p>
      The Himalayan route or page you are looking for might have been moved, renamed, or is temporarily unavailable. Let us guide you back to safety.
    </p>
    <div class="actions">
      <a href="/" class="btn btn-primary">🏔️ Back to HIM YTRA Home</a>
      <a href="/?section=packages" class="btn btn-secondary">🎒 Browse Tour Packages</a>
    </div>
    <div class="contact-line">
      Need instant assistance? Call Founder Amit Verma: <a href="tel:+917619917057">+91 76199 17057</a>
    </div>
  </div>
</body>
</html>`;

writeBoth('404.html', notFoundHtml);
console.log('✅ Branded 404.html created successfully!');
console.log('🎉 Pre-rendering, XML Sitemap & 404 engine completed successfully!');
