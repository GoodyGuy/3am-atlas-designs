// Shared look-and-feel pieces for the Dusk Atlas design: colours, icons, pins, placeholder photo tiles, click burst.

const T = globalThis.THEME || {}, CORE = T.core || '#1B0F52', MARK = T.mark || '#FFFFFF';
export const CATS = [
  { key: 'stay', label: 'Stay', color: T.cats?.stay || '#FF4F8B' },
  { key: 'eat', label: 'Eat', color: T.cats?.eat || '#FFC93C' },
  { key: 'do', label: 'Do', color: T.cats?.do || '#5BE7F5' },
  { key: 'drink', label: 'Drink', color: T.cats?.drink || '#B48CFF' },
];
export const CAT = Object.fromEntries(CATS.map(c => [c.key, c]));
export const MARKER_COLOR = T.disc || '#FFC93C';

// How the globe is painted. The first two rings are the soft dusk glow behind the planet.
export const GLOBE_STYLE = {
  ocean: '#2F6FED', oceanMark: 'rgba(130,185,255,.55)', land: '#3EDC97', landShade: '#149E76',
  biome: { desert: '#FFD166', forest: '#22BE85', ice: '#F2FBFF' }, highlight: '#B9FFE0',
  cloud: '#FFFFFF', cloudShade: 'rgba(20,30,120,.25)',
  shade: { type: 'crescent', color: 'rgba(28,10,100,.36)', dx: 0.27, dy: 0.2, r: 1.02 },
  rim: 'rgba(255,255,255,.35)', glow: { size: 1.55, color: 'rgba(91,231,245,.36)', fade: 'rgba(91,231,245,0)' },
  rings: [[1.69, 'rgba(199,125,255,.16)'], [1.34, 'rgba(255,158,196,.2)'], [1.115, 'rgba(70,50,190,.5)'], [1.055, 'rgba(34,20,120,.95)']],
};

