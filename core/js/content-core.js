// Turns the content files, as Mady edits them in the content editor, into the shape the site works with.
// Used by the browser, the email sender and the build step, so all three read a place the same way.
//
// The files stay simple to fill in: one "Coordinates" box pasted straight from Google Maps, an optional link
// name, and blank boxes where there is nothing to say. Everything else (ids, the box around the pins, the
// middle of the city) is worked out here.

export const KINDS = ['stay', 'eat', 'do', 'drink'];
export const WHENS = ['morning', 'midday', 'afternoon', 'sunset', 'evening', 'night'];

// "38.70709, -9.14590" as copied from Google Maps. Also accepts a space or semicolon between the two numbers.
export function parseCoords(s) {
  const m = /^\s*\(?\s*(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)\s*\)?\s*$/.exec(String(s ?? ''));
  if (!m) return null;
  const lat = +m[1], lon = +m[2];
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat || lon) ? { lat, lon } : null;
}
export const slug = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const str = v => (v == null ? '' : String(v).trim());
const num = (v, max) => Math.min(max, Math.max(0, +v || 0));

// One place. Returns null if it cannot go on the map (no name, or coordinates that do not read).
export function normPlace(p, used = new Set()) {
  if (!p || !str(p.name)) return null;
  const c = parseCoords(p.coords) || (Number.isFinite(p.lat) && Number.isFinite(p.lon) ? { lat: p.lat, lon: p.lon } : null);
  if (!c) return null;
  let id = slug(p.id) || slug(p.name) || 'place';
  for (let n = 2; used.has(id); n++) id = `${slug(p.id) || slug(p.name)}-${n}`;
  used.add(id);
  const cat = KINDS.includes(str(p.cat).toLowerCase()) ? str(p.cat).toLowerCase() : 'do';
  const aff = p.affiliate || {}, book = p.booking || {}, g = p.google || {};
  return {
    id, cat, trip: p.trip === true, name: str(p.name), area: str(p.area), address: str(p.address), lat: c.lat, lon: c.lon,
    what: str(p.what),
    // Placeholder notes and links stay in the editor (ticked as samples) but visitors never see them.
    why: p.whyIsSample === true ? '' : str(p.why), whyIsSample: p.whyIsSample === true,
    price: str(p.price), night: cat === 'stay' ? num(p.night, 5000) : 0, when: WHENS.includes(str(p.when)) ? str(p.when) : 'afternoon', mins: Math.min(600, Math.max(10, Math.round(+p.mins) || 60)),
    website: str(p.website),
    booking: { label: str(book.label), url: str(book.url) },
    affiliate: aff.isSample === true ? { url: '', code: '', off: 0, isSample: true } : { url: str(aff.url), code: str(aff.code), off: num(aff.off, 90), isSample: false },
    photos: (Array.isArray(p.photos) ? p.photos : []).filter(x => x && str(x.src)).slice(0, 3)
      .map(x => ({ src: str(x.src), alt: str(x.alt), credit: str(x.credit), license: str(x.license), source: str(x.source), from: str(x.from) })),
    google: { placeId: str(g.placeId), query: str(g.query) || [str(p.name), str(p.address)].filter(Boolean).join(', ') },
  };
}

// One city file. `id` is the file name without .json.
export function normCity(id, raw) {
  const used = new Set();
  const places = (Array.isArray(raw.places) ? raw.places : []).map(p => normPlace(p, used)).filter(Boolean);
  // Day trips are pinned too, but the opening view frames the city itself.
  const inTown = places.some(p => !p.trip) ? places.filter(p => !p.trip) : places;
  const lon = inTown.map(p => p.lon), lat = inTown.map(p => p.lat);
  const pinBounds = places.length ? [[Math.min(...lon), Math.min(...lat)], [Math.max(...lon), Math.max(...lat)]] : null;
  const pick = parseCoords(raw.centre);
  const center = pick ? [pick.lon, pick.lat] : pinBounds ? [(pinBounds[0][0] + pinBounds[1][0]) / 2, (pinBounds[0][1] + pinBounds[1][1]) / 2] : [0, 20];
  return {
    id, name: str(raw.name) || id, country: str(raw.country), blurb: str(raw.blurb), note: str(raw.note),
    status: raw.status === 'draft' ? 'draft' : 'live', daily: num(raw.daily, 5000),
    places, pinBounds: pinBounds || [[center[0] - 0.05, center[1] - 0.05], [center[0] + 0.05, center[1] + 0.05]], center,
    // How far the map may be dragged away from the city: about 250 km each way, enough for any day trip.
    maxBounds: [[center[0] - 3.2, center[1] - 2.2], [center[0] + 3.2, center[1] + 2.2]],
    skipped: (Array.isArray(raw.places) ? raw.places.length : 0) - places.length,
  };
}

// Two lines in a text box become a line break. Nothing else from the text is treated as markup.
export const linesToHTML = s => str(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])).replace(/\r?\n/g, '<br>');

// The small "pick of the month" card above the globe (content/picks.json). Returns [] when it is switched off.
const link = u => (/^https:\/\//i.test(str(u)) ? str(u) : '');
export function normPicks(raw) {
  if (!raw || raw.enabled !== true) return [];
  return (Array.isArray(raw.items) ? raw.items : []).filter(x => x && x.show === true && str(x.title)).slice(0, 4)
    .map(x => ({ label: str(x.label), title: str(x.title), text: str(x.text), code: str(x.code), url: link(x.url), button: str(x.button) || 'Get the deal', city: slug(x.city) }));
}
// Everything on the Discounts page (content/discounts.json): only what has a code, and grouped by category in this order.
// The editor offers the same list (tools/make-pages-config.mjs). A category that is not on it goes under "Other".
export const DEAL_KINDS = ['Hostels', 'Tours and activities', 'Travel accessories', 'eSIM and internet', 'Work and volunteer', 'Other'];
const dealKind = v => DEAL_KINDS.find(k => k.toLowerCase() === str(v).toLowerCase()) || 'Other';
export function normDiscounts(raw) {
  return (raw && Array.isArray(raw.items) ? raw.items : []).filter(x => x && x.show === true && str(x.name) && str(x.code))
    .map(x => ({ name: str(x.name), kind: dealKind(x.kind), text: str(x.text), code: str(x.code), url: link(x.url), city: slug(x.city) }))
    .sort((a, b) => DEAL_KINDS.indexOf(a.kind) - DEAL_KINDS.indexOf(b.kind));
}
// The hostels under the codes: no code, only Mady's own booking link. Without a link there is nothing to show.
export function normHostels(raw) {
  const h = raw && raw.hostels;
  if (!h || h.show !== true) return null;
  const items = (Array.isArray(h.items) ? h.items : []).filter(x => x && x.show === true && str(x.name) && link(x.url)).map(x => ({ name: str(x.name), place: str(x.city), city: slug(x.city), url: link(x.url) }));
  return items.length ? { title: str(h.title) || 'Book a hostel through my link', text: str(h.text), items } : null;
}
