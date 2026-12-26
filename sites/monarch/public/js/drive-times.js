// Address lookup and drive times to the AOs, shared by the home page and Down Range.
// aos: list of { coords: [lat, lng] }. Results come back in the same order: [{ miles, minutes }].
window.DriveTimes = (function () {
  function haversineMiles(a, b) {
    const R = 3958.8, toRad = d => d * Math.PI / 180;
    const dLat = toRad(b[0] - a[0]), dLon = toRad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  // US Census geocoder: precise house-number matching for US street addresses (JSONP, no key)
  function geocodeCensus(q) {
    return new Promise((resolve) => {
      const cb = '__aoGeo' + Date.now();
      const script = document.createElement('script');
      const done = (val) => { clearTimeout(timer); delete window[cb]; script.remove(); resolve(val); };
      const timer = setTimeout(() => done(null), 8000);
      window[cb] = (d) => {
        const m = d && d.result && d.result.addressMatches && d.result.addressMatches[0];
        done(m ? { coords: [m.coordinates.y, m.coordinates.x], label: m.matchedAddress } : null);
      };
      script.onerror = () => done(null);
      script.src = 'https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&format=jsonp'
        + '&callback=' + cb + '&address=' + encodeURIComponent(q);
      document.head.appendChild(script);
    });
  }

  // OpenStreetMap fallback: handles zip codes, towns and landmarks
  async function geocodeOSM(q) {
    const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us'
      + '&viewbox=-91.2,39.0,-90.0,38.2&q=' + encodeURIComponent(q);
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if (!res.ok) throw new Error('geocode');
    const data = await res.json();
    if (!data.length) return null;
    return { coords: [parseFloat(data[0].lat), parseFloat(data[0].lon)], label: data[0].display_name.split(', United States')[0] };
  }

  async function geocode(q) {
    const looksLikeStreet = /^\s*\d+\s+\S+/.test(q);
    if (looksLikeStreet) {
      const c = await geocodeCensus(q);
      if (c) return c;
    }
    return geocodeOSM(q);
  }

  async function driveTable(home, aos) {
    const pts = [home, ...aos.map(a => a.coords)].map(c => `${c[1].toFixed(5)},${c[0].toFixed(5)}`).join(';');
    const url = `https://router.project-osrm.org/table/v1/driving/${pts}?sources=0&annotations=duration,distance`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('route');
    const data = await res.json();
    if (data.code !== 'Ok') throw new Error('route');
    // OSRM's public car profile runs slower than Google on west-county roads
    // (calibrated against Google Maps from several Chesterfield/Wildwood addresses).
    const OSRM_TIME_FACTOR = 0.85;
    return aos.map((_, i) => ({
      miles: data.distances[0][i + 1] / 1609.344,
      minutes: data.durations[0][i + 1] / 60 * OSRM_TIME_FACTOR
    }));
  }

  function estimate(home, aos) {
    // Fallback: straight-line distance x 1.3 for roads, ~35 mph average
    return aos.map(a => {
      const miles = haversineMiles(home, a.coords) * 1.3;
      return { miles, minutes: miles / 35 * 60 };
    });
  }

  return { geocode, driveTable, estimate };
})();
