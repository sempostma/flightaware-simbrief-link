/* global window */
// SimBrief URL builder. Exposes window.FASB_buildSimbriefUrl(extracted)
(function attachBuilder() {
  if (window.FASB_buildSimbriefUrl) return;

  function pad(n) { return String(n).padStart(2, '0'); }

  function formatDateDDMMMYY(date) {
    // Expects a Date in UTC context; uses UTC fields
    const day = pad(date.getUTCDate());
    const mon = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][date.getUTCMonth()];
    const yr = String(date.getUTCFullYear()).slice(-2);
    return `${day}${mon}${yr}`;
  }

  function durationFromStrings(depISO, arrISO) {
    if (!depISO || !arrISO) return null;
    const dep = new Date(depISO);
    const arr = new Date(arrISO);
    const ms = arr - dep;
    if (!Number.isFinite(ms) || ms <= 0) return null;
    const totalMin = Math.round(ms / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return { h, m };
  }

  function durationFromText(txt) {
    // e.g., "1h 46m" -> {h:1,m:46}
    if (!txt) return null;
    const m = txt.match(/(\d+)\s*h\s*(\d+)?\s*m?/i);
    if (!m) return null;
    return { h: parseInt(m[1] || '0', 10), m: parseInt(m[2] || '0', 10) };
  }

  function chooseIcaoOrIata(code) {
    if (!code) return '';
    return /^[A-Z]{4}$/.test(code) ? code : code; // prefer ICAO if provided, otherwise return as-is
  }

  function build(extracted) {
    if (!extracted) return '';

    const params = new URLSearchParams();

    // Airline + flight number from callsign when available
    const airline = extracted.callsign?.airline || '';
    const fltnum = extracted.callsign?.fltnum || '';
    if (airline) params.set('airline', airline);
    if (fltnum) params.set('fltnum', fltnum);

    // Callsign (full) as separate param for SimBrief
    if (extracted.callsign?.callsign) params.set('callsign', extracted.callsign.callsign);

    // Aircraft
    if (extracted.aircraft?.type) params.set('type', extracted.aircraft.type);
    if (extracted.aircraft?.registration) params.set('reg', extracted.aircraft.registration);

    // Airports (prefer ICAO when available)
    const orig = chooseIcaoOrIata(extracted.airports?.origin?.icao || extracted.airports?.origin?.iata || '');
    const dest = chooseIcaoOrIata(extracted.airports?.destination?.icao || extracted.airports?.destination?.iata || '');
    if (orig) params.set('orig', orig);
    if (dest) params.set('dest', dest);

    // Date + departure time (UTC)
    // const depUTC = extracted.times?.depUTC;
    // if (depUTC?.dateISO) {
    //   const d = new Date(depUTC.dateISO);
    //   params.set('date', formatDateDDMMMYY(d));
    //   params.set('deph', String(depUTC.hourZ));
    //   params.set('depm', String(depUTC.minuteZ));
    // }

    // Duration (scheduled time enroute)
    // let dur = durationFromText(extracted.duration);
    // if (!dur && extracted.times?.depUTC?.dateISO && extracted.times?.arrUTC?.dateISO) {
    //   dur = durationFromStrings(extracted.times.depUTC.dateISO, extracted.times.arrUTC.dateISO);
    // }
    // if (dur) {
    //   params.set('steh', String(dur.h));
    //   params.set('stem', String(dur.m));
    // }

    // Route (if we ever parse one later)
    if (extracted.route) params.set('route', extracted.route);

    // Extra metadata for future reference
    const remarks = [
      `SRC: ${extracted.source}`,
      extracted.url ? `URL: ${extracted.url}` : '',
      extracted.operator?.operator ? `OPR: ${extracted.operator.operator}` : '',
      extracted.operator?.callsignName ? `OPR_CALLSIGN: ${extracted.operator.callsignName}` : '',
      extracted.aircraft?.typeVerbose ? `ACFT: ${extracted.aircraft.typeVerbose}` : '',
    ].filter(Boolean).join(' | ');
    if (remarks) params.set('manualrmk', remarks);

    // Allow passing a static id to tie back to source if desired
    if (extracted.callsign?.flightId) params.set('static_id', extracted.callsign.flightId);

    const url = `https://dispatch.simbrief.com/options/custom?${params.toString()}`;
    return url;
  }

  window.FASB_buildSimbriefUrl = build;
})();
