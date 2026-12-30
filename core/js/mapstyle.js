// The street map, painted in the site's colours.
// Data: OpenStreetMap via OpenFreeMap vector tiles (free, no key). Schema: OpenMapTiles.
// Road hierarchy reads by colour and width: motorways yellow, main roads cream, everything else white-mint.

import { SKIN, PHOTO } from './mapskin.js';

// far: land seen from far away. rest and been (a file of outlines): a planet that paints the countries Mady knows in a colour of
// their own gives those the land colour, and the others this one. grid, slab, glow, tones, sky, horizon, fog and light are optional.
export const MAP_COLORS = Object.assign({
  land: '#3EDC97', ground: '#5BE3AA', block: '#C9F9E2', blockEdge: '#2BA67F', blockShade: '#37BE8E', park: '#22BE85', wood: '#25B980', sand: '#FFD166',
  green: '#3DD091', grass: '#3FD596', path: '#C9F9E2', ferry: '#C9DBFF', ice: '#F2FBFF', slab: '#149E76',
  water: '#2F6FED', shore: '#8FC2FF', road: '#F3FFFA', roadEdge: '#2FB98A', main: '#FFF0B8', mainEdge: '#C9A33F', motorway: '#FFC93C', motorwayEdge: '#C9860C',
  rail: '#1B0F52', label: '#1B0F52', labelSoft: '#2F2378', halo: '#D6FFEC', waterLabel: '#E3ECFF', waterHalo: 'rgba(27,60,170,.55)', station: '#22136B', border: '#149E76', city: '#1B0F52', parkLabel: '#064D3A',
  tones: ['#CFFAE6', '#A6EFCD', '#EFFFF8', '#D8C8FF', '#FFC9DC'], tower: '#8E6BE8', sky: '#3A1FA0', horizon: '#FF9EC4', fog: '#B98CF0', light: { color: '#F0E6FF', intensity: 0.32 },
}, { slab: 0, light: 0 }, globalThis.THEME?.map);
const C = MAP_COLORS;
const name = ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']];
const w = (...stops) => ['interpolate', ['exponential', 1.6], ['zoom'], ...stops];   // road widths grow with zoom
const lin = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops];
const FONT = ['Noto Sans Bold'], FONT_IT = ['Noto Sans Italic'];

