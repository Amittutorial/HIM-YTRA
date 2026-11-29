// Google Analytics 4 (GA4) Integration & Event Tracking for HIM YTRA
// Driven by VITE_GA_MEASUREMENT_ID in environment variables

const GA_MEASUREMENT_ID = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_GA_MEASUREMENT_ID) || '';

let isInitialized = false;

/**
 * Initialize Google Analytics 4 dynamically
 */
export function initGA() {
  if (typeof window === 'undefined') return;
  if (!GA_MEASUREMENT_ID) {
    // Analytics is inactive until user sets VITE_GA_MEASUREMENT_ID
    return;
  }
  if (isInitialized) return;

  try {
    // 1. Inject gtag.js script if not present
    if (!document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"]`)) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
      document.head.appendChild(script);
    }

    // 2. Initialize dataLayer
    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    window.gtag = gtag;

    gtag('js', new Date());
    gtag('config', GA_MEASUREMENT_ID, {
      send_page_view: false, // We manually dispatch pageviews for SPA state accuracy
      anonymize_ip: true,
      transport_type: 'beacon'
    });

    isInitialized = true;
    console.log(`[HIM YTRA Analytics] Initialized GA4 (${GA_MEASUREMENT_ID})`);
  } catch (err) {
    console.warn('[HIM YTRA Analytics] Initialization error:', err);
  }
}

/**
 * Dispatch Pageview to GA4
 * @param {string} path - URL path or query string
 * @param {string} title - Page title
 */
export function trackPageView(path = window.location.pathname + window.location.search, title = document.title) {
  if (typeof window === 'undefined') return;
  if (!isInitialized) initGA();
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_title: title,
      page_location: window.location.href
    });
  }
}

/**
 * Dispatch Custom Event to GA4
 * @param {string} action - Event action name
 * @param {object} params - Event parameters
 */
export function trackEvent(action, params = {}) {
  if (typeof window === 'undefined') return;
  if (!isInitialized) initGA();
  if (typeof window.gtag === 'function') {
    window.gtag('event', action, {
      ...params,
      platform: 'web',
      brand: 'HIM YTRA'
    });
  }
}

// Pre-defined High-Value Conversion Events

export function trackPackageView(pkg) {
  if (!pkg) return;
  trackEvent('view_item', {
    item_id: pkg.id,
    item_name: pkg.title,
    item_category: pkg.state || 'Himalayan Tour',
    price: pkg.discountedPrice || pkg.price || 0,
    currency: 'INR'
  });
}

export function trackBookingStart(pkg) {
  if (!pkg) return;
  trackEvent('begin_checkout', {
    item_id: pkg.id,
    item_name: pkg.title,
    price: pkg.discountedPrice || pkg.price || 0,
    currency: 'INR'
  });
}

export function trackBookingSuccess(bookingId, pkg, totalAmount) {
  trackEvent('purchase', {
    transaction_id: bookingId,
    value: totalAmount,
    currency: 'INR',
    items: [
      {
        item_id: pkg?.id || 'custom',
        item_name: pkg?.title || 'HIM YTRA Tour Booking',
        price: totalAmount,
        quantity: 1
      }
    ]
  });
}

export function trackInquiry(inquiryType, packageName = 'General Inquiry') {
  trackEvent('generate_lead', {
    inquiry_type: inquiryType,
    package_name: packageName,
    currency: 'INR'
  });
}

export function trackWhatsAppClick(source) {
  trackEvent('contact_whatsapp', {
    contact_method: 'WhatsApp',
    source_placement: source,
    recipient: '+917619917057'
  });
}

export function trackPhoneCallClick(source) {
  trackEvent('contact_phone', {
    contact_method: 'Phone Call',
    source_placement: source,
    recipient: '+917619917057'
  });
}

export function trackPdfDownload(bookingId) {
  trackEvent('file_download', {
    file_type: 'PDF Booking Voucher',
    booking_id: bookingId
  });
}
