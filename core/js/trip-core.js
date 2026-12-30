// Itinerary logic. No page or browser code in here: the planner page and the email sender both import it,
// so the times in the email always match the times on screen.
//
// How a plan is made:
//   1. Take the city's pins in the kinds the visitor picked (stays are handled separately).
//   2. Split them into one group per day by location, so a day stays in one part of town.
//   3. Order each day by the best time for each stop (morning ... night), nearest stop first within a time.
//   4. Make sure every place the visitor chose is in it (addStop), in place of one that was only a suggestion.
//   5. Give each stop a start time from how long the one before takes plus the trip between them.

export const PACES = [
  { key: 'easy', label: 'Easy', stops: 3 },
  { key: 'balanced', label: 'Balanced', stops: 5 },
  { key: 'packed', label: 'Packed', stops: 7 },
];
export const KINDS = ['do', 'eat', 'drink'];
export const DAY_COLORS = globalThis.THEME?.days || ['#FF4F8B', '#FFC93C', '#5BE7F5', '#B48CFF', '#FF9457'];
export const MAX_DAYS = 14, MAX_STOPS_PER_DAY = 9;                               // planned days in one city; a longer stay has free days
export const MAX_NIGHTS = 60, MAX_LEGS = 30;                                    // one stay, and the stays in one trip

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