const ICONS = {
  stay: 'M3 6.5h2.4v6.3H21V18h-2.4v-2.2H5.4V18H3z M6.6 9.4h3.6c1 0 1.8.8 1.8 1.8v.6H6.6z M13.2 9.6h4.4c1.9 0 3.4 1.4 3.4 3.2h-7.8z',
  eat: 'M6 3h1.3v5h.9V3h1.3v5h.9V3h1.3v6.2c0 1-.7 1.9-1.7 2.2V21H8v-9.6c-1-.3-2-1.2-2-2.2z M14.5 3c2.3.8 3.7 3.2 3.7 6.5V13h-1.7v8h-2z',
  do: 'M2 20 8.8 8.5l3.7 6 2.3-3.4L22 20z M17.2 3.8a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z',
  drink: 'M4.5 4h15L13 11.6V18h3.5v2h-9v-2H11v-6.4z',
  pin: 'M12 2.5c-3.9 0-7 3-7 6.8 0 5 7 12.2 7 12.2s7-7.2 7-12.2c0-3.8-3.1-6.8-7-6.8z M12 6.6a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z',
  chev: 'M6.5 9 12 14.5 17.5 9l1.5 1.5-7 7-7-7z',
  search: 'M10.5 3a7.5 7.5 0 0 1 6 12l4.3 4.3-1.5 1.5L15 16.5A7.5 7.5 0 1 1 10.5 3z M10.5 5.2a5.3 5.3 0 1 0 0 10.6 5.3 5.3 0 0 0 0-10.6z',
  arrow: 'M4 11h12.2l-4.6-4.6L13 5l7 7-7 7-1.4-1.4 4.6-4.6H4z',
  copy: 'M8 3h11a2 2 0 0 1 2 2v12h-2V5H8z M5 7h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9c0-1.1.9-2 2-2z M5 9v10h10V9z',
  plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z',
  minus: 'M4 11h16v2H4z',
  menu: 'M4 5.5h16V8H4z M4 10.75h16v2.5H4z M4 16h16v2.5H4z',
  check: 'M9.2 16.6 4.9 12.300 3.500 13.700l5.700 5.700L20.500 8.100 19.100 6.700z',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M4.100 13h3.400c.1 1.900.5 3.600 1.100 5a8 8 0 0 1-4.500-5z M4.100 11a8 8 0 0 1 4.500-5c-.6 1.400-1 3.100-1.100 5z M11 4.300V11H9.500c.2-3 .9-5.500 1.500-6.700z M11 13v6.700c-.6-1.200-1.300-3.700-1.500-6.700z M13 19.700V13h1.500c-.2 3-.9 5.500-1.500 6.700z M13 11V4.300c.6 1.200 1.300 3.700 1.500 6.700z M15.400 18c.6-1.400 1-3.100 1.100-5h3.400a8 8 0 0 1-4.500 5z M16.500 11c-.1-1.900-.5-3.600-1.100-5a8 8 0 0 1 4.500 5z',
  turnl: 'M12 5V1L6 6l6 5V7a5.5 5.5 0 1 1-5.5 5.5h-2A7.5 7.5 0 1 0 12 5z',
  turnr: 'M12 5V1l6 5-6 5V7a5.5 5.5 0 1 0 5.5 5.5h2A7.5 7.5 0 1 1 12 5z',
  frame: 'M4 4h6v2H6v4H4z M14 4h6v6h-2V6h-4z M4 14h2v4h4v2H4z M18 14h2v6h-6v-2h4z',
  walk: 'M13.500 5.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M9.800 8.900 7 23h2.100l1.800-8 2.100 2v6h2v-7.500l-2.100-2 .6-3A7.300 7.300 0 0 0 19 13v-2c-1.900 0-3.500-1-4.300-2.400l-1-1.600c-.4-.600-1-1-1.700-1-.300 0-.500.100-.800.100L6 8.300V13h2V9.600z',
  camera: 'M9 4.500h6l1.600 2.500H20a2 2 0 0 1 2 2v9.500a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9c0-1.100.900-2 2-2h3.400z M12 9a4.600 4.600 0 1 0 0 9.200A4.600 4.600 0 0 0 12 9z M12 11.200a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800z',
  play: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z M9.800 7.500v9l7-4.500z',
  instagram: 'M7.500 2h9A5.500 5.500 0 0 1 22 7.500v9a5.500 5.500 0 0 1-5.500 5.500h-9A5.500 5.500 0 0 1 2 16.500v-9A5.500 5.500 0 0 1 7.500 2z M7.500 4A3.500 3.500 0 0 0 4 7.500v9A3.500 3.500 0 0 0 7.500 20h9a3.500 3.500 0 0 0 3.500-3.500v-9A3.500 3.500 0 0 0 16.500 4z M12 6.900a5.100 5.100 0 1 0 0 10.200 5.100 5.100 0 0 0 0-10.200z M12 8.900a3.100 3.100 0 1 1 0 6.200 3.100 3.100 0 0 1 0-6.200z M17.300 5.400a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600z',
  tiktok: 'M12.525.02c1.310-.02 2.610-.01 3.910-.02.08 1.530.630 3.090 1.750 4.170 1.120 1.110 2.700 1.620 4.240 1.790v4.030c-1.440-.05-2.890-.350-4.200-.970-.570-.260-1.100-.590-1.620-.930-.01 2.920.01 5.840-.02 8.750-.08 1.400-.540 2.790-1.350 3.940-1.310 1.920-3.580 3.170-5.910 3.210-1.430.08-2.860-.310-4.080-1.030-2.020-1.190-3.440-3.370-3.650-5.710-.02-.500-.03-1-.01-1.490.180-1.900 1.120-3.720 2.580-4.960 1.660-1.440 3.980-2.130 6.150-1.720.02 1.480-.04 2.960-.04 4.440-.990-.320-2.150-.230-3.020.370-.630.410-1.110 1.040-1.360 1.750-.210.510-.150 1.070-.140 1.610.240 1.640 1.820 3.020 3.500 2.870 1.120-.01 2.190-.660 2.770-1.610.190-.330.400-.670.410-1.060.100-1.790.060-3.570.070-5.360.010-4.030-.010-8.050.020-12.070z',
  mail: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7c0-1.100.900-2 2-2z M4 8.200V17h16V8.200l-8 5.300z M5.300 7 12 11.400 18.700 7z',
  shuffle: 'M16 3l5 4-5 4V8.500h-1.600c-1.300 0-2.500.700-3.200 1.800l-2.700 4.400A5.800 5.800 0 0 1 3.600 17.500H2v-2h1.600c1.300 0 2.500-.700 3.200-1.800l2.700-4.400a5.800 5.800 0 0 1 4.900-2.800H16z M16 13l5 4-5 4v-2.500h-1.600a5.800 5.800 0 0 1-3.900-1.500l1.100-1.800c.700.800 1.700 1.300 2.800 1.300H16z M2 6.500h1.600c1.500 0 2.900.600 3.900 1.500L6.400 9.800A3.800 3.800 0 0 0 3.600 8.500H2z',
  x: 'M6.400 5 12 10.600 17.600 5 19 6.400 13.400 12l5.600 5.600-1.400 1.400-5.600-5.600L6.400 19 5 17.600l5.600-5.600L5 6.400z',
  heart: 'M12 20.500l-7.400-7.300a4.700 4.700 0 0 1 6.700-6.700l.7.700.7-.7a4.700 4.700 0 0 1 6.700 6.700z',
};
export const icon = (k, size = 18) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${ICONS[k]}"/></svg>`;

