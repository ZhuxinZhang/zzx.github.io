(() => {
  'use strict';

  const config = window.homepageAnalyticsConfig;
  if (!config || !config.enabled) return;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(config.websiteId)) return;

  let scriptUrl;
  try {
    scriptUrl = new URL(config.scriptUrl);
  } catch {
    return;
  }
  if (scriptUrl.protocol !== 'https:' || scriptUrl.username || scriptUrl.password) return;
  if (!Array.isArray(config.domains) || !config.domains.includes(window.location.hostname)) return;
  if (window.location.protocol !== 'https:') return;

  const preferenceKey = 'homepage-analytics';
  const idleTimeout = 60000;
  const reportInterval = 30000;
  const privacy = document.getElementById('analyticsPrivacy');
  const preference = document.getElementById('analyticsPreference');
  const privacySignal = document.getElementById('analyticsPrivacySignal');
  let optedOut = false;
  let scriptRequested = false;
  let trackerReady = false;
  let running = false;
  let pageviewSent = false;
  let pageActive = true;
  let visible = document.visibilityState === 'visible';
  let lastTick = 0;
  let lastInteraction = 0;
  let pendingMilliseconds = 0;
  let timer;

  try {
    optedOut = window.localStorage.getItem(preferenceKey) === 'denied';
  } catch {}

  function privacyBlocked() {
    const signals = [navigator.doNotTrack, window.doNotTrack];
    if (navigator.globalPrivacyControl === true || signals.some(value => value === '1' || value === 'yes')) return true;
    try {
      const disabled = window.localStorage.getItem('umami.disabled');
      return disabled === '1' || disabled === 'true';
    } catch {
      return false;
    }
  }

  function allowed() {
    return !optedOut && !privacyBlocked();
  }

  function referrerOrigin() {
    try {
      const referrer = new URL(document.referrer);
      return ['http:', 'https:'].includes(referrer.protocol) ? referrer.origin : '';
    } catch {
      return '';
    }
  }

  function send(name, data) {
    if (!trackerReady || !allowed() || typeof window.umami?.track !== 'function') return false;
    try {
      const request = window.umami.track(properties => ({
        ...properties,
        url: window.location.pathname,
        referrer: referrerOrigin(),
        ...(name ? { name, data } : {}),
      }));
      if (request && typeof request.catch === 'function') request.catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  function accountTime() {
    const now = performance.now();
    if (running && pageActive && visible) {
      pendingMilliseconds += Math.max(0, Math.min(now, lastInteraction + idleTimeout) - lastTick);
    }
    lastTick = now;
  }

  function reportTime(reason) {
    accountTime();
    if (!allowed()) {
      stop();
      return;
    }
    const seconds = Math.floor(pendingMilliseconds / 1000);
    if (seconds > 0 && send('active-time', { seconds, reason })) {
      pendingMilliseconds -= seconds * 1000;
    }
  }

  function start() {
    if (running || !trackerReady || !allowed()) return;
    if (!pageviewSent) pageviewSent = send();
    running = true;
    visible = document.visibilityState === 'visible';
    lastTick = performance.now();
    lastInteraction = lastTick;
    timer = window.setInterval(() => reportTime('interval'), reportInterval);
  }

  function stop() {
    running = false;
    pendingMilliseconds = 0;
    window.clearInterval(timer);
  }

  function requestTracker() {
    if (!allowed()) return;
    if (trackerReady) {
      start();
      return;
    }
    if (scriptRequested) return;
    scriptRequested = true;
    const script = document.createElement('script');
    script.src = scriptUrl.href;
    script.async = true;
    script.dataset.websiteId = config.websiteId;
    script.dataset.autoTrack = 'false';
    script.dataset.domains = config.domains.join(',');
    script.dataset.excludeSearch = 'true';
    script.dataset.excludeHash = 'true';
    script.dataset.doNotTrack = 'true';
    script.addEventListener('load', () => {
      trackerReady = typeof window.umami?.track === 'function';
      start();
    });
    document.head.appendChild(script);
  }

  if (privacy) privacy.hidden = false;
  if (preference) {
    preference.checked = allowed();
    preference.disabled = privacyBlocked();
    if (privacySignal) privacySignal.hidden = !privacyBlocked();
    preference.addEventListener('change', () => {
      optedOut = !preference.checked;
      try {
        if (optedOut) window.localStorage.setItem(preferenceKey, 'denied');
        else window.localStorage.removeItem(preferenceKey);
      } catch {}
      if (optedOut) stop();
      else requestTracker();
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!running) return;
    reportTime('visibility');
    visible = document.visibilityState === 'visible';
    if (visible) lastInteraction = performance.now();
  });

  for (const eventName of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart']) {
    document.addEventListener(eventName, () => {
      if (!running || !pageActive || document.visibilityState !== 'visible') return;
      accountTime();
      lastInteraction = performance.now();
    }, { passive: true });
  }

  window.addEventListener('pagehide', () => {
    if (running) reportTime('pagehide');
    pageActive = false;
  });

  window.addEventListener('pageshow', () => {
    pageActive = true;
    visible = document.visibilityState === 'visible';
    lastTick = performance.now();
    lastInteraction = lastTick;
  });

  function trackLink(event) {
    if (!running || !pageActive || event.defaultPrevented) return;
    if (event.type === 'auxclick' && event.button !== 1) return;
    const link = event.target?.closest?.('a[href]');
    if (!link) return;
    let destination;
    try {
      destination = new URL(link.href, window.location.href);
    } catch {
      return;
    }
    if (!['http:', 'https:'].includes(destination.protocol)) return;
    if (['doi.org', 'dx.doi.org'].includes(destination.hostname)) {
      try {
        const doi = decodeURIComponent(destination.pathname.replace(/^\//, ''));
        if (/^10\.\d{4,9}\/\S+$/.test(doi) && doi.length <= 500) send('doi-click', { doi });
      } catch {}
    } else if (link.dataset.analytics === 'cv') {
      send('cv-click', {});
    }
  }

  document.addEventListener('click', trackLink);
  document.addEventListener('auxclick', trackLink);
  requestTracker();
})();
