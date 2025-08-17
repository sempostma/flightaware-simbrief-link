/* global window, document */
// FlightAware page extractor. Collects as much info as possible for current page.
// Exposes: window.FASB_extract()
(function attachExtractor() {
  if (window.FASB_extract) return;

  function text(el) {
    return (el && (el.textContent || '').trim()) || '';
  }

  function q(sel, root = document) {
    return root.querySelector(sel);
  }

  function qa(sel, root = document) {
    return Array.from(root.querySelectorAll(sel));
  }

  function getMeta(name) {
    const el = q(`meta[name="${name}"]`);
    return el ? el.getAttribute('content') || '' : '';
  }

  function parseCallsignAndFlightId() {
    // Callsign: e.g., BGA991 appears under .flightPageIdent a
    const callsign = text(q('.flightPageIdent a')) || '';
    const flightId = text(q('.flightPageFriendlyIdentLbl h1')) || '';
    // Try to split airline code + number
    let airline = '';
    let fltnum = '';
    if (/^[A-Z]{2,3}\d{1,4}[A-Z]?$/.test(callsign)) {
      const m = callsign.match(/^([A-Z]{2,3})([0-9]{1,4}[A-Z]?)$/);
      if (m) {
        airline = m[1];
        fltnum = m[2];
      }
    }
    return { callsign, flightId, airline, fltnum };
  }

  function parseAirports() {
    // Prefer ICAO from meta tags if available
    const metaOrigIcao = getMeta('origin');
    const metaDestIcao = getMeta('destination');

    // Display shows IATA codes in the summary (e.g., BOD, TLS). We also try to find ICAO in links (airport code slug)
    const originLink = q('.flightPageSummaryAirports .flightPageSummaryOrigin a[href*="/live/airport/"]');
    const destLink = q('.flightPageSummaryAirports .flightPageSummaryDestination a[href*="/live/airport/"]');

    const originIata = text(originLink);
    const destIata = text(destLink);

    // ICAO from href tail if present
    const originIcaoFromHref = originLink ? (originLink.getAttribute('href') || '').split('/').pop() : '';
    const destIcaoFromHref = destLink ? (destLink.getAttribute('href') || '').split('/').pop() : '';

    return {
      origin: { iata: originIata, icao: metaOrigIcao || originIcaoFromHref },
      destination: { iata: destIata, icao: metaDestIcao || destIcaoFromHref },
    };
  }

  function parseTimes() {
    // Try to read the summary takeoff/landing times and dates
    const depDay = text(q('.flightPageSummaryDepartureDay')) || text(q('.flightPageSummaryDepartureDayAbbrv'));
    const arrDay = text(q('.flightPageSummaryArrivalDay')) || text(q('.flightPageSummaryArrivalDayAbbrv'));
    const depTimeStr = text(q('.flightPageSummaryDeparture.flightTime'));
    const arrTimeStr = text(q('.flightPageSummaryArrival.flightTime'));

    // Attempt to construct Date objects and convert to Z
    function parseLocal(dateStr, timeStr) {
      if (!dateStr || !timeStr) return null;
      // Normalize: remove non-breaking space and double spaces
      const t = timeStr.replace(/\u00A0/g, ' ').trim();
      // Expect formats like "07:06PM CEST". Extract HH:MM and tz token if present
      const m = t.match(/(\d{1,2}):(\d{2})\s*([AP]M)?\s*(\w+)?/i);
      if (!m) return null;
      let [ , hh, mm, ampm, tz ] = m;
      let hour = parseInt(hh, 10);
      const minute = parseInt(mm, 10);
      if (ampm) {
        const up = ampm.toUpperCase();
        if (up === 'PM' && hour < 12) hour += 12;
        if (up === 'AM' && hour === 12) hour = 0;
      }
      // Build a Date from the page's local timezone by letting the browser parse
      // Example dateStr: "Friday 08-Aug-2025" or "Fri 08-Aug-2025"
      const safeDate = dateStr.replace(/\b(Fri|Mon|Tue|Wed|Thu|Sat|Sun)\b/gi, '').trim();
      const d = new Date(`${safeDate} ${hour.toString().padStart(2,'0')}:${minute.toString().padStart(2,'0')}`);
      if (Number.isNaN(d.getTime())) return null;
      return { local: d, tzToken: tz || '' };
    }

    const dep = parseLocal(depDay, depTimeStr);
    const arr = parseLocal(arrDay, arrTimeStr);

    function toUTCParts(d) {
      if (!d) return null;
      return {
        dateISO: d.local.toISOString(),
        hourZ: d.local.getUTCHours(),
        minuteZ: d.local.getUTCMinutes(),
        tzToken: d.tzToken,
      };
    }

    return { dep, arr, depUTC: toUTCParts(dep), arrUTC: toUTCParts(arr) };
  }

  function parseAircraft() {
    // From meta and details table
    const typeMeta = getMeta('aircrafttype');
    const tailFromDetails = text(qa('.flightPageDataRow').find(r => text(q('.flightPageDataLabel', r)) === 'Tail Number')?.querySelector('.flightPageData'));
    const owner = text(qa('.flightPageDataRow').find(r => text(q('.flightPageDataLabel', r)) === 'Owner')?.querySelector('.flightPageData'));
    const typeVerboseRow = qa('.flightPageDataRow').find(r => text(q('.flightPageDataLabel', r)) === 'Aircraft Type');
    const typeVerbose = typeVerboseRow ? text(q('.flightPageData', typeVerboseRow)) : '';

    return {
      type: typeMeta || (typeVerbose.match(/\(([^)]+)\)/)?.[1] || ''), // fallback to code inside parentheses
      typeVerbose,
      registration: tailFromDetails.split('·')[0].trim() || tailFromDetails,
      owner,
    };
  }

  function parseOperator() {
    const opRow = q('[data-template="live/flight/airline"] .flightPageDataRow');
    const operatorText = opRow ? text(q('.flightPageData', opRow)) : '';
    const operator = operatorText.replace(/\s*".*"\s*$/, '').trim();
    const callsignName = (operatorText.match(/"([^"]+)"/) || [])[1] || '';
    return { operator, callsignName };
  }

  function parseDistanceAndDuration() {
    const distance = text(q('[data-template="live/flight/data"] .flightPageDataTable .flightPageDataRow .flightPageData'));
    // From activity table active row
    const activeRow = q('.flightPageDataRowActive');
    const duration = activeRow ? text(q('.flightPageActivityLogData.optional.text-right span', activeRow)) : '';
    return { distance, duration };
  }

  function parseActivityLog() {
    const rows = qa('.flightPageDataTableContainer .flightPageDataTable .flightPageDataRowTall');
    return rows.map(row => {
      const date = text(q('.flightPageActivityLogData.flightPageActivityLogDate span', row)).replace(/\s+/g, ' ').trim();
      const depTime = text(q('.flightPageActivityLogData:nth-of-type(2) .noWrapTime', row));
      const depAirport = text(q('.flightPageActivityLogData:nth-of-type(2) a', row));
      const arrTime = text(q('.flightPageActivityLogData:nth-of-type(3) .noWrapTime', row));
      const arrAirport = text(q('.flightPageActivityLogData:nth-of-type(3) a', row));
      const acft = text(q('.flightPageActivityLogData.optional span', row));
      const duration = text(q('.flightPageActivityLogData.optional.text-right span', row));
      const target = row.getAttribute('data-target') || '';
      return { date, depTime, depAirport, arrTime, arrAirport, acft, duration, target };
    });
  }

  function extract() {
    const metas = {
      originMeta: getMeta('origin'),
      destinationMeta: getMeta('destination'),
      aircraftTypeMeta: getMeta('aircrafttype'),
      titleMeta: getMeta('title'),
      descriptionMeta: getMeta('description'),
      ogUrl: (document.querySelector('meta[property="og:url"]')?.getAttribute('content')) || '',
    };

    const callsign = parseCallsignAndFlightId();
    const airports = parseAirports();
    const times = parseTimes();
    const aircraft = parseAircraft();
    const operator = parseOperator();
    const dd = parseDistanceAndDuration();
    const activity = parseActivityLog();

    return {
      source: 'flightaware',
      url: location.href,
      metas,
      callsign,
      airports,
      times,
      aircraft,
      operator,
      distance: dd.distance,
      duration: dd.duration,
      activityLog: activity,
      extractedAt: new Date().toISOString(),
    };
  }

  window.FASB_extract = extract;
})();
