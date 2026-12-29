// Optional: Google's own photos for a place, shown on cards that have no photo of Mady's.
//
// Off by default. To switch it on, put a Google Maps API key in content/site.json ("googleMapsApiKey").
// The key needs "Maps JavaScript API" and "Places API (New)" enabled, billing on, and should be restricted
// to this site's address in the Google Cloud console. Google bills per photo shown.
//
// Google's terms do not allow copying these photos into the site or saving their addresses, so they are
// always fetched live and the photographer's name is shown with a link, as Google requires.
// Written from Google's documentation (developers.google.com/maps/documentation/javascript/place-photos).
// NOT yet tested with a real key.
let loading;
function loadPlaces(key) {
  loading ||= new Promise((resolve, reject) => {
    window.__gmapsReady = () => google.maps.importLibrary('places').then(resolve, reject);
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&callback=__gmapsReady`;
    s.async = true;
    s.onerror = () => reject(new Error('Google Maps could not load'));
    document.head.append(s);
  });
  return loading;
}

const seen = new Map();        // this visit only, so reopening a card does not ask Google twice
export async function googlePhotos(key, place, max = 3) {
  if (!key) return [];
  if (seen.has(place.id)) return seen.get(place.id);
  const { Place } = await loadPlaces(key);
  let gp = null;
  if (place.google && place.google.placeId) gp = new Place({ id: place.google.placeId });
  else {
    const { places } = await Place.searchByText({ textQuery: (place.google && place.google.query) || place.name, fields: ['id'], maxResultCount: 1, locationBias: { lat: place.lat, lng: place.lon } });
    gp = places && places[0];
  }
  if (!gp) { seen.set(place.id, []); return []; }
  await gp.fetchFields({ fields: ['photos'] });
  const out = (gp.photos || []).slice(0, max).map(ph => {
    const by = ph.authorAttributions && ph.authorAttributions[0];
    return { src: ph.getURI({ maxWidth: 960 }), alt: place.name, credit: by ? by.displayName : '', source: by ? by.uri : '', from: 'Google', license: '' };
  });
  seen.set(place.id, out);
  return out;
}
