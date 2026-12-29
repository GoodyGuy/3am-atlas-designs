// Flat-vector cartoon globe on a 2D canvas.
// Expects these globals, loaded as plain scripts before this module: d3 (d3-array + d3-geo), topojson, WORLD110.
// The page drives it: set lon / lat / k / cx / cy, then call draw().

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const feat = (w, o) => topojson.feature(w, w.objects[o]);

  // One coastline for every zoom level. A second, far more detailed set used to be swapped in mid-zoom;
  // projecting it cost 30 to 60 ms a frame, which was the stutter. The city map takes over before the
  // simpler coastline has time to look blocky.
  const LAND110 = feat(WORLD110, 'land');
  const C110 = feat(WORLD110, 'countries').features;

  function rng(seed) {
    let a = seed;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Patches of colour painted over the land: [type, lon, lat, radius in degrees]
  const BIOMES = [
    ['desert', 3, 23, 12], ['desert', 20, 24, 11], ['desert', 46, 23, 9], ['desert', 133, -25, 11],
    ['desert', 102, 42, 8], ['desert', 20, -24, 6], ['desert', -110, 33, 6], ['desert', 62, 33, 6], ['desert', -69, -24, 4],
    ['forest', -62, -5, 13], ['forest', 22, 0, 9], ['forest', 102, 15, 7], ['forest', 114, 0, 6],
    ['forest', 60, 60, 11], ['forest', 100, 62, 13], ['forest', -105, 57, 12], ['forest', -75, 50, 7], ['forest', 14, 49, 5], ['forest', 140, -4, 5],
    ['ice', 0, -90, 23], ['ice', -42, 74, 11], ['ice', 0, 90, 13],
  ];
  const circle = d3.geoCircle().precision(4);
  // Each patch is a clump of overlapping circles so it reads as a blob, not a polka dot.
  const rb = rng(21);
  const BIOME_GEO = [];
  for (const [t, lon, lat, r] of BIOMES) {
    if (t === 'ice') { BIOME_GEO.push({ t, g: circle.center([lon, lat]).radius(r)() }); continue; }
    for (let i = 0; i < 5; i++) {
      const a = rb() * TAU, d = r * 0.7 * rb();
      BIOME_GEO.push({ t, g: circle.center([lon + (Math.cos(a) * d * 1.4) / Math.cos((lat * Math.PI) / 180), lat + Math.sin(a) * d * 0.7]).radius(r * (0.34 + rb() * 0.28))() });
    }
  }
  const BIOME_TYPES = ['desert', 'forest', 'ice'];

  // Clouds are short strokes along a parallel, drawn with fat round caps so they read as pills.
  const r1 = rng(11);
  const CLOUDS = [];
  for (let i = 0; i < 34; i++) {
    const lon = -180 + r1() * 360, lat = -52 + r1() * 104, rows = 1 + Math.floor(r1() * 3), base = 7 + r1() * 15;
    for (let r = 0; r < rows; r++) CLOUDS.push({ lon: lon + (r1() - 0.5) * 9, lat: lat + r * 3.1, len: base * (0.45 + r1() * 0.7) });
  }
  for (const c of CLOUDS) c.g = { type: 'LineString', coordinates: parallel(c.lon, c.lat, c.len) };
  const r2 = rng(5);
  const WAVES = { type: 'MultiLineString', coordinates: [] };
  for (let i = 0; i < 90; i++) {
    const lon = -180 + r2() * 360, lat = -60 + r2() * 120, len = 2 + r2() * 5;
    WAVES.coordinates.push(parallel(lon, lat, len));
  }
  const LIGHTS = [[-74, 40.7], [-118, 34], [-99, 19.4], [-46.6, -23.5], [-58.4, -34.6], [-0.1, 51.5], [2.3, 48.9], [13.4, 52.5], [12.5, 41.9],
    [-3.7, 40.4], [-9.1, 38.7], [37.6, 55.8], [29, 41], [31.2, 30], [3.4, 6.5], [28, -26.2], [36.8, -1.3], [55.3, 25.3], [72.9, 19.1], [77.2, 28.6],
    [88.4, 22.6], [100.5, 13.8], [103.8, 1.35], [106.8, -6.2], [105.8, 21], [114.2, 22.3], [121.5, 31.2], [116.4, 39.9], [127, 37.6], [139.7, 35.7],
    [135.5, 34.7], [151.2, -33.9], [144.9, -37.8], [174.8, -36.8], [-79.4, 43.7], [-87.6, 41.9], [-122.4, 37.8], [-123.1, 49.3], [-80.2, 25.8], [18.4, -33.9]];
  const GRATICULE = d3.geoGraticule().step([20, 20])();

  function parallel(lon, lat, len) {
    const pts = [];
    for (let d = -len / 2; d <= len / 2 + 0.01; d += Math.max(1, len / 8)) pts.push([lon + d, lat]);
    return pts;
  }

  class Globe {
    constructor(canvas, style, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.s = style;
      this.lon = opts.lon ?? 10; this.lat = opts.lat ?? 24; this.k = 1;
      this.cx = opts.cx ?? 0.5; this.cy = opts.cy ?? 0.5; this.R0 = opts.R ?? 300;
      this.spin = opts.spin ?? 6;            // degrees per second while idle
      this.drift = 0; this.highlight = null; this.alpha = 1; this.fly = null;
      this.overlay = null;                   // city map bitmap drawn over the globe: { img, w, h, a, s, cover }
      this.pixelScale = opts.pixelScale ?? 1;
      this.proj = d3.geoOrthographic().precision(0);   // 0 = no adaptive resampling: the data is already dense enough
      this.path = d3.geoPath(this.proj, this.ctx);
      this.resize();
    }
    resize() {
      this.W = this.canvas.offsetWidth; this.H = this.canvas.offsetHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.W * this.dpr); this.canvas.height = Math.round(this.H * this.dpr);
      this.setup();
    }
    setup() {
      this.R = this.R0 * this.k;
      this.px = this.cx * this.W; this.py = this.cy * this.H;
      // Only the part of the sphere that can reach the screen is sent through the projection.
      const far = Math.hypot(Math.max(this.px, this.W - this.px), Math.max(this.py, this.H - this.py));
      const cap = far >= this.R ? 90 : Math.min(90, (Math.asin(far / this.R) * 180) / Math.PI + 1.5);
      this.proj.clipAngle(cap).translate([this.px, this.py]).scale(this.R).rotate([-this.lon, -this.lat, this.s.tilt || 0]);
    }
    // Pass fresh = false right after draw() to reuse that frame's projection.
    project(lon, lat, fresh = true) {
      if (fresh) this.setup();
      const p = this.proj([lon, lat]);
      const d = d3.geoDistance([lon, lat], [this.lon, this.lat]);
      return { x: p[0], y: p[1], d, visible: d < 1.42 };
    }
    // to: { lon, lat, k, cx, cy, dip, tick(progress) }
    flyTo(to, ms, now, done) {
      this.fly = { from: { lon: this.lon, lat: this.lat, k: this.k, cx: this.cx, cy: this.cy }, to, ms, t0: now, done,
        interp: d3.geoInterpolate([this.lon, this.lat], [to.lon, to.lat]) };
    }
    step(now, dt) {
      const f = this.fly;
      if (f) {
        const p = clamp((now - f.t0) / f.ms, 0, 1), e = ease(p);
        const [lo, la] = f.interp(e);
        this.lon = lo; this.lat = la;
        // Zoom starts a touch after the turn does, and pulls back slightly mid-flight.
        // The pull-back uses sin squared so speed is zero at both ends: no kick at take-off, no jolt on landing.
        const z = ease(clamp((p - 0.12) / 0.88, 0, 1)), sn = Math.sin(Math.PI * p);
        this.k = Math.exp(lerp(Math.log(f.from.k), Math.log(f.to.k), z) - (f.to.dip ?? 0.2) * sn * sn);
        this.cx = lerp(f.from.cx, f.to.cx ?? f.from.cx, e); this.cy = lerp(f.from.cy, f.to.cy ?? f.from.cy, e);
        if (f.to.tick) f.to.tick(p);
        if (p >= 1) { this.fly = null; f.done && f.done(); }
      } else if (this.spin) {
        this.lon += (this.spin * dt) / 1000;
        if (this.lon > 180) this.lon -= 360;
      }
      this.drift += ((this.s.cloudSpeed ?? 1.6) * dt) / 1000;
    }
    drawOverlay() {
      const o = this.overlay, ctx = this.ctx, w = o.w * o.s, h = o.h * o.s;
      ctx.globalAlpha = o.a;
      ctx.drawImage(o.img, this.W / 2 - w / 2, this.H / 2 - h / 2, w, h);
      ctx.globalAlpha = 1;
    }
    draw() {
      const { ctx, s } = this, o = this.overlay;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (o && o.a >= 0.999 && o.s >= o.cover) { this.drawOverlay(); return; }   // the map hides the globe completely
      ctx.clearRect(0, 0, this.W, this.H);
      this.setup();
      const R = this.R, cx = this.px, cy = this.py, A = this.alpha;
      const land = LAND110;
      const puff = Math.max(1.5, Math.min(R * 0.008, 7));
      const lite = !!this.fly || this.lite;   // in flight: skip the rounding stroke on the coastline (costly, invisible in motion)
      const disc = (r = R) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); };
      ctx.globalAlpha = A;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';

      if (s.glow) {
        const g = ctx.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * s.glow.size);
        g.addColorStop(0, s.glow.color); g.addColorStop(1, s.glow.fade);
        ctx.fillStyle = g; disc(R * s.glow.size); ctx.fill();
      }
      for (const [r, col] of s.rings || []) { disc(R * r); ctx.fillStyle = col; ctx.fill(); }
      if (s.drop) { ctx.beginPath(); ctx.arc(cx + s.drop.x, cy + s.drop.y, R + (s.outline ? s.outline.w / 2 : 0), 0, TAU); ctx.fillStyle = s.drop.color; ctx.fill(); }

      disc(); ctx.fillStyle = s.ocean; ctx.fill();
      ctx.save(); disc(); ctx.clip();

      if (s.oceanMark) { ctx.beginPath(); this.path(WAVES); ctx.strokeStyle = s.oceanMark; ctx.lineWidth = clamp(R * 0.011, 2, 9); ctx.stroke(); }
      if (s.graticule) { ctx.beginPath(); this.path(GRATICULE); ctx.strokeStyle = s.graticule; ctx.lineWidth = 1.2; ctx.stroke(); }

      // The coastline is projected once per frame, then reused for shadow, fill, outline and clipping.
      const lp = new Path2D();
      this.path.context(lp)(land);
      const bp = {};
      for (const b of BIOME_GEO) {
        if (!s.biome || !s.biome[b.t]) continue;
        this.path.context(bp[b.t] || (bp[b.t] = new Path2D()))(b.g);
      }
      this.path.context(ctx);

      if (s.landShade) {
        ctx.save(); ctx.translate(0, clamp(R * 0.013, 2, 9));
        ctx.fillStyle = ctx.strokeStyle = s.landShade; ctx.lineWidth = puff; ctx.fill(lp); if (!lite) ctx.stroke(lp);
        ctx.restore();
      }
      ctx.fillStyle = ctx.strokeStyle = s.land; ctx.lineWidth = puff; ctx.fill(lp); if (!lite) ctx.stroke(lp);

      ctx.save(); ctx.clip(lp);
      for (const t of BIOME_TYPES) if (bp[t]) { ctx.fillStyle = s.biome[t]; ctx.fill(bp[t]); }
      if (this.highlight != null && s.highlight) {
        const f = C110.find(c => +c.id === this.highlight);
        if (f) { ctx.beginPath(); this.path(f); ctx.fillStyle = s.highlight; ctx.fill(); }
      }
      ctx.restore();
      if (s.coast) { ctx.strokeStyle = s.coast.color; ctx.lineWidth = s.coast.w; ctx.stroke(lp); }
      if (s.lights) {
        ctx.fillStyle = s.lights;
        for (const [lo, la] of LIGHTS) {
          if (d3.geoDistance([lo, la], [this.lon, this.lat]) > 1.5) continue;
          const p = this.proj([lo, la]); ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(2, R * 0.011), 0, TAU); ctx.fill();
        }
      }

      const ca = clamp(1 - (this.k - 1.3) / 1.5, 0, 1);
      if (s.cloud && ca > 0) {
        // Clouds thin out toward the edge of the disc so they do not smear along the limb.
        // The cloud layer turns a little faster than the ground. Each cloud is projected once, then stroked
        // up to three times (shadow, outline, body).
        const w = R * 0.04, items = [], tilt = s.tilt || 0;
        this.proj.rotate([-this.lon + this.drift, -this.lat, tilt]);
        for (const c of CLOUDS) {
          const fz = clamp(Math.cos(d3.geoDistance([c.lon + this.drift, c.lat], [this.lon, this.lat])) * 1.8, 0, 1);
          if (fz <= 0.14) continue;
          const p = new Path2D();
          this.path.context(p)(c.g);
          items.push({ p, fz });
        }
        this.path.context(ctx);
        this.proj.rotate([-this.lon, -this.lat, tilt]);
        const pass = (style, extra) => { ctx.strokeStyle = style; for (const it of items) { ctx.lineWidth = w * it.fz + extra; ctx.stroke(it.p); } };
        ctx.globalAlpha = A * ca;
        if (s.cloudShade) { ctx.save(); ctx.translate(R * 0.024, R * 0.031); pass(s.cloudShade, 0); ctx.restore(); }
        if (s.cloudOutline) pass(s.cloudOutline.color, s.cloudOutline.w * 2);
        pass(s.cloud, 0);
        ctx.globalAlpha = A;
      }

      if (s.shade) {
        ctx.fillStyle = s.shade.color;
        if (s.shade.type === 'half') ctx.fillRect(cx + R * s.shade.at, cy - R, R * 2, R * 2);
        else {
          ctx.beginPath(); ctx.rect(cx - R - 2, cy - R - 2, R * 2 + 4, R * 2 + 4);
          ctx.arc(cx - R * s.shade.dx, cy - R * s.shade.dy, R * s.shade.r, 0, TAU, true);
          ctx.fill('evenodd');
        }
      }
      if (s.rim) { ctx.beginPath(); ctx.arc(cx, cy, R * 0.93, Math.PI * 1.08, Math.PI * 1.4); ctx.strokeStyle = s.rim; ctx.lineWidth = R * 0.03; ctx.stroke(); }
      ctx.restore();
      if (s.outline) { disc(); ctx.strokeStyle = s.outline.color; ctx.lineWidth = s.outline.w; ctx.stroke(); }
      ctx.globalAlpha = 1;
      if (o && o.a > 0.001) this.drawOverlay();
    }
  }

export { Globe, clamp, lerp, ease, rng };