// Beacon pin: glowing orb on a stalk with a ring that pulses at its foot.
// Only the shapes marked "hit" (orb and stalk) take clicks, so pins that overlap can each still be picked.
export function pinSVG(cat, size = 56) {
  const c = (CAT[cat] && CAT[cat].color) || MARKER_COLOR, p = ICONS[cat] || ICONS.pin;
  return `<svg width="${size}" height="${size * 1.3}" viewBox="0 0 60 78" aria-hidden="true">
    <ellipse class="pulse" cx="30" cy="70" rx="12" ry="4.5" fill="none" stroke="${c}" stroke-width="2.5"/>
    <ellipse cx="30" cy="70" rx="5" ry="2" fill="${c}"/>
    <rect class="hit" x="28" y="40" width="4" height="30" rx="2" fill="#FFFFFF" opacity=".9"/>
    <circle cx="30" cy="26" r="25" fill="${c}" opacity=".22"/>
    <circle class="hit" cx="30" cy="26" r="18" fill="${c}"/>
    <path d="M30 8a18 18 0 0 1 0 36a24 24 0 0 0 0-36z" fill="${CORE}" opacity=".18"/>
    <circle cx="30" cy="26" r="12.5" fill="${CORE}"/>
    <g transform="translate(21.5 17.5) scale(${17 / 24})"><path fill="${MARK}" fill-rule="evenodd" d="${p}"/></g>
    <circle cx="19.5" cy="15" r="2.6" fill="#FFFFFF" opacity=".8"/></svg>`;
}

// A city on the globe: a round disc with the pin sign, or with a number when it stands for several cities.
export function discSVG(n, size = 40) {
  return `<svg width="${size}" height="${size}" viewBox="-30 -30 60 60" aria-hidden="true"><circle class="pulse" r="21" fill="none" stroke="${MARKER_COLOR}" stroke-width="2"/>
    <circle r="28" fill="${MARKER_COLOR}" opacity=".22"/><circle class="hit" r="22" fill="${MARKER_COLOR}"/><path d="M0-22a22 22 0 0 1 0 44 30 30 0 0 0 0-44z" fill="${CORE}" opacity=".18"/><circle r="16" fill="${CORE}"/>
    ${n ? `<text y="6.800" text-anchor="middle" font-family="${T.num || "Nunito"}, sans-serif" font-weight="900" font-size="19" fill="${MARK}">${n}</text>` : `<g transform="translate(-11.500 -11.500) scale(.96)"><path fill="${MARK}" fill-rule="evenodd" d="${ICONS.pin}"/></g>`}<circle cx="-13" cy="-13.500" r="2.800" fill="#FFFFFF" opacity=".8"/></svg>`;
}

export const cursorSVG = () => `<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M3 3 37 17 21 21z" fill="#FFFFFF"/><path d="M3 3 21 21 17 37z" fill="#FF4F8B"/><path d="M3 3 21 21 24 27z" fill="#C92E69"/></svg>`;

