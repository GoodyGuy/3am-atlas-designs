// The street map, painted in the site's colours.
// Data: OpenStreetMap via OpenFreeMap vector tiles (free, no key). Schema: OpenMapTiles.
// Road hierarchy reads by colour and width: motorways yellow, main roads cream, everything else white-mint.

export const MAP_COLORS = Object.assign({
  land: '#3EDC97', ground: '#8FEBC2', block: '#CFF8E5', blockEdge: '#45B388', blockShade: '#62CDA1', park: '#22BE85', wood: '#35C98F', sand: '#FFD98A',
  water: '#2F6FED', shore: '#6EA4FF', road: '#F0FFF8', roadEdge: '#6FD3A8', main: '#FFF3C4', mainEdge: '#DDBF63', motorway: '#FFC93C', motorwayEdge: '#D99A12',
  rail: '#1B0F52', label: '#0B5B4B', labelSoft: '#11705E', halo: '#E4FFF3', waterLabel: '#E3ECFF', station: '#22136B',
}, globalThis.THEME?.map);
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

export function buildMapStyle() {
  const layers = [
    { id: 'background', type: 'background', paint: { 'background-color': lin(4, C.land, 9.5, C.ground) } },
    { id: 'landcover-wood', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-color': C.wood, 'fill-opacity': lin(6, 0.35, 12, 0.7) } },
    { id: 'landcover-sand', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'sand'], paint: { 'fill-color': C.sand } },
    { id: 'landcover-ice', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'ice'], paint: { 'fill-color': C.ice || '#F2FBFF' } },
    { id: 'landuse-green', type: 'fill', source: 'osm', 'source-layer': 'landuse', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['cemetery', 'pitch', 'stadium', 'playground', 'garden']]], paint: { 'fill-color': C.green || '#57D49D' } },
    { id: 'park', type: 'fill', source: 'osm', 'source-layer': 'park', paint: { 'fill-color': C.park, 'fill-opacity': lin(8, 0.55, 12, 0.92) } },
    { id: 'landcover-grass', type: 'fill', source: 'osm', 'source-layer': 'landcover', minzoom: 11, filter: ['==', ['get', 'class'], 'grass'], paint: { 'fill-color': C.grass || '#4FD79E', 'fill-opacity': 0.75 } },
    { id: 'waterway', type: 'line', source: 'osm', 'source-layer': 'waterway', minzoom: 9, paint: { 'line-color': C.water, 'line-width': w(9, 1, 14, 4, 18, 14) }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
    { id: 'water-shore', type: 'line', source: 'osm', 'source-layer': 'water', minzoom: 9, paint: { 'line-color': C.shore, 'line-width': w(9, 1.5, 13, 5, 16, 9) }, layout: { 'line-join': 'round' } },
    { id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water', paint: { 'fill-color': C.water, 'fill-antialias': true } },
    { id: 'aeroway', type: 'line', source: 'osm', 'source-layer': 'aeroway', minzoom: 11, paint: { 'line-color': C.road, 'line-width': w(11, 1.5, 14, 10, 17, 40) } },
    { id: 'pedestrian-area', type: 'fill', source: 'osm', 'source-layer': 'transportation', minzoom: 14, filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['in', ['get', 'class'], ['literal', ['path', 'pedestrian']]]], paint: { 'fill-color': C.path || '#D5FBEA' } },
    // Buildings: plain shapes seen from above, with a fine outline and, close up, a small shadow, so a pin can be matched to its building.
    { id: 'building-shade', type: 'fill', source: 'osm', 'source-layer': 'building', minzoom: 14.5, paint: { 'fill-color': C.blockShade, 'fill-antialias': false, 'fill-translate': lin(14.5, ['literal', [0.6, 0.8]], 18, ['literal', [3.5, 4.5]]), 'fill-opacity': lin(14.5, 0, 15.2, 1) } },
    { id: 'building', type: 'fill', source: 'osm', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': C.block, 'fill-opacity': lin(13, 0, 13.7, 1) } },
    { id: 'building-edge', type: 'line', source: 'osm', 'source-layer': 'building', minzoom: 13.4, paint: { 'line-color': C.blockEdge, 'line-width': lin(13.4, 0.3, 15, 0.7, 16.5, 1.2, 18.5, 2), 'line-opacity': lin(13.4, 0, 14.2, 0.75, 15.5, 0.95) }, layout: { 'line-join': 'round' } },
    { id: 'ferry', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 10, filter: ['==', ['get', 'class'], 'ferry'], paint: { 'line-color': C.ferry || '#C9DBFF', 'line-width': 1.6, 'line-dasharray': [2, 3] } },
    { id: 'path', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 14.5, filter: ['all', ['==', ['geometry-type'], 'LineString'], ['==', ['get', 'class'], 'path']],
      paint: { 'line-color': C.path || '#D5FBEA', 'line-width': w(14.5, 1, 18, 5), 'line-dasharray': [1.5, 1.5] }, layout: { 'line-cap': 'round' } },
  ];
  const line = { 'line-cap': 'round', 'line-join': 'round' };
  const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'], isLine = ['==', ['geometry-type'], 'LineString'];
  // Tunnels first and faint, then every casing, then every fill, so junctions merge cleanly.
  for (const [id, f, z, , fill, , fw] of ROADS) layers.push({ id: `tunnel-${id}`, type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: z, filter: ['all', isLine, f, ['==', ['get', 'brunnel'], 'tunnel']],
    paint: { 'line-color': fill, 'line-width': fw, 'line-opacity': 0.45 }, layout: line });
  for (const [id, f, z, edge, , cw] of ROADS) layers.push({ id: `road-${id}-case`, type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: z, filter: ['all', isLine, f, notTunnel], paint: { 'line-color': edge, 'line-width': cw }, layout: line });
  layers.push({ id: 'rail', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 10, filter: ['all', isLine, ['in', ['get', 'class'], ['literal', ['rail', 'transit']]], notTunnel],
    paint: { 'line-color': C.rail, 'line-opacity': 0.42, 'line-width': w(10, 0.8, 14, 1.8, 18, 4), 'line-dasharray': [3, 2.5] } });
  for (const [id, f, z, , fill, , fw] of ROADS) layers.push({ id: `road-${id}`, type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: z, filter: ['all', isLine, f, notTunnel], paint: { 'line-color': fill, 'line-width': fw }, layout: line });
  layers.push(
    { id: 'border', type: 'line', source: 'osm', 'source-layer': 'boundary', maxzoom: 9, filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': C.border || '#149E76', 'line-width': 1.4, 'line-dasharray': [3, 2], 'line-opacity': 0.7 } },
    // ---- labels ----
    { id: 'label-water', type: 'symbol', source: 'osm', 'source-layer': 'water_name', minzoom: 5, layout: { 'text-field': name, 'text-font': FONT_IT, 'text-size': lin(5, 12, 12, 15, 16, 18), 'text-max-width': 7, 'text-letter-spacing': 0.06 },
      // Fades out at street level, where it would otherwise put big lettering on every named fountain and pond.
      paint: { 'text-color': C.waterLabel, 'text-halo-color': C.waterHalo || 'rgba(27,60,170,.55)', 'text-halo-width': 1.2, 'text-opacity': lin(13.6, 1, 14.4, 0) } },
    { id: 'label-waterway', type: 'symbol', source: 'osm', 'source-layer': 'waterway', minzoom: 12, layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': FONT_IT, 'text-size': 13, 'text-letter-spacing': 0.08 },
      paint: { 'text-color': C.waterLabel, 'text-halo-color': C.waterHalo || 'rgba(27,60,170,.55)', 'text-halo-width': 1.2 } },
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
    { id: 'label-park', type: 'symbol', source: 'osm', 'source-layer': 'park', minzoom: 13, filter: ['has', 'name'], layout: { 'text-field': name, 'text-font': FONT_IT, 'text-size': 12, 'text-max-width': 8 }, paint: { 'text-color': C.parkLabel || '#075C45', 'text-halo-color': C.halo, 'text-halo-width': 1.4 } },
    { id: 'label-neighbourhood', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 11.5, maxzoom: 16.5, filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood']]],
      layout: { 'text-field': name, 'text-font': FONT, 'text-size': lin(11.5, 11.5, 15, 15), 'text-letter-spacing': 0.06, 'text-max-width': 7, 'text-transform': 'uppercase', 'text-padding': 8 },
      paint: { 'text-color': C.label, 'text-opacity': 0.82, 'text-halo-color': C.halo, 'text-halo-width': 1.8 } },
    { id: 'label-town', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 8, maxzoom: 14, filter: ['in', ['get', 'class'], ['literal', ['town', 'village']]],
      layout: { 'text-field': name, 'text-font': FONT, 'text-size': lin(8, 11, 13, 15), 'text-max-width': 7 }, paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 1.8 } },
    { id: 'label-city', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 4, maxzoom: 12.5, filter: ['==', ['get', 'class'], 'city'],
      layout: { 'text-field': name, 'text-font': FONT, 'text-size': lin(4, 11, 8, 15, 12, 21), 'text-max-width': 7, 'symbol-sort-key': ['coalesce', ['get', 'rank'], 20] }, paint: { 'text-color': C.city || '#0A4A3D', 'text-halo-color': C.halo, 'text-halo-width': 2 } },
    { id: 'label-country', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 2.5, maxzoom: 6.5, filter: ['==', ['get', 'class'], 'country'],
      layout: { 'text-field': name, 'text-font': FONT, 'text-size': lin(3, 11, 6, 16), 'text-letter-spacing': 0.08, 'text-transform': 'uppercase', 'text-max-width': 6 }, paint: { 'text-color': C.city || '#0A4A3D', 'text-opacity': 0.75, 'text-halo-color': C.halo, 'text-halo-width': 1.6 } },
  );
  return {
    version: 8, name: 'Dusk Atlas',
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
    layers,
  };
}
