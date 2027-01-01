// Itinerary logic. No page or browser code in here: the planner page and the email sender both import it,
// so the times in the email always match the times on screen.
//
// How a plan is made:
//   1. Take the city's pins in the kinds the visitor picked (stays are handled separately).
//   2. Split them into one group per day by location, so a day stays in one part of town.
//   3. Order each day by the best time for each stop (morning ... night), nearest stop first within a time.
//   4. Give each stop a start time from how long the one before takes plus the trip between them.

export const PACES = [
  { key: 'easy', label: 'Easy', stops: 3, note: 'about 3 stops a day' },
  { key: 'balanced', label: 'Balanced', stops: 5, note: 'about 5 stops a day' },
  { key: 'packed', label: 'Packed', stops: 7, note: 'about 7 stops a day' },
];
export const KINDS = ['do', 'eat', 'drink'];
export const DAY_COLORS = globalThis.THEME?.days || ['#FF4F8B', '#FFC93C', '#5BE7F5', '#B48CFF', '#FF9457'];
export const MAX_DAYS = 5, MAX_STOPS_PER_DAY = 9;

// Best time of day for a stop, and the earliest it makes sense to arrive (minutes after midnight).
const SLOT = { morning: [0, 570], midday: [1, 750], afternoon: [2, 870], sunset: [3, 1110], evening: [4, 1200], night: [5, 1320] };
const slotOf = p => SLOT[p.when] || SLOT.afternoon;
const RAD = Math.PI / 180;

