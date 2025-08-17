// Minimal content script: inject a Convert button on FlightAware pages
(function init() {
  if (window.__fa_sb_injected__) return;
  window.__fa_sb_injected__ = true;

  // Styles are injected via manifest's content_scripts.css

  // Try to find a top bar/header to place the button, fallback to body
  function getInsertionPoint() {
    const selectors = [
      '.flightPageSummaryWidgetsBottom',
      'header',
      '#header',
      '.header',
      '.fa-header',
      '#app-bar',
      'nav',
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return document.body;
  }

  function createButton() {
    const btn = document.createElement('button');
    const base64Image = `data:image/jpeg;base64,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`;
    btn.className = 'fa-sb-button';
    btn.type = 'button';
    btn.title = 'Convert to SimBrief';
    btn.style.padding = '0px'
    btn.style.appearance = 'none'
    btn.style.lineHeight = '0px'
    btn.style.borderRadius = '6px';
    btn.style.overflow = 'hidden'
    btn.style.marginRight = '9px';
    btn.style.width = 'auto'
    btn.style.height = '100%'
    btn.style.border = 'none'
    btn.style.cursor = 'pointer'

    const img = document.createElement('img')
    img.style.width = 'auto';
    img.style.height = '100%'

    img.setAttribute('src', base64Image)
    btn.appendChild(img)
    btn.addEventListener('click', () => {
      try {
        const extracted = typeof window.FASB_extract === 'function' ? window.FASB_extract() : null;
        if (!extracted) throw new Error('Extractor not available.');
        const url = typeof window.FASB_buildSimbriefUrl === 'function' ? window.FASB_buildSimbriefUrl(extracted) : '';
        if (!url) throw new Error('Failed to build SimBrief URL.');
        // Open in a new tab
        window.open(url, '_blank');
      } catch (err) {
        console.error('[fa→sb] conversion failed:', err);
        alert('Failed to build SimBrief link. See console for details.');
      }
    });
    return btn;
  }

  // Heuristic: only show button on a live flight detail page with sufficient data
  function hasFlightData() {
    try {
      if (!/\/live\/flight\//.test(location.pathname)) return false;
      if (typeof window.FASB_extract !== 'function') return false;
      const ex = window.FASB_extract();
      if (!ex) return false;
      const hasCallsign = !!(ex.callsign && (ex.callsign.callsign || ex.callsign.flightId));
      const hasAirports = !!(ex.airports && (ex.airports.origin?.iata || ex.airports.origin?.icao) && (ex.airports.destination?.iata || ex.airports.destination?.icao));
      return hasCallsign && hasAirports;
    } catch (e) {
      return false;
    }
  }

  function injectButton() {
    if (!hasFlightData()) return; // don't inject if not a flight page with data
    if (document.querySelector('.fa-sb-button')) return; // already present
    const host = getInsertionPoint();
    const container = document.createElement('div');
    container.className = 'fa-sb-container';
    container.appendChild(createButton());
    host.insertBefore(container, host.firstChild);
  }

  function removeButtonIfInvalid() {
    if (hasFlightData()) return; // still valid
    const existing = document.querySelector('.fa-sb-container');
    if (existing) existing.remove();
  }

  function update() {
    // Try inject; if conditions no longer met remove
    if (hasFlightData()) injectButton(); else removeButtonIfInvalid();
  }

  // Debounce rapid mutation bursts
  let scheduled = false;
  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      update();
    });
  }

  // Initial attempt
  update();
  const obs = new MutationObserver(scheduleUpdate);
  obs.observe(document.documentElement, { subtree: true, childList: true });
})();