const ROADS = [
  // id, filter on class, min zoom, casing colour, fill colour, casing widths, fill widths
  ['minor', ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track']]], 12.5, C.roadEdge, C.road, w(12.5, 0.9, 14, 4.4, 16, 10, 18, 22), w(12.5, 0.4, 14, 2.8, 16, 7.6, 18, 18)],
  ['tertiary', ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary']]], 10, C.roadEdge, C.road, w(10, 1, 13, 4.6, 14, 7.5, 16, 15, 18, 30), w(10, 0.5, 13, 3, 14, 5.4, 16, 12, 18, 25)],
  ['main', ['in', ['get', 'class'], ['literal', ['primary', 'trunk']]], 7, C.mainEdge, C.main, w(7, 1, 11, 3.6, 13, 7, 14, 10, 16, 19, 18, 36), w(7, 0.5, 11, 2.2, 13, 5, 14, 7.6, 16, 15.5, 18, 30)],
  ['motorway', ['==', ['get', 'class'], 'motorway'], 5, C.motorwayEdge, C.motorway, w(5, 1.2, 9, 3, 12, 6.5, 14, 12, 16, 22, 18, 40), w(5, 0.6, 9, 1.8, 12, 4.4, 14, 9, 16, 18, 18, 34)],
];

// Every tenth line of longitude and latitude, as on a drawn globe.
const grid = () => { const g = []; for (let a = -180; a <= 180; a += 10) g.push([[a, -84], [a, 84]]); for (let b = -80; b <= 80; b += 10) g.push([[-180, b], [180, b]]); return { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: g } }; };
// Buildings of different heights take turns with the colours of the design.
export const blockColor = C.tones ? ['match', ['%', ['round', ['*', ['coalesce', ['get', 'render_height'], 5], 3]], C.tones.length], ...C.tones.slice(1).flatMap((t, i) => [i + 1, t]), C.tones[0]] : C.block;

export function buildMapStyle() {
  const photo = SKIN.photo, land = lin(4, C.land, 9.5, C.ground);
  const layers = [
    { id: 'background', type: 'background', paint: { 'background-color': C.rest ? lin(7.5, C.rest, 9.5, C.ground) : land } },
    ...(C.been ? [{ id: 'been', type: 'fill', source: 'been', maxzoom: 9.6, paint: { 'fill-color': land, 'fill-opacity': lin(9, 1, 9.6, 0) } }, { id: 'been-edge', type: 'line', source: 'been', maxzoom: 9.6, paint: { 'line-color': land, 'line-width': 3, 'line-opacity': lin(9, 1, 9.6, 0) } }] : []),
    { id: 'landcover-wood', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-color': C.wood, 'fill-opacity': lin(6, 0.35, 12, 0.7) } },
    { id: 'landcover-sand', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'sand'], paint: { 'fill-color': C.sand } },
    { id: 'landcover-ice', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'ice'], paint: { 'fill-color': C.ice } },
    { id: 'landuse-green', type: 'fill', source: 'osm', 'source-layer': 'landuse', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['cemetery', 'pitch', 'stadium', 'playground', 'garden']]], paint: { 'fill-color': C.green } },
    { id: 'park', type: 'fill', source: 'osm', 'source-layer': 'park', paint: { 'fill-color': C.park, 'fill-opacity': lin(8, 0.55, 12, 0.92) } },
    { id: 'landcover-grass', type: 'fill', source: 'osm', 'source-layer': 'landcover', minzoom: 11, filter: ['==', ['get', 'class'], 'grass'], paint: { 'fill-color': C.grass, 'fill-opacity': 0.75 } },
    ...(photo ? [{ id: 'photo', type: 'raster', source: 'photo', paint: { 'raster-opacity': photo === 'night' ? lin(7.8, 1, 10, 0) : lin(8, 1, 10.5, 0.3, 15, 0.06), 'raster-fade-duration': 0, ...SKIN.tone } }] : []),
    ...(SKIN.land ? [{ id: 'skin-land', type: 'background', paint: { 'background-pattern': 'skin-land', 'background-opacity': SKIN.fade ? lin(7, SKIN.fade[0], 11, SKIN.fade[1]) : 1 } }] : []),
    // Seen from far out the land is a slab with a thick lower edge, like on the globe: the sea, pushed up a little, in the colour of that edge.
    ...(C.slab ? [{ id: 'slab', type: 'fill', source: 'osm', 'source-layer': 'water', maxzoom: 10, paint: { 'fill-color': C.slab, 'fill-antialias': false, 'fill-translate': [0, -5], 'fill-opacity': lin(8.5, 1, 10, 0) } }] : []),
    { id: 'waterway', type: 'line', source: 'osm', 'source-layer': 'waterway', minzoom: 9, paint: { 'line-color': C.water, 'line-width': w(9, 1, 14, 4, 18, 14) }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
    { id: 'water-shore', type: 'line', source: 'osm', 'source-layer': 'water', minzoom: photo ? 9 : 3, paint: { 'line-color': C.shore, 'line-width': w(3, 1.6, 9, 2.4, 13, 5, 16, 9) }, layout: { 'line-join': 'round' } },
    { id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water', paint: { 'fill-color': C.water, 'fill-antialias': true, 'fill-opacity': photo ? lin(7.5, 0, 10, 1) : 1 } },
    ...(SKIN.sea ? [{ id: 'skin-sea', type: 'fill', source: 'osm', 'source-layer': 'water', minzoom: photo ? 9 : 0, paint: { 'fill-pattern': 'skin-sea', 'fill-antialias': false } }] : []),
    ...(C.grid ? [{ id: 'grid', type: 'line', source: 'grid', maxzoom: 10, paint: { 'line-color': C.grid, 'line-width': 1.2, 'line-opacity': lin(8, 1, 10, 0) } }] : []),
    { id: 'aeroway', type: 'line', source: 'osm', 'source-layer': 'aeroway', minzoom: 11, paint: { 'line-color': C.road, 'line-width': w(11, 1.5, 14, 10, 17, 40) } },
    { id: 'pedestrian-area', type: 'fill', source: 'osm', 'source-layer': 'transportation', minzoom: 14, filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['in', ['get', 'class'], ['literal', ['path', 'pedestrian']]]], paint: { 'fill-color': C.path } },
    // Buildings: plain shapes seen from above, with a fine outline and, close up, a small shadow, so a pin can be matched to its building.
    { id: 'building-shade', type: 'fill', source: 'osm', 'source-layer': 'building', minzoom: 14.5, paint: { 'fill-color': C.blockShade, 'fill-antialias': false, 'fill-translate': lin(14.5, ['literal', [0.6, 0.8]], 18, ['literal', [3.5, 4.5]]), 'fill-opacity': lin(14.5, 0, 15.2, 1) } },
    { id: 'building', type: 'fill', source: 'osm', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': blockColor, 'fill-opacity': lin(13, 0, 13.7, 1) } },
    { id: 'building-edge', type: 'line', source: 'osm', 'source-layer': 'building', minzoom: 13.4, paint: { 'line-color': C.blockEdge, 'line-width': lin(13.4, 0.3, 15, 0.7, 16.5, 1.2, 18.5, 2), 'line-opacity': lin(13.4, 0, 14.2, 0.75, 15.5, 0.95) }, layout: { 'line-join': 'round' } },
    { id: 'ferry', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 10, filter: ['==', ['get', 'class'], 'ferry'], paint: { 'line-color': C.ferry, 'line-width': 1.6, 'line-dasharray': [2, 3] } },
    { id: 'path', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 14.5, filter: ['all', ['==', ['geometry-type'], 'LineString'], ['==', ['get', 'class'], 'path']],
      paint: { 'line-color': C.path, 'line-width': w(14.5, 1, 18, 5), 'line-dasharray': [1.5, 1.5] }, layout: { 'line-cap': 'round' } },
  ];
  const line = { 'line-cap': 'round', 'line-join': 'round' };
  const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'], isLine = ['==', ['geometry-type'], 'LineString'];
  const far = lin(5.5, C.roadsFar ?? 0.3, 8, 1);                          // from far out the roads step back: the planet has none
  // Tunnels first and faint, then every casing, then every fill, so junctions merge cleanly.
  for (const [id, f, z, , fill, , fw] of ROADS) layers.push({ id: `tunnel-${id}`, type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: z, filter: ['all', isLine, f, ['==', ['get', 'brunnel'], 'tunnel']],
    paint: { 'line-color': fill, 'line-width': fw, 'line-opacity': 0.45 }, layout: line });
  if (C.glow) for (const [id, f, z] of ROADS.slice(1)) layers.push({ id: `glow-${id}`, type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: Math.max(z, 8), filter: ['all', isLine, f, notTunnel], paint: { 'line-color': C.glow, 'line-width': w(8, 7, 12, 14, 14, 26, 16, 44, 18, 80), 'line-blur': w(8, 6, 12, 12, 14, 24, 16, 40, 18, 74), 'line-opacity': id === 'tertiary' ? 0.22 : 0.4 }, layout: line });
  for (const [id, f, z, edge, , ew] of ROADS) layers.push({ id: `road-${id}-case`, type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: z, filter: ['all', isLine, f, notTunnel], paint: { 'line-color': edge, 'line-width': ew, 'line-opacity': far }, layout: line });
  layers.push({ id: 'rail', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 10, filter: ['all', isLine, ['in', ['get', 'class'], ['literal', ['rail', 'transit']]], notTunnel],
    paint: { 'line-color': C.rail, 'line-opacity': 0.42, 'line-width': w(10, 0.8, 14, 1.8, 18, 4), 'line-dasharray': [3, 2.5] } });
  for (const [id, f, z, , fill, , fw] of ROADS) layers.push({ id: `road-${id}`, type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: z, filter: ['all', isLine, f, notTunnel], paint: { 'line-color': fill, 'line-width': fw, 'line-opacity': far }, layout: line });
  layers.push(
    { id: 'border', type: 'line', source: 'osm', 'source-layer': 'boundary', maxzoom: 9, filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': C.border, 'line-width': 1.4, 'line-dasharray': [3, 2], 'line-opacity': 0.7 } },
    // ---- labels ----
    { id: 'label-water', type: 'symbol', source: 'osm', 'source-layer': 'water_name', minzoom: 5, layout: { 'text-field': name, 'text-font': FONT_IT, 'text-size': lin(5, 12, 12, 15, 16, 18), 'text-max-width': 7, 'text-letter-spacing': 0.06 },
      // Fades out at street level, where it would otherwise put big lettering on every named fountain and pond.
      paint: { 'text-color': C.waterLabel, 'text-halo-color': C.waterHalo, 'text-halo-width': 1.2, 'text-opacity': lin(13.6, 1, 14.4, 0) } },
    { id: 'label-waterway', type: 'symbol', source: 'osm', 'source-layer': 'waterway', minzoom: 12, layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': FONT_IT, 'text-size': 13, 'text-letter-spacing': 0.08 },
      paint: { 'text-color': C.waterLabel, 'text-halo-color': C.waterHalo, 'text-halo-width': 1.2 } },
    { id: 'label-road-minor', type: 'symbol', source: 'osm', 'source-layer': 'transportation_name', minzoom: 14.6, filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track', 'path']]],
      layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': FONT, 'text-size': lin(14.6, 10.5, 18, 13.5), 'symbol-spacing': 320, 'text-max-angle': 30 },
      paint: { 'text-color': C.labelSoft, 'text-halo-color': C.halo, 'text-halo-width': 1.5 } },
    { id: 'label-road-main', type: 'symbol', source: 'osm', 'source-layer': 'transportation_name', minzoom: 12.2, filter: ['in', ['get', 'class'], ['literal', ['primary', 'trunk', 'secondary', 'tertiary']]],
      layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': FONT, 'text-size': lin(12.2, 10.5, 15, 12.5, 18, 15), 'symbol-spacing': 360, 'text-max-angle': 30 },
      paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 1.8 } },
    { id: 'label-motorway', type: 'symbol', source: 'osm', 'source-layer': 'transportation_name', minzoom: 9, filter: ['==', ['get', 'class'], 'motorway'],
      layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'ref'], name], 'text-font': FONT, 'text-size': lin(9, 10.5, 14, 13), 'symbol-spacing': 420, 'text-rotation-alignment': 'viewport' },
      paint: { 'text-color': '#4A2E00', 'text-halo-color': C.motorway, 'text-halo-width': 3.2 } },
    { id: 'station-dot', type: 'circle', source: 'osm', 'source-layer': 'poi', minzoom: 13.5, filter: ['all', ['==', ['get', 'class'], 'railway'], ['in', ['get', 'subclass'], ['literal', ['station', 'subway', 'halt']]]],
      paint: { 'circle-radius': lin(13.5, 3, 17, 6), 'circle-color': C.station, 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 2 } },
    { id: 'label-station', type: 'symbol', source: 'osm', 'source-layer': 'poi', minzoom: 14.2, filter: ['all', ['==', ['get', 'class'], 'railway'], ['in', ['get', 'subclass'], ['literal', ['station', 'subway', 'halt']]]],
      layout: { 'text-field': name, 'text-font': FONT, 'text-size': 11.5, 'text-offset': [0, 0.9], 'text-anchor': 'top', 'text-max-width': 8 }, paint: { 'text-color': C.station, 'text-halo-color': C.halo, 'text-halo-width': 1.6 } },
    { id: 'label-airport', type: 'symbol', source: 'osm', 'source-layer': 'aerodrome_label', minzoom: 9.5, layout: { 'text-field': name, 'text-font': FONT, 'text-size': 12, 'text-max-width': 8 }, paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 1.6 } },
    { id: 'label-park', type: 'symbol', source: 'osm', 'source-layer': 'park', minzoom: 13, filter: ['has', 'name'], layout: { 'text-field': name, 'text-font': FONT_IT, 'text-size': 12, 'text-max-width': 8 }, paint: { 'text-color': C.parkLabel, 'text-halo-color': C.halo, 'text-halo-width': 1.4 } },
    { id: 'label-neighbourhood', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 11.5, maxzoom: 16.5, filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood']]],
      layout: { 'text-field': name, 'text-font': FONT, 'text-size': lin(11.5, 11.5, 15, 15), 'text-letter-spacing': 0.06, 'text-max-width': 7, 'text-transform': 'uppercase', 'text-padding': 8 },
      paint: { 'text-color': C.label, 'text-opacity': 0.82, 'text-halo-color': C.halo, 'text-halo-width': 1.8 } },
    { id: 'label-town', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 8, maxzoom: 14, filter: ['in', ['get', 'class'], ['literal', ['town', 'village']]],
      layout: { 'text-field': name, 'text-font': FONT, 'text-size': lin(8, 11, 13, 15), 'text-max-width': 7 }, paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 1.8 } },
    { id: 'label-city', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 4, maxzoom: 12.5, filter: ['==', ['get', 'class'], 'city'],
      layout: { 'text-field': name, 'text-font': FONT, 'text-size': lin(4, 11, 8, 15, 12, 21), 'text-max-width': 7, 'symbol-sort-key': ['coalesce', ['get', 'rank'], 20] }, paint: { 'text-color': C.city, 'text-halo-color': C.halo, 'text-halo-width': 2 } },
    { id: 'label-country', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 2.5, maxzoom: 6.5, filter: ['==', ['get', 'class'], 'country'],
      layout: { 'text-field': name, 'text-font': FONT, 'text-size': lin(3, 11, 6, 16), 'text-letter-spacing': 0.08, 'text-transform': 'uppercase', 'text-max-width': 6 }, paint: { 'text-color': photo ? '#FFFFFF' : C.city, 'text-opacity': 0.9, 'text-halo-color': photo ? 'rgba(4,14,34,.7)' : C.halo, 'text-halo-width': 1.6 } },
  );
  return {
    version: 8, name: 'Dusk Atlas',
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      ...(photo && { photo: { type: 'raster', tiles: [PHOTO[photo]], tileSize: 256, maxzoom: 8 } }), ...(C.been && { been: { type: 'geojson', data: new URL(C.been, location.href).href } }),
      ...(C.grid && { grid: { type: 'geojson', data: grid() } }) },
    layers,
  };
}