export function distKm(a, b) {
  const x = (b.lon - a.lon) * RAD * Math.cos(((a.lat + b.lat) / 2) * RAD), y = (b.lat - a.lat) * RAD;
  return Math.hypot(x, y) * 6371;
}
// Getting from one stop to the next. Straight-line distance padded by 30% for real streets.
export function leg(a, b) {
  const km = distKm(a, b) * 1.3;
  if (km <= 2.2) { const mins = Math.max(2, Math.round((km / 4.6) * 60)); return { km, mins, mode: 'walk', text: `${mins} min walk` }; }
  const mins = Math.round(((km / 18) * 60 + 8) / 5) * 5;
  return { km, mins, mode: 'ride', text: `about ${mins} min by transit or taxi` };
}
export function fmtTime(m) {
  m = ((Math.round(m) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0');
  return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? 'am' : 'pm'}`;
}
function rng(seed) {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const byId = city => { const m = new Map(); for (const p of city.places) m.set(p.id, p); return m; };
const centroid = ps => ({ lat: ps.reduce((s, p) => s + p.lat, 0) / ps.length, lon: ps.reduce((s, p) => s + p.lon, 0) / ps.length });

// Order one day's stops: by time of day, then nearest to the stop before.
export function orderDay(city, ids, stayId) {
  const m = byId(city), left = ids.map(id => m.get(id)).filter(Boolean), out = [];
  let prev = (stayId && m.get(stayId)) || null;
  while (left.length) {
    const s = Math.min(...left.map(p => slotOf(p)[0])), same = left.filter(p => slotOf(p)[0] === s);
    const next = prev ? same.reduce((a, b) => (distKm(prev, a) <= distKm(prev, b) ? a : b)) : same[0];
    out.push(next); left.splice(left.indexOf(next), 1); prev = next;
  }
  return out.map(p => p.id);
}

// opts: { days, pace, kinds: ['do','eat','drink'], savedIds: [], stayId, seed }
export function buildPlan(city, opts = {}) {
  const pace = PACES.find(p => p.key === opts.pace) || PACES[1], stops = pace.stops;
  const kinds = (opts.kinds && opts.kinds.length ? opts.kinds : KINDS).filter(k => KINDS.includes(k));
  const savedIds = new Set(opts.savedIds || []), seed = opts.seed | 0;
  const stays = city.places.filter(p => p.cat === 'stay');
  const stayId = opts.stayId === 'none' ? null : (stays.find(p => p.id === opts.stayId) || stays[0] || {}).id || null;

  // Priority: pins the visitor saved, then the order Mady listed them in. "Shuffle" reorders the unsaved ones.
  let pool = city.places.filter(p => kinds.includes(p.cat) && !p.trip);          // a day trip is a day of its own
  if (seed) { const r = rng(seed); pool = pool.map(p => [r(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]); }
  pool = [...pool.filter(p => savedIds.has(p.id)), ...pool.filter(p => !savedIds.has(p.id))];
  const wanted = Math.max(1, Math.min(MAX_DAYS, opts.days | 0 || 1));
  const nDays = Math.max(1, Math.min(wanted, Math.floor(pool.length / 3) || 1)); // never spread pins thinner than three a day
  if (!pool.length) return { cityId: city.id, stayId, days: [], spare: [], wantedDays: wanted };

  // A day should not be all restaurants: cap each kind, unless the visitor only asked for one kind.
  const cap = kinds.length === 1 ? { [kinds[0]]: stops } : { eat: kinds.includes('do') ? Math.max(1, Math.round(stops * 0.4)) : stops, drink: stops >= 7 ? 2 : 1, do: stops };

  // Day centres: start at the top pin, then keep taking the pin farthest from the centres so far.
  let centres = [pool[0]];
  while (centres.length < nDays) centres.push(pool.reduce((best, p) => { const d = Math.min(...centres.map(c => distKm(c, p))); return d > best.d ? { d, p } : best; }, { d: -1, p: pool[0] }).p);
  let groups = [];
  for (let pass = 0; pass < 3; pass++) {
    groups = centres.map(() => []);
    for (const p of pool) {
      const order = centres.map((c, i) => [distKm(c, p), i]).sort((a, b) => a[0] - b[0]);
      for (const [d, i] of order) {
        const g = groups[i];
        if (g.length >= stops || g.filter(x => x.cat === p.cat).length >= (cap[p.cat] ?? stops)) continue;
        if (p.when === 'sunset' && g.some(x => x.when === 'sunset')) continue;      // one sunset a day
        if (d > 4.5 && g.length) continue;                                        // too far across town for this day
        g.push(p); break;
      }
    }
    centres = groups.map((g, i) => (g.length ? centroid(g) : centres[i]));
  }
  // A day with a single stop is not a day: fold it into the nearest day that still has room.
  for (const g of groups) {
    if (g.length !== 1) continue;
    const home = groups.filter(x => x !== g && x.length && x.length < stops).sort((a, b) => distKm(centroid(a), g[0]) - distKm(centroid(b), g[0]))[0];
    if (home) { home.push(g[0]); g.length = 0; }
  }
  const used = new Set(groups.flat().map(p => p.id));
  return {
    cityId: city.id, stayId, wantedDays: wanted,
    days: groups.filter(g => g.length).map(g => orderDay(city, g.map(p => p.id), stayId)),
    spare: pool.filter(p => !used.has(p.id)).map(p => p.id),
  };
}

// Times and trips for one day. Returns { stops: [{ place, start, time, leg }], walkKm, rideLegs, area, end }.
export function scheduleDay(city, ids, stayId) {
  const m = byId(city), places = ids.map(id => m.get(id)).filter(Boolean), stay = (stayId && m.get(stayId)) || null;
  let t = null, prev = stay, walkKm = 0, rideLegs = 0;
  const stops = places.map(p => {
    const l = prev ? leg(prev, p) : null, slot = slotOf(p);
    const start = Math.max(slot[1], Math.ceil((t === null ? slot[1] : t + (l ? l.mins : 0)) / 5) * 5);
    if (l) { if (l.mode === 'walk') walkKm += l.km; else rideLegs++; }
    t = start + (p.mins || 60); prev = p;
    return { place: p, start, time: p.when === 'sunset' ? 'Sunset' : fmtTime(start), leg: l, fromStay: !!l && places[0] === p && !!stay };
  });
  const count = {}; for (const p of places) count[p.area] = (count[p.area] || 0) + 1;
  const area = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]).join(' and ');
  return { stops, walkKm, rideLegs, area, end: t };
}

// Replace one stop with the closest unused pin of the same kind. Returns the new plan, or null if there is none left.
export function swapStop(city, plan, d, i) {
  const m = byId(city), cur = m.get(plan.days[d][i]), day = plan.days[d].map(id => m.get(id));
  const c = centroid(day), options = plan.spare.map(id => m.get(id)).filter(p => p && p.cat === cur.cat);
  if (!options.length) return null;
  const pick = options.reduce((a, b) => (distKm(c, a) <= distKm(c, b) ? a : b));
  const days = plan.days.map(x => [...x]);
  days[d][i] = pick.id; days[d] = orderDay(city, days[d], plan.stayId);
  return { ...plan, days, spare: [...plan.spare.filter(id => id !== pick.id), cur.id] };
}
export function removeStop(city, plan, d, i) {
  const days = plan.days.map(x => [...x]), [gone] = days[d].splice(i, 1);
  return { ...plan, days: days.filter(x => x.length), spare: [...plan.spare, gone] };
}

// A plan as a short link: plan.html#c=lisbon&s=yes-lisbon-hostel&d=a,b,c|d,e
export function encodePlan(plan) {
  return `c=${plan.cityId}&s=${plan.stayId || 'none'}&d=${plan.days.map(d => d.join(',')).join('|')}`;
}
export function decodePlan(str, city) {
  const q = new URLSearchParams(str.replace(/^#/, ''));
  if (q.get('c') !== city.id || !q.get('d')) return null;
  const m = byId(city), days = q.get('d').split('|').slice(0, MAX_DAYS).map(d => d.split(',').filter(id => m.has(id) && m.get(id).cat !== 'stay').slice(0, MAX_STOPS_PER_DAY)).filter(d => d.length);
  if (!days.length) return null;
  const used = new Set(days.flat()), s = q.get('s');
  return { cityId: city.id, stayId: m.has(s) && m.get(s).cat === 'stay' ? s : null, days, wantedDays: days.length,
    spare: city.places.filter(p => p.cat !== 'stay' && !p.trip && !used.has(p.id)).map(p => p.id) };
}
// One Google Maps link that opens the whole day as a route.
export function dayRouteUrl(city, ids, stayId) {
  const m = byId(city), pts = [stayId && m.get(stayId), ...ids.map(id => m.get(id))].filter(Boolean).map(p => `${p.lat},${p.lon}`);
  if (pts.length < 2) return '';
  const u = new URL('https://www.google.com/maps/dir/');
  u.searchParams.set('api', '1'); u.searchParams.set('origin', pts[0]); u.searchParams.set('destination', pts[pts.length - 1]);
  if (pts.length > 2) u.searchParams.set('waypoints', pts.slice(1, -1).join('|'));
  return u.href;
}