// Drawn stand-ins shown where a place has no photo yet.
export function placeholderTile(kind) {
  const [sky, hot, sun, cool, dark, light] = (T.tile || ['#2A1A7A', '#FF4F8B', '#FFC93C', '#5BE7F5', '#120A3D', '#3EDC97']);
  const wrap = s => `<svg viewBox="0 0 200 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
  // a hostel bunk bed, drawn wide and low so the short banner of a card shows all of it
  if (kind === 'stay') return wrap(`<rect width="320" height="100" fill="${sky}"/><circle cx="262" cy="26" r="10" fill="${sun}"/><circle cx="267" cy="22" r="9" fill="${sky}"/><circle cx="40" cy="22" r="1.800" fill="#fff" opacity=".7"/><circle cx="62" cy="48" r="1.500" fill="#fff" opacity=".5"/><circle cx="286" cy="58" r="1.600" fill="#fff" opacity=".6"/>
    <g fill="${dark}"><rect x="86" y="10" width="7" height="84" rx="3"/><rect x="227" y="10" width="7" height="84" rx="3"/></g><rect x="86" y="38" width="148" height="12" rx="4" fill="${hot}"/><rect x="86" y="78" width="148" height="12" rx="4" fill="${cool}"/><rect x="98" y="28" width="28" height="11" rx="5" fill="#fff"/><rect x="98" y="68" width="28" height="11" rx="5" fill="#fff"/><path d="M130 39q0-9 9-9h76q8 0 8 9zM130 79q0-9 9-9h76q8 0 8 9z" fill="#CFC2FF"/><g stroke="${sun}" stroke-width="3" stroke-linecap="round"><path d="M206 50v40M218 50v40M206 60h12M206 71h12M206 82h12"/></g>`).replace('viewBox="0 0 200 140"', 'viewBox="0 0 320 100"');
  if (kind === 'eat') return wrap(`<rect width="200" height="140" fill="${cool}"/><circle cx="100" cy="74" r="56" fill="#fff"/><circle cx="100" cy="74" r="42" fill="#DDF3FC"/>
    <circle cx="84" cy="66" r="19" fill="${sun}"/><circle cx="84" cy="66" r="11" fill="${hot}" opacity=".7"/><circle cx="118" cy="86" r="19" fill="${sun}"/><circle cx="118" cy="86" r="11" fill="${hot}" opacity=".7"/>
    <rect x="170" y="20" width="6" height="100" rx="3" fill="${dark}"/><rect x="18" y="20" width="6" height="100" rx="3" fill="${dark}"/>`);
  if (kind === 'drink') return wrap(`<rect width="200" height="140" fill="${sky}"/><circle cx="150" cy="40" r="22" fill="${sun}"/><path d="M0 104h200v36H0z" fill="${dark}"/>
    <path d="M70 34h60l-24 30v30h14v8H80v-8h14V64z" fill="${hot}"/><path d="M78 40h44l-9 11H87z" fill="#FFD9E6"/><circle cx="40" cy="60" r="4" fill="${cool}"/><circle cx="170" cy="86" r="4" fill="${light}"/>`);
  return wrap(`<rect width="200" height="140" fill="${sky}"/><circle cx="140" cy="62" r="34" fill="${sun}"/>
    <path d="M0 96h26V70h22v16h18V58h30v30h20V74h26v18h22V62h36v78H0z" fill="${hot}"/><path d="M0 112h200v28H0z" fill="${dark}"/>
    <path d="M0 40q50 22 100 4t100 6" fill="none" stroke="${light}" stroke-width="2"/>`);
}

export function burstHTML(color) {
  let s = `<i class="b-ring" style="--c:${color}"></i><i class="b-flash" style="--c:${color}"></i>`;
  for (let i = 0; i < 8; i++) s += `<i class="b-spark" style="--a:${i * 45}deg;--d:${58 + (i % 2) * 22}px;--c:${i % 2 ? '#FFFFFF' : color}"></i>`;
  return s;
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtCoord = (lat, lon) => `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
export function googleMapsUrl(p) {
  const u = new URL('https://www.google.com/maps/search/');
  u.searchParams.set('api', '1');
  u.searchParams.set('query', (p.google && p.google.query) || `${p.lat},${p.lon}`);
  if (p.google && p.google.placeId) u.searchParams.set('query_place_id', p.google.placeId);
  return u.href;
}
