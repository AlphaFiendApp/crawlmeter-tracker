/**
 * CrawlMeter Tracker v1.0.0
 * AI Crawler Detection and Tracking
 * https://crawlmeter.ai
 */

(function() {
  'use strict';

  // Get configuration from script tag
  const currentScript = document.currentScript || document.querySelector('script[data-api-key]');
  
  if (!currentScript) {
    console.warn('[CrawlMeter] Could not find script tag with data-api-key');
    return;
  }

  const config = {
    apiKey: currentScript.getAttribute('data-api-key'),
    websiteId: currentScript.getAttribute('data-website-id'),
    endpoint: 'https://fgvrrvfosgxfxqjkxpee.supabase.co/functions/v1/track'
  };

  // Validate configuration
  if (!config.apiKey || !config.websiteId) {
    console.warn('[CrawlMeter] Missing required attributes: data-api-key or data-website-id');
    return;
  }

  // Collect page data
  function collectPageData() {
    return {
      websiteId: config.websiteId,
      url: window.location.href,
      path: window.location.pathname,
      title: document.title,
      referrer: document.referrer || null,
      userAgent: navigator.userAgent,
      language: navigator.language || navigator.userLanguage,
      platform: navigator.platform,
      screenWidth: window.screen ? window.screen.width : 0,
      screenHeight: window.screen ? window.screen.height : 0,
      viewportWidth: window.innerWidth || 0,
      viewportHeight: window.innerHeight || 0,
      cookieEnabled: navigator.cookieEnabled,
      doNotTrack: navigator.doNotTrack || null,
      timestamp: new Date().toISOString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    };
  }

  // Send tracking data
  function sendTracking() {
    const data = collectPageData();
    
    // Try sendBeacon first (most reliable, works even when page unloads)
    if (navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const headers = new Headers();
      headers.append('X-API-Key', config.apiKey);
      
      // sendBeacon doesn't support custom headers, so we fall back to fetch
      sendWithFetch(data);
    } else {
      sendWithFetch(data);
    }
  }

  // Send with fetch (fallback method)
  function sendWithFetch(data) {
    fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': config.apiKey
      },
      body: JSON.stringify(data),
      keepalive: true // Ensures request completes even if page unloads
    }).then(function(response) {
      if (response.ok && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        return response.json();
      }
    }).then(function(result) {
      // Debug mode only on localhost
      if (result && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        console.log('[CrawlMeter] Tracked:', result.classification, result.botSource || 'human');
      }
    }).catch(function(error) {
      // Silent fail in production - don't break the user's website
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        console.warn('[CrawlMeter] Tracking failed:', error.message);
      }
    });
  }

  // Initialize tracking
  function init() {
    // Wait for page to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', sendTracking);
    } else {
      // DOM already loaded, send immediately
      sendTracking();
    }
  }

  // Start tracking
  init();

  // Expose minimal API for debugging
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    window.CrawlMeter = {
      version: '1.0.0',
      config: {
        websiteId: config.websiteId,
        endpoint: config.endpoint
      },
      test: sendTracking
    };
  }

})();