// opts: { days, pace, kinds: ['do','eat','drink'], savedIds: [], only, stayId, seed }. only: nothing but the saved ones.
export function buildPlan(city, opts = {}) {
  const pace = PACES.find(p => p.key === opts.pace) || PACES[1], stops = pace.stops;
  const kinds = (opts.kinds && opts.kinds.length ? opts.kinds : KINDS).filter(k => KINDS.includes(k));
  const savedIds = new Set(opts.savedIds || []), seed = opts.seed | 0;
  const stays = city.places.filter(p => p.cat === 'stay');
  const stayId = opts.stayId === 'none' ? null : (stays.find(p => p.id === opts.stayId) || stays[0] || {}).id || null;

  // Priority: pins the visitor saved, then the order Mady listed them in. "Shuffle" reorders the unsaved ones.
  let pool = opts.only ? [] : city.places.filter(p => kinds.includes(p.cat) && !p.trip);          // a day trip is a day of its own
  if (seed) { const r = rng(seed); pool = pool.map(p => [r(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]); }
  pool = [...pool.filter(p => savedIds.has(p.id)), ...pool.filter(p => !savedIds.has(p.id))];
  const wanted = Math.max(1, Math.min(MAX_DAYS, opts.days | 0 || 1));
  const nDays = Math.max(1, Math.min(wanted, Math.floor(pool.length / 3) || 1)); // never spread pins thinner than three a day
  const withSaved = plan => [...savedIds].reduce((pl, id) => addStop(city, pl, id, { nights: wanted, pace: pace.key, keep: savedIds }) || pl, plan);
  if (!pool.length) return withSaved({ cityId: city.id, stayId, days: [], spare: city.places.filter(p => p.cat !== 'stay' && !p.trip).map(p => p.id), wantedDays: wanted });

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
  return withSaved({
    cityId: city.id, stayId, wantedDays: wanted,
    days: groups.filter(g => g.length).map(g => orderDay(city, g.map(p => p.id), stayId)),
    spare: pool.filter(p => !used.has(p.id)).map(p => p.id),
  });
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
  const c = centroid(day), options = plan.spare.map(id => m.get(id)).filter(p => p && p.cat === cur.cat && !p.trip);
  if (!options.length) return null;
  const pick = options.reduce((a, b) => (distKm(c, a) <= distKm(c, b) ? a : b));
  const days = plan.days.map(x => [...x]);
  days[d][i] = pick.id; days[d] = orderDay(city, days[d], plan.stayId);
  return { ...plan, days, spare: [...plan.spare.filter(id => id !== pick.id), cur.id] };
}
export function removeStop(city, plan, d, i) {
  const days = plan.days.map(x => [...x]), [gone] = days[d].splice(i, 1);
  return { ...plan, days: days.filter(x => x.length), spare: plan.spare.filter(id => id !== gone) };      // taken out by hand: do not offer it again
}
// Puts one chosen place in the plan without touching the other days. With `day` it goes (or moves) to that day, else to the
// day it fits best. A full day gives up a stop that is not in `keep`. Returns the new plan, or null when no day has room.
export function addStop(city, plan, id, { day, nights = 1, pace, keep = new Set() } = {}) {
  const m = byId(city), p = m.get(id), stops = (PACES.find(x => x.key === pace) || PACES[1]).stops;
  if (!p || p.cat === 'stay') return null;
  if (day === undefined && plan.days.flat().includes(id)) return plan;
  const days = plan.days.map(d => d.filter(x => x !== id)), n = days.length, fresh = n < Math.min(MAX_DAYS, nights), loose = i => days[i].filter(x => !keep.has(x));
  let d = day, out = [];
  if (d === undefined && p.trip) {                                             // a day trip takes a day of its own, the one with the fewest chosen stops
    d = fresh ? n : days.reduce((best, x, i) => (x.length - loose(i).length <= days[best].length - loose(best).length ? i : best), 0);
    if (!fresh) out = loose(d);
  } else if (d === undefined) {
    const cost = i => { const x = days[i], near = distKm(centroid(x.map(id => m.get(id))), p) + 0.4 * x.length; return x.length < stops ? near : loose(i).length ? near + 0.5 : x.length < MAX_STOPS_PER_DAY ? near + 6 : Infinity; };
    let best = fresh ? 1.5 : Infinity; d = n;
    for (let i = 0; i < n; i++) if (cost(i) < best) { best = cost(i); d = i; }
    if (best === Infinity) return null;
    if (d < n && days[d].length >= stops) out = loose(d).sort((a, b) => (m.get(b).cat === p.cat) - (m.get(a).cat === p.cat)).slice(0, 1);
  }
  const left = (days[d] || []).filter(x => !out.includes(x));
  if (left.length >= MAX_STOPS_PER_DAY) return null;
  days[Math.min(d, n)] = orderDay(city, [...left, id], plan.stayId);
  return { ...plan, days: days.filter(x => x.length), spare: [...plan.spare.filter(x => x !== id), ...out] };
}
// After a new plan is made: every locked place goes back to the day it was on. Whole days trade places where they can, so a day stays
// in one part of town; otherwise the locked place trades with a stop that is not locked.
export function holdDays(city, was, plan, ids) {
  const m = byId(city), locked = new Set(ids), done = new Set(), days = plan.days.map(d => [...d]), at = (list, id) => list.findIndex(d => d.includes(id));
  for (const id of [...locked].sort((a, b) => !!m.get(b)?.trip - !!m.get(a)?.trip)) {
    const to = at(was.days, id), now = at(days, id);
    if (to < 0 || now < 0 || to >= days.length) continue;
    if (to !== now && ![...days[to], ...days[now]].some(x => done.has(x))) [days[to], days[now]] = [days[now], days[to]];
    else if (to !== now) {
      const loose = days[to].filter(x => !locked.has(x)), out = loose.find(x => m.get(x).cat === m.get(id).cat) || loose[0];
      if (!out && days[to].length >= MAX_STOPS_PER_DAY) continue;
      days[now] = days[now].filter(x => x !== id); days[to] = [...days[to].filter(x => x !== out), id]; if (out) days[now].push(out);
    }
    done.add(id);
  }
  return { ...plan, days: days.filter(d => d.length).map(d => orderDay(city, d, plan.stayId)) };
}
// Puts a chosen place where another stop was.
export function replaceStop(city, plan, d, i, id) {
  const days = plan.days.map(x => [...x]), old = days[d][i];
  days[d][i] = id; days[d] = orderDay(city, days[d], plan.stayId);
  return { ...plan, days, spare: [...plan.spare.filter(x => x !== id), old] };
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

/* ---------- a trip: one city after another ---------- */
// A leg is one stay: { city, plan, from: '2027-03-09', nights }. You leave on from + nights, the day the next leg can start.
// Dates are plain "yyyy-mm-dd" text, the same as a date box gives, so no time zone can shift them.
export const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
export const addDays = (s, n) => { const d = new Date(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const fmtDate = s => new Date(s).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
export const listOf = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const euro = n => '€' + n.toLocaleString('en-US', { maximumFractionDigits: 0 });

// A trip as a link: the single-city link above, once per leg, with the arrival day and the nights added.
export const encodeTrip = legs => legs.map(l => `${encodePlan(l.plan)}&a=${l.from}&n=${l.nights}${l.pace ? `&p=${l.pace}` : ''}${l.own ? '&o=1' : ''}`).join('&');
export const splitTrip = hash => hash.replace(/^#/, '').split(/&(?=c=)/).filter(s => s.startsWith('c='));

// What a trip could cost one person, in euros: beds, plus a day's spending in each city for each night there.
// Only a discount with a percentage in the editor is taken off. A code without one is shown but never counted.
export function tripCost(legs) {
  const rows = legs.map(({ city, plan, nights }) => {
    const stay = (plan.stayId && city.places.find(p => p.id === plan.stayId)) || null, a = (stay && stay.affiliate) || {}, off = a.url || a.code ? a.off || 0 : 0;
    const beds = stay ? stay.night * nights : 0;
    return { city, stay, nights, beds, off, withMady: Math.round(beds * (1 - off / 100)), code: a.code || '', url: a.url || '', spend: city.daily * nights };
  });
  const sum = k => rows.reduce((s, r) => s + r[k], 0), beds = sum('beds'), spend = sum('spend'), saved = beds - sum('withMady');
  return { rows, beds, spend, saved, total: beds + spend, withMady: beds + spend - saved };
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
