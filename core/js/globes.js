// Globes for the designs. Each has the same handles as the real site's globe, so the engine can turn it, zoom it down to
// the streets and hang pins on it.
(() => {
  const base = o => ({ lon: o.lon, lat: o.lat, cx: o.cx, cy: o.cy, k: 1, R0: 300, drift: 0, highlight: null, lite: false, get R() { return this.R0 * this.k; } });
  const share = (g, canvas, res) => Object.assign(Object.defineProperties({}, Object.getOwnPropertyDescriptors(g)), {
    canvas, resize() { this.W = canvas.offsetWidth; this.H = canvas.offsetHeight; this.dpr = res || Math.min(devicePixelRatio || 1, 2); const w = Math.max(1, Math.round(this.W * this.dpr)), h = Math.max(1, Math.round(this.H * this.dpr)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } },
    setup() { this.proj = (this.proj || d3.geoOrthographic().clipAngle(90)).translate([this.W * this.cx, this.H * this.cy]).scale(this.R).rotate([-this.lon, -this.lat, -(this.tilt || 0) * Math.max(0, Math.min(1, 1 - (this.k - 1) * 1.1))]).precision(this.lite ? 1.4 : .6); },
    project(lon, lat, fresh = true) { if (fresh || !this.proj) this.setup(); const p = this.proj([lon, lat]), d = d3.geoDistance([lon, lat], [this.lon, this.lat]); return { x: p[0], y: p[1], d, visible: d < 1.42 }; } });
  const THEMEG = window.TG = {
    // paint(ctx, path, g): g has lon, lat, R, W, H, x, y (the middle). path(geo) starts and traces a shape.
    drawn(canvas, o, paint, res) { const g = share(base(o), canvas, res), c = canvas.getContext('2d', { willReadFrequently: !!res }); g.resize();
      Object.assign(g, { draw() { this.setup(); this.x = this.W * this.cx; this.y = this.H * this.cy; const p = d3.geoPath(this.proj, c); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); paint(c, s => { c.beginPath(); p(s); }, this); } }); return g; },
    // the bare handles, for a globe that draws itself (kit3d.js)
    raw: (canvas, o) => share(base(o), canvas),
    disc(c, g, r = g.R) { c.beginPath(); c.arc(g.x, g.y, r, 0, 7); },
    grid: null,
    // A satellite Earth (NASA pictures) lit by a sun. look: { day: 0..1, sunLon, sun: [x, y, z], stars }
    earth(canvas, o, look = {}) { const g = share(base(o), canvas); g.resize(); g.look = look; const P = '../core/img/earth/';
      const e = makeEarth(canvas, { day: P + (look.day ? 'day2k.webp' : 'day.webp'), night: P + 'night.webp', relief: P + 'relief.webp' }, { ...look });
      let ok = false; e.ready.then(() => { ok = true; });
      Object.assign(g, { draw() { this.setup(); if (!ok) return; Object.assign(e.s, { lon: this.lon, lat: this.lat, cx: this.cx, cy: this.cy, R: this.R }, g.look); e.draw(); g.after?.(g); } }); return g; },
  };
  THEMEG.graticule = () => (THEMEG.grid ||= d3.geoGraticule10());
})();
// A real Earth: NASA day and night pictures on a ball, lit by a sun that can be moved. No library.
function makeEarth(canvas, src, o) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }), RAD = Math.PI / 180;
  const s = Object.assign({ lon: 0, lat: 30, cx: .5, cy: .5, R: 300, sunLon: 0, sunLat: 8, day: 0, stars: 1 }, o);
  if (!gl) return { s, draw() {}, project: () => null, ready: Promise.resolve() };
  const sh = (t, c) => { const x = gl.createShader(t); gl.shaderSource(x, c); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, `#version 300 es
  void main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}`));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
  precision highp float; uniform sampler2D D,N,H; uniform vec2 res,ctr,ll; uniform float R,day,stars; uniform vec3 sun; out vec4 o;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec2 uvOf(vec3 n){float c=cos(ll.y),q=sin(ll.y);vec3 e=vec3(n.x,n.y*c+n.z*q,-n.y*q+n.z*c);return vec2((atan(e.x,e.z)+ll.x)/6.2831853+.5,.5-asin(clamp(e.y,-1.,1.))/3.1415927);}
  void main(){
    vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y), d=(px-ctr)/R; d.y=-d.y; float r=length(d), aa=1.2/R; vec4 col=vec4(0.);
    if(stars>0.){ vec2 q=px/7., g=floor(q); float h=hash(g); if(h>.986){float b=(h-.986)/.014, m=smoothstep(.2+.16*b,.05,length(fract(q)-vec2(.3)-.4*vec2(hash(g+7.),hash(g+3.))))*(.12+.88*b*b); col+=vec4(vec3(.78,.86,1.)*m,m)*stars;} }
    float lit=dot(normalize(vec3(d,.15)),sun);
    if(r>1.-aa){ float k=r-1.; float g=exp(-k*26.)*.75+exp(-k*7.)*.22; float a=g*mix(smoothstep(-.35,.6,lit),1.,day*.6); vec3 c=mix(vec3(.30,.55,1.),vec3(1.,.55,.30),smoothstep(.5,0.,abs(lit+.02))*(1.-day)*.55); col=mix(col,vec4(c*a,a),clamp(a*1.2,0.,1.)); col.rgb=max(col.rgb,c*a);}
    if(r<1.+aa){ float z=sqrt(max(0.,1.-min(r*r,1.))); vec3 n=vec3(d,z); vec2 a=uvOf(n), b=vec2(fract(a.x+.5)-.5,a.y), dx=dFdx(a),dy=dFdy(a),ex=dFdx(b),ey=dFdy(b); if(dot(ex,ex)+dot(ey,ey)<dot(dx,dx)+dot(dy,dy)){dx=ex;dy=ey;}
      vec2 uv=vec2(fract(a.x),a.y); vec3 dc=textureGrad(D,uv,dx,dy).rgb, nc=textureGrad(N,uv,dx,dy).rgb; vec3 hh=textureGrad(H,uv,dx,dy).rgb; float e=1./1024.; float gx=textureGrad(H,uv+vec2(e,0.),dx,dy).r-hh.r, gy=textureGrad(H,uv+vec2(0.,e*2.),dx,dy).r-hh.r;
      vec3 m=normalize(n+vec3(-gx,gy,0.)*2.4); float l=dot(m,sun), flat_=dot(n,sun); float dm=smoothstep(-.10,.20,flat_);
      dc=pow(dc,vec3(.88))*1.12; float w=hh.g; vec3 refl=reflect(-sun,n); float sp=pow(max(refl.z,0.),28.)*w*.55*dm;
      vec3 lightC=dc*(max(l,0.)*1.12+.05)+vec3(1.,.93,.8)*sp;
      float li=smoothstep(.055,.46,nc.r-max(0.,nc.b-nc.r)*1.1); vec3 city=mix(vec3(1.,.62,.28),vec3(1.,.90,.70),li)*li*1.5+nc*vec3(.20,.32,.56)*.95+vec3(.010,.018,.042);
      vec3 c=mix(city,lightC,dm); c+=vec3(1.,.42,.16)*exp(-pow((flat_-.03)*8.,2.))*.17;
      vec3 dayC=dc*(.62+.62*max(l,0.))+vec3(1.)*sp*.6; c=mix(c,dayC,day);
      float f=pow(1.-z,3.2); vec3 air=vec3(.36,.62,1.); c=mix(c,air*(mix(.10+dm*1.05,1.1,day)),f*mix(.35+dm*.45,.75,day));
      float cov=smoothstep(1.+aa,1.-aa,r); col=mix(col,vec4(c,1.),cov);} o=col; }`));
  gl.linkProgram(p); gl.useProgram(p); gl.bindVertexArray(gl.createVertexArray());
  const U = Object.fromEntries(['D', 'N', 'H', 'res', 'ctr', 'll', 'R', 'day', 'stars', 'sun'].map(n => [n, gl.getUniformLocation(p, n)]));
  const load = (u, unit) => new Promise(ok => { const im = new Image(); im.onload = () => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); ok(); }; im.src = u; });
  const view = (lon, lat) => { const a = (lon - s.lon) * RAD, b = lat * RAD, c = s.lat * RAD, x = Math.cos(b) * Math.sin(a), y = Math.sin(b), z = Math.cos(b) * Math.cos(a); return [x, y * Math.cos(c) - z * Math.sin(c), y * Math.sin(c) + z * Math.cos(c)]; };
  function draw() {
    const W = canvas.clientWidth, Hh = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2); if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(Hh * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hh * dpr); }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(U.D, 0); gl.uniform1i(U.N, 1); gl.uniform1i(U.H, 2); gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform2f(U.ctr, s.cx * canvas.width, s.cy * canvas.height); gl.uniform2f(U.ll, s.lon * RAD, s.lat * RAD); gl.uniform1f(U.R, s.R * dpr); gl.uniform1f(U.day, s.day); gl.uniform1f(U.stars, s.stars);
    gl.uniform3fv(U.sun, s.sun || view(s.sunLon, s.sunLat)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const project = (lon, lat) => { const v = view(lon, lat); return { x: s.cx * canvas.clientWidth + v[0] * s.R, y: s.cy * canvas.clientHeight - v[1] * s.R, z: v[2] }; };
  return { s, draw, project, ready: Promise.all([load(src.day, 0), load(src.night, 1), load(src.relief, 2)]) };
}
