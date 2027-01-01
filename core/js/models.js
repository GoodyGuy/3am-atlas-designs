// Brings option 9's modelled sights (street.js) to the 3D view of this site. They are a big download, so they are fetched
// once a street map is open, and nothing of them runs before the 3D button is pressed. If they cannot be fetched, the 3D
// view shows the plain buildings, as it would without this file.
import { loadSite } from './site.js';
import { cutout } from './cutout.js';

let map = null, on = false, fetching = null, failed = false;
const script = src => new Promise((yes, no) => { const s = document.createElement('script'); s.src = src; s.onload = yes; s.onerror = no; document.head.append(s); });
const T = globalThis.THEME = {
  lead: ['lisbon', 'london', 'budapest', 'barcelona', 'venice', 'stockholm', 'toronto'], nearer: .25,
  street3d(m) { map = m; cutout(m); m.once('idle', fetchModels); },             // the map's own blocks step aside for the models
  tilt3d(v) { on = v; if (v) fetchModels(); },
  model3d: () => !failed,                                                        // until they are here no pin colours a building that may be replaced
};
globalThis.KIT = { calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
function fetchModels() {
  return fetching ||= Promise.all([loadSite(), script('js/lands.js')])
    .then(([site]) => { globalThis.CITIES = site.cities.filter(c => c.status === 'live' && c.count > 0); return import('./street.js'); })
    .then(() => {
      const named = T.model3d;
      T.model3d = p => named(p) || map.queryRenderedFeatures(map.project([p.lon, p.lat]), { layers: ['building'] }).some(f => f.properties.model);
      if (on) T.tilt3d(true, map);
    })
    .catch(e => { failed = true; console.warn('3D models:', e.message || e); map.triggerRepaint(); });
}
