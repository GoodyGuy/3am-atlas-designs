// What makes the street map feel like the home page: the globe's own texture on the land, the sea and the buildings.
// land, sea and roof each paint one square tile that repeats over the map. They are called nine times, shifted by one tile
// each way with the same dice, so whatever runs over an edge comes back in on the other side and no seams show.
import { rng } from './rng.js';

const TILE = 256;                                             // 128 map pixels, drawn twice as sharp
export const SKIN = globalThis.THEME?.skin || {
  // The little dashes of the globe's ocean.
  sea(c, s, r) { c.lineCap = 'round'; c.strokeStyle = 'rgba(130,185,255,.6)'; c.lineWidth = 5; for (let i = 0; i < 5; i++) { const x = r() * s, y = (i + 0.2 + r() * 0.6) * s / 5, w = 14 + r() * 30; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke(); } },
  // Soft round tufts, darker below and lighter above, like the hills behind the headline.
  land(c, s, r) { for (let i = 0; i < 9; i++) { const x = r() * s, y = r() * s, w = 5 + r() * 9; c.fillStyle = 'rgba(16,140,104,.17)'; c.beginPath(); c.arc(x, y, w, 0, 7); c.fill(); c.fillStyle = 'rgba(214,255,236,.2)'; c.beginPath(); c.arc(x - 2, y - 3, w * 0.8, 0, 7); c.fill(); } },
};

// The satellite pictures some planets are made of (NASA, free to use, no key), for the way down to a city.
export const PHOTO = {
  day: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
  night: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_CityLights_2012/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg',
};

// Gives a map its textures, and a veil between the map and its pins that carries the page's light and shade (--veil in the CSS).
export function dress(map) {
  const add = () => { for (const k of ['land', 'sea', 'roof']) {
    if (!SKIN[k] || map.hasImage(`skin-${k}`)) continue;
    const el = document.createElement('canvas'), c = el.getContext('2d'); el.width = el.height = TILE;
    for (const x of [-TILE, 0, TILE]) for (const y of [-TILE, 0, TILE]) { c.save(); c.translate(x, y); SKIN[k](c, TILE, rng(7)); c.restore(); }
    map.addImage(`skin-${k}`, c.getImageData(0, 0, TILE, TILE), { pixelRatio: 2 });
  } };
  map.on('style.load', add); map.on('styleimagemissing', add);
  const veil = document.createElement('div'); veil.className = 'mapveil'; map.getCanvas().after(veil);
  return map;
}
