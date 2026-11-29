import { useEffect } from 'react';
import { trackPageView } from '../lib/analytics';

const BASE_URL = 'https://him-ytra.vercel.app';
const DEFAULT_TITLE = 'HIM YTRA – Premium Himachal & Uttarakhand Tours & Travels | Founder Amit Verma +91 76199 17057';
const DEFAULT_DESC = 'HIM YTRA official travel portal. Founder: Amit Verma (+91 76199 17057). Premium Himalayan Travel Experiences. Discover handpicked Himachal, Uttarakhand, Kashmir, Ladakh holiday packages, cab rentals, and spiritual circuits.';
const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&h=630&q=85';

/**
 * Reusable dynamic SEO metadata and Schema.org injection component
 */
export default function SEOHead({
  title,
  description,
  canonical,
  image,
  type = 'website',
  packageData = null,
  destinationData = null,
  breadcrumbs = null,
  faqList = null
}) {
  const currentTitle = title || DEFAULT_TITLE;
  const currentDesc = description || DEFAULT_DESC;
  const currentUrl = canonical ? (canonical.startsWith('http') ? canonical : `${BASE_URL}${canonical}`) : BASE_URL;
  const currentImage = image ? (image.startsWith('http') ? image : `${BASE_URL}${image}`) : DEFAULT_IMAGE;

  useEffect(() => {
    if (typeof document === 'undefined') return;

    // 1. Update Title
    document.title = currentTitle;

    // Helper to set or update meta tag
    const setMeta = (attrName, attrVal, content) => {
      let tag = document.querySelector(`meta[${attrName}="${attrVal}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attrName, attrVal);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    // Helper to set or update link tag
    const setLink = (rel, href) => {
      let link = document.querySelector(`link[rel="${rel}"]`);
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', rel);
        document.head.appendChild(link);
      }
      link.setAttribute('href', href);
    };

    // 2. Standard Meta Tags
    setMeta('name', 'description', currentDesc);
    setLink('canonical', currentUrl);

    // 3. Open Graph Tags
    setMeta('property', 'og:site_name', 'HIM YTRA');
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:title', currentTitle);
    setMeta('property', 'og:description', currentDesc);
    setMeta('property', 'og:url', currentUrl);
    setMeta('property', 'og:image', currentImage);
    setMeta('property', 'og:image:width', '1200');
    setMeta('property', 'og:image:height', '630');
    setMeta('property', 'og:image:alt', currentTitle);

    // 4. Twitter Card
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', currentTitle);
    setMeta('name', 'twitter:description', currentDesc);
    setMeta('name', 'twitter:image', currentImage);

    // 5. Dynamic Structured Data (JSON-LD)
    const jsonLdGraph = [];

    // Add TouristTrip if viewing package
    if (packageData) {
      jsonLdGraph.push({
        '@context': 'https://schema.org',
        '@type': 'TouristTrip',
        'name': packageData.title,
        'description': packageData.desc || packageData.subtitle || currentDesc,
        'touristType': ['Pilgrims', 'Families', 'Couples', 'Adventure Enthusiasts'],
        'offers': {
          '@type': 'Offer',
          'price': String(packageData.discountedPrice || packageData.price || '9999'),
          'priceCurrency': 'INR',
          'availability': 'https://schema.org/InStock',
          'validFrom': '2026-01-01',
          'url': currentUrl
        },
        'provider': {
          '@type': 'TravelAgency',
          'name': 'HIM YTRA – Premium Himachal & Uttarakhand Tours & Travels',
          'telephone': '+917619917057',
          'email': 'amitpatel42203@gmail.com',
          'url': BASE_URL
        }
      });
    }

    // Add TouristDestination if viewing destination
    if (destinationData) {
      jsonLdGraph.push({
        '@context': 'https://schema.org',
        '@type': 'TouristDestination',
        'name': destinationData.name,
        'description': destinationData.description || destinationData.tagline || currentDesc,
        'containedInPlace': {
          '@type': 'State',
          'name': destinationData.state
        },
        'touristType': ['Families', 'Pilgrims', 'Couples', 'Trekkers']
      });
    }

    // Add Breadcrumbs schema
    if (breadcrumbs && breadcrumbs.length > 0) {
      jsonLdGraph.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': breadcrumbs.map((crumb, idx) => ({
          '@type': 'ListItem',
          'position': idx + 1,
          'name': crumb.name,
          'item': crumb.url.startsWith('http') ? crumb.url : `${BASE_URL}${crumb.url}`
        }))
      });
    }

    // Add FAQ schema if present
    if (faqList && faqList.length > 0) {
      jsonLdGraph.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        'mainEntity': faqList.map((faq) => ({
          '@type': 'Question',
          'name': faq.question,
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': faq.answer
          }
        }))
      });
    }

    // Inject JSON-LD Script tag into Head
    let scriptTag = document.getElementById('him-ytra-dynamic-ldjson');
    if (jsonLdGraph.length > 0) {
      if (!scriptTag) {
        scriptTag = document.createElement('script');
        scriptTag.id = 'him-ytra-dynamic-ldjson';
        scriptTag.type = 'application/ld+json';
        document.head.appendChild(scriptTag);
      }
      scriptTag.textContent = JSON.stringify(jsonLdGraph.length === 1 ? jsonLdGraph[0] : {
        '@context': 'https://schema.org',
        '@graph': jsonLdGraph
      }, null, 2);
    } else if (scriptTag) {
      scriptTag.remove();
    }

    // 6. Track Page View in Analytics
    trackPageView(window.location.pathname + window.location.search, currentTitle);

  }, [currentTitle, currentDesc, currentUrl, currentImage, type, packageData, destinationData, breadcrumbs, faqList]);

  return null; // Head-only manager component
}
