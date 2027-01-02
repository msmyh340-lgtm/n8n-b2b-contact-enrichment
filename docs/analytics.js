(function () {
  'use strict';

  var MEASUREMENT_ID = 'G-WP22YLF34T';
  var CONSENT_KEY = 'p003_analytics_consent';
  var gaLoaded = false;
  var clickBound = false;
  var lastTrackedKey = '';
  var lastTrackedAt = 0;

  function readConsent() {
    try {
      return window.localStorage.getItem(CONSENT_KEY);
    } catch (_) {
      return null;
    }
  }

  function writeConsent(value) {
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
    } catch (_) {
      // Ignore storage restrictions
    }
  }

  function classifyOutboundEvent(href) {
    var parsed;
    try {
      parsed = new URL(href, window.location.href);
    } catch (_) {
      return null;
    }
    var host = parsed.hostname.toLowerCase();
    var pathname = parsed.pathname;

    if ((host === 'apify.com' || host.endsWith('.apify.com')) && pathname.indexOf('business-website-contact-extractor') !== -1) {
      return {
        eventName: 'click_apify_actor',
        destinationUrl: parsed.origin + parsed.pathname,
        ctaSlot: parsed.searchParams.get('utm_content') || 'inline',
      };
    }

    if ((host === 'n8n.io' || host.endsWith('.n8n.io')) && pathname.indexOf('/workflows/24767') !== -1) {
      return {
        eventName: 'click_n8n_template',
        destinationUrl: parsed.origin + parsed.pathname,
        ctaSlot: parsed.searchParams.get('utm_content') || 'inline',
      };
    }

    if (host === 'github.com' && pathname.toLowerCase().indexOf('/msmyh340-lgtm/n8n-b2b-contact-enrichment') === 0) {
      return {
        eventName: 'click_github_workflow',
        destinationUrl: parsed.origin + parsed.pathname,
        ctaSlot: pathname.indexOf('workflow.json') !== -1 ? 'workflow_json' : 'repo_link',
      };
    }

    return null;
  }

  function bindOutboundTracking() {
    if (clickBound) return;
    clickBound = true;

    document.addEventListener('click', function (ev) {
      if (readConsent() !== 'granted' || typeof window.gtag !== 'function') return;
      if (ev.defaultPrevented || ev.button !== 0) return;

      var target = ev.target;
      var anchor = target && typeof target.closest === 'function' ? target.closest('a[href]') : null;
      if (!anchor) return;

      var match = classifyOutboundEvent(anchor.getAttribute('href') || '');
      if (!match) return;

      var now = Date.now();
      var dedupeKey = match.eventName + '|' + match.destinationUrl;
      if (dedupeKey === lastTrackedKey && now - lastTrackedAt < 800) {
        return;
      }
      lastTrackedKey = dedupeKey;
      lastTrackedAt = now;

      window.gtag('event', match.eventName, {
        source_page: window.location.pathname,
        destination_url: match.destinationUrl,
        cta_slot: match.ctaSlot,
        transport_type: 'beacon',
      });
    });
  }

  function loadGa4() {
    if (gaLoaded) {
      if (typeof window.gtag === 'function') {
        window.gtag('consent', 'update', { analytics_storage: 'granted' });
      }
      bindOutboundTracking();
      return;
    }
    gaLoaded = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
    });
    window.gtag('js', new Date());
    window.gtag('config', MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      transport_type: 'beacon',
    });

    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(MEASUREMENT_ID);
    document.head.appendChild(script);

    bindOutboundTracking();
  }

  function removeBanner() {
    var existing = document.getElementById('consent-banner');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
  }

  function showBanner() {
    if (document.getElementById('consent-banner')) return;

    var banner = document.createElement('aside');
    banner.id = 'consent-banner';
    banner.className = 'consent-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Analytics consent');

    banner.innerHTML =
      '<div class="consent-inner">' +
        '<p class="consent-text">' +
          '<strong>Privacy-first analytics:</strong> We use Google Analytics 4 (no personal data) to measure page visits and outbound clicks to Apify, n8n, and GitHub. No analytics script loads unless you accept.' +
        '</p>' +
        '<div class="consent-actions">' +
          '<button type="button" id="consent-accept" class="btn btn-primary consent-btn">Accept analytics</button>' +
          '<button type="button" id="consent-decline" class="btn btn-secondary consent-btn">Decline</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(banner);

    var acceptBtn = document.getElementById('consent-accept');
    var declineBtn = document.getElementById('consent-decline');

    if (acceptBtn) {
      acceptBtn.addEventListener('click', function () {
        writeConsent('granted');
        removeBanner();
        loadGa4();
      });
    }

    if (declineBtn) {
      declineBtn.addEventListener('click', function () {
        writeConsent('denied');
        if (typeof window.gtag === 'function') {
          window.gtag('consent', 'update', { analytics_storage: 'denied' });
        }
        removeBanner();
      });
    }
  }

  function init() {
    var saved = readConsent();
    if (saved === 'granted') {
      loadGa4();
    } else if (saved !== 'denied') {
      showBanner();
    }

    var settingsBtn = document.getElementById('analytics-settings-btn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', function (ev) {
        ev.preventDefault();
        showBanner();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
