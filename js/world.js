// Renderer, sky, maps, collision
'use strict';
const cv = $('c');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: SET.gfx !== 'low', powerPreference: 'high-performance' });
R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#fff', 90, 260);
const cam = new THREE.PerspectiveCamera(78, 1, .03, 900); cam.rotation.order = 'YXZ'; scene.add(cam);
const hemi = new THREE.HemisphereLight('#fff', '#888', .7); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true;
{ const s = sun.shadow.camera; s.left = s.bottom = -80; s.right = s.top = 80; s.near = 10; s.far = 320; } sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; scene.add(sun, sun.target);
const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, time: { value: 0 }, cloud: { value: .5 }, disco: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 top,bot,sunC,sunDir;uniform float time,cloud,disco;varying vec3 vP;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
  vec3 hsv(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
  void main(){float y=clamp(vP.y*1.7+.12,0.,1.);vec3 c=mix(bot,top,pow(y,.65));
  if(vP.y>0.){vec2 uv=vP.xz/(vP.y+.15)*1.4+vec2(time*.012,time*.004);float cl=smoothstep(.45,.85,fbm(uv))*cloud*smoothstep(0.,.25,vP.y);c=mix(c,mix(bot,vec3(1.),.6),cl*.85);}
  float s=max(dot(vP,sunDir),0.);c+=sunC*(pow(s,600.)*3.+pow(s,12.)*.3);
  if(disco>0.){c=mix(c,hsv(fract(time*.15+vP.x*.4+vP.y*.3)),disco*.75);}
  gl_FragColor=vec4(c,1.);}`
}));
scene.add(sky);
const Mt = (c, r, m, map, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r === undefined ? .9 : r, metalness: m || 0, map: map || null }, o || {}));
function ctex(draw, rep, size) { size = size || 256; const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep, rep); t.anisotropy = 8; return t; }
const shade = shadeHex;
const noiseFill = (cols, n, blob) => (x, s) => { x.fillStyle = cols[0]; x.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { x.globalAlpha = Math.random() * .5; x.fillStyle = cols[1 + i % (cols.length - 1)]; const r = Math.random() * (blob || 3) + 1; x.fillRect(Math.random() * s, Math.random() * s, r, r); } x.globalAlpha = 1; };
const planks = (a, b) => (x, s) => { x.fillStyle = a; x.fillRect(0, 0, s, s); for (let i = 0; i < 6; i++) { x.fillStyle = shade(a, (Math.random() - .5) * .15); x.fillRect(0, i * s / 6, s, s / 6); x.fillStyle = b; x.fillRect(0, i * s / 6, s, 3); x.globalAlpha = .18; for (let j = 0; j < 40; j++) x.fillRect(Math.random() * s, i * s / 6 + Math.random() * s / 6, Math.random() * 50, 1); x.globalAlpha = 1; } x.strokeStyle = b; x.lineWidth = 12; x.strokeRect(6, 6, s - 12, s - 12); x.lineWidth = 9; x.beginPath(); x.moveTo(8, 8); x.lineTo(s - 8, s - 8); x.stroke(); };
const bricks = (a, b) => (x, s) => { x.fillStyle = b; x.fillRect(0, 0, s, s); const h = s / 8; for (let r = 0; r < 8; r++)for (let c = -1; c < 4; c++) { x.fillStyle = shade(a, (Math.random() - .5) * .2); x.fillRect(c * s / 4 + (r % 2 ? s / 8 : 0) + 2, r * h + 2, s / 4 - 4, h - 4); } noiseFill(['rgba(0,0,0,0)', '#000', '#fff'], 900)(x, s); };
const bags = (a, b) => (x, s) => { x.fillStyle = b; x.fillRect(0, 0, s, s); const h = s / 4; for (let r = 0; r < 4; r++)for (let c = -1; c < 3; c++) { const g = x.createRadialGradient(c * s / 2 + (r % 2 ? s / 4 : 0) + s / 4, r * h + h / 2 - 6, 2, c * s / 2 + (r % 2 ? s / 4 : 0) + s / 4, r * h + h / 2, s / 4); g.addColorStop(0, shade(a, .15)); g.addColorStop(1, shade(a, -.2)); x.fillStyle = g; x.beginPath(); x.ellipse(c * s / 2 + (r % 2 ? s / 4 : 0) + s / 4, r * h + h / 2, s / 4 - 3, h / 2 - 3, 0, 0, 7); x.fill(); } };
const corrugated = a => (x, s) => { for (let i = 0; i < s; i += 8) { const g = x.createLinearGradient(i, 0, i + 8, 0); g.addColorStop(0, shade(a, -.25)); g.addColorStop(.5, shade(a, .12)); g.addColorStop(1, shade(a, -.25)); x.fillStyle = g; x.fillRect(i, 0, 8, s); } x.globalAlpha = .25; x.fillStyle = '#5a3018'; for (let i = 0; i < 60; i++)x.fillRect(Math.random() * s, Math.random() * s, Math.random() * 14, Math.random() * 4); x.globalAlpha = 1; x.strokeStyle = shade(a, -.4); x.lineWidth = 6; x.strokeRect(0, 0, s, s); };
const windowsTex = (a, lit) => (x, s) => { x.fillStyle = a; x.fillRect(0, 0, s, s); for (let r = 0; r < 8; r++)for (let c = 0; c < 6; c++) { const on = Math.random() < (lit || .3); x.fillStyle = on ? ['#ffd88a', '#9fe8ff', '#ff9ae0'][Math.floor(Math.random() * 3)] : shade(a, -.45); x.fillRect(c * s / 6 + 6, r * s / 8 + 6, s / 6 - 12, s / 8 - 12); } };
function glowTex(c) { return ctex((x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, '#fff'); g.addColorStop(.25, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }, 0, 64); }

// ---------- collision ----------
let MAPK = null, MP = null, boxes = [], cover = [], ground = null, fxPts = null, fxV = null, mapLights = [], lavaMats = [];
const world = new THREE.Group(); scene.add(world);
function inside(b, x, z, r) { return x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r; }
function blocked(x, z, y) { if (Math.abs(x) > HALF - 1 || Math.abs(z) > HALF - 1) return true; for (const b of boxes) if (inside(b, x, z, .4) && y < b.h - .45) return true; return false; }
function floorAt(x, z, y) { let f = 0; for (const b of boxes) if (b.h < 3.5 && inside(b, x, z, .2) && b.h <= y + .5 && b.h > f) f = b.h; return f; }
const collide = (x, z) => blocked(x, z, 0);
// segment vs boxes (slab test). returns distance fraction 0..1 of first hit, or 2 if clear
function segHit(ax, ay, az, bx, by, bz, shrink) {
  const dx = bx - ax, dy = by - ay, dz = bz - az; let best = 2; const s = shrink || 0;
  for (const b of boxes) {
    let t0 = 0, t1 = 1;
    const ax_ = [[ax, dx, b.x0 + s, b.x1 - s], [ay, dy, 0, b.h - s], [az, dz, b.z0 + s, b.z1 - s]];
    let ok = true;
    for (const [o, d, mn, mx] of ax_) {
      if (Math.abs(d) < 1e-9) { if (o < mn || o > mx) { ok = false; break; } continue; }
      let ta = (mn - o) / d, tb = (mx - o) / d; if (ta > tb) { const q = ta; ta = tb; tb = q; }
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; }
    }
    if (ok && t0 < best) best = t0;
  }
  return best;
}
const losClear = (a, b) => segHit(a.x, a.y, a.z, b.x, b.y, b.z, .15) > 1;

// ---------- layout: point-symmetric, same every time for a map ----------
function layout(k) {
  const Rn = mulberry(hashStr(k) + 17), list = [], P = MAPS[k].props;
  const sizeOf = t => ({
    wall: () => Rn() < .5 ? [6 + Rn() * 4, 1.1, 1.3] : [1.1, 5 + Rn() * 4, 3.2], sandbag: () => [4.5 + Rn() * 2.5, 1.4, 1.25], crate: () => { const s = 1.8 + Rn() * .5; return [s, s, s]; },
    container: () => Rn() < .5 ? [6.1, 2.5, Rn() < .3 ? 5.2 : 2.6] : [2.5, 6.1, Rn() < .3 ? 5.2 : 2.6], ruin: () => [4 + Rn() * 3, 1.2, 2.4 + Rn() * 1.4], pillar: () => [1.5, 1.5, 4.5],
    rock: () => { const s = 2.2 + Rn() * 2.2; return [s, s * (.7 + Rn() * .5), 1.4 + Rn() * 1.8]; }, cabin: () => [5.5, 4.5, 3.4], building: () => [7 + Rn() * 4, 7 + Rn() * 4, 8 + Rn() * 8],
    mesa: () => [6 + Rn() * 3, 6 + Rn() * 3, 5 + Rn() * 3], shrine: () => [5, 4.4, 3.6], barrel: () => [.9, .9, 1.15]
  }[t] || (() => [2, 2, 2]))();
  const ovl = (x, z, w, d, m) => list.some(c => Math.abs(x - c.x) < (w + c.w) / 2 + m && Math.abs(z - c.z) < (d + c.d) / 2 + m);
  // center piece
  const ct = P[0] === 'container' || P[0] === 'building' ? 'crate' : 'wall';
  list.push({ t: 'wall', x: 0, z: 0, w: 7, d: 1.2, h: 1.35, rot: 0 });
  for (let t = 0; t < 1500 && list.length < 32; t++) {
    const typ = P[Math.floor(Rn() * P.length)]; let [w, d, h] = sizeOf(typ);
    w = +w.toFixed(1); d = +d.toFixed(1); h = +h.toFixed(2);
    const x = +((Rn() - .5) * 112).toFixed(1), z = -+(4 + Rn() * 52).toFixed(1);
    if (Math.abs(x) + w / 2 > 57 || Math.abs(z) + d / 2 > 57 || -z - d / 2 < 2) continue;
    // keep spawn ring (r 50-56) mostly open
    const r = Math.hypot(x, z); if (r > 47 && r < 58 && h > 1.5) continue;
    if (ovl(x, z, w, d, typ === 'barrel' ? 1.4 : 3.2)) continue;
    list.push({ t: typ, x, z, w, d, h, seed: Rn() });
  }
  void ct;
  return list;
}

// ---------- prop builders ----------
function addBox(x, z, w, d, h, mat, collide_) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, h / 2, z); m.castShadow = true; m.receiveShadow = true; world.add(m); cover.push(m);
  if (collide_ !== false) boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h });
  return m;
}
function deco(geo, mat, x, y, z, shadow) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; } world.add(m); return m; }
let TX = {};
function texFor(kind, w, h) { const t = TX[kind].clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2))); return t; }
const CONT_COLS = ['#a8342a', '#2a5a8a', '#3a7a3a', '#c88a2a', '#5a5a62', '#8a3a6a', '#2a7a7a'];
function buildProp(p) {
  const { x, z, w, d, h } = p; const k = MAPK; const sd = p.seed || .5;
  switch (p.t) {
    case 'wall': { const m = Mt('#fff', .95, 0, texFor(h > 2 ? 's' : 'c', Math.max(w, d), h)); addBox(x, z, w, d, h, m); if (MP.cap) deco(new THREE.BoxGeometry(w + .1, .14, d + .1), Mt('#f6f9fc', 1), x, h + .07, z, false); break; }
    case 'sandbag': addBox(x, z, w, d, h, Mt('#fff', .95, 0, texFor('b', Math.max(w, d), h))); if (MP.cap) deco(new THREE.BoxGeometry(w + .1, .12, d + .1), Mt('#f6f9fc', 1), x, h + .06, z, false); break;
    case 'crate': { const m = Mt('#fff', .8, 0, TX.c); addBox(x, z, w, d, h, m); if (sd > .55) { const s2 = w * .8; const b = deco(new THREE.BoxGeometry(s2, s2, s2), m, x + (sd - .7) * .4, h + s2 / 2, z); b.rotation.y = sd * 2; cover.push(b); boxes.push({ x0: x - s2 / 2, x1: x + s2 / 2, z0: z - s2 / 2, z1: z + s2 / 2, h: h + s2 }); } break; }
    case 'container': {
      const col = CONT_COLS[Math.floor(sd * CONT_COLS.length)]; const t = ctex(corrugated(col), 0, 256); t.repeat.set(Math.round(Math.max(w, d) / 2.4), 1);
      const lay = h > 3 ? 2 : 1, lh = h / lay; for (let i = 0; i < lay; i++) { const tt = i ? ctex(corrugated(CONT_COLS[(Math.floor(sd * 7) + 3) % 7]), 0, 256) : t; if (i) tt.repeat.copy(t.repeat); const m = deco(new THREE.BoxGeometry(w, lh, d), Mt('#fff', .6, .35, tt), x, lh / 2 + i * lh, z); cover.push(m); }
      boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h }); break;
    }
    case 'ruin': { const m = Mt('#fff', .95, 0, texFor('s', w, 3)); const along = w > d; const a = along ? [x, z, w, .9, 1.4 + sd * 1.5] : [x, z, .9, d, 1.4 + sd * 1.5]; addBox(a[0], a[1], a[2], a[3], a[4], m); const off = along ? [x + w / 2 - .45, z + d / 2 - .45, .9, d] : [x + w / 2 - .45, z + d / 2 - .45, w, .9]; addBox(off[0], along ? z : off[1], off[2], along ? d : off[3], 2.6 + sd, m); for (let i = 0; i < 4; i++)deco(new THREE.DodecahedronGeometry(.3 + Math.random() * .3, 0), Mt(MP.stone, 1), x + (Math.random() - .5) * w * 1.3, .2, z + (Math.random() - .5) * d * 1.6); break; }
    case 'pillar': { const m = Mt('#fff', .9, 0, texFor('s', 2, h)); addBox(x, z, w, d, h, m, true); deco(new THREE.BoxGeometry(w + .5, .4, d + .5), Mt(shade(MP.stone, -.1), .9), x, h + .2, z); deco(new THREE.BoxGeometry(w + .4, .3, d + .4), Mt(shade(MP.stone, -.1), .9), x, .15, z); break; }
    case 'rock': case 'mesa': {
      const g = new THREE.IcosahedronGeometry(1, 1); const pos = g.attributes.position; const Rr = mulberry(Math.floor(sd * 1e6));
      for (let i = 0; i < pos.count; i++) { const f = .82 + Rr() * .3; pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f); } g.computeVertexNormals();
      const m = new THREE.Mesh(g, Mt(p.t === 'mesa' ? MP.cliff : shade(MP.cliff, .05), 1, 0, TX.r)); m.material.flatShading = true; m.scale.set(w / 2 * 1.05, h / 2 * 1.1, d / 2 * 1.05); m.position.set(x, h / 2 - .1, z); m.castShadow = m.receiveShadow = true; world.add(m); cover.push(m);
      if (p.t === 'mesa') { const top = new THREE.Mesh(new THREE.CylinderGeometry(w * .45, w * .5, h * .4, 7), Mt(shade(MP.cliff, -.08), 1, 0, TX.r)); top.position.set(x, h * .85, z); top.castShadow = true; world.add(top); }
      boxes.push({ x0: x - w * .45, x1: x + w * .45, z0: z - d * .45, z1: z + d * .45, h: h * .95 }); break;
    }
    case 'cabin': { addBox(x, z, w, d, h, Mt('#fff', .9, 0, texFor('c', w, h))); const roof = deco(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + .4, 1.8, 4), Mt(k === 'snow' ? '#f4f8fc' : '#5a3a26', .9), x, h + .9, z); roof.rotation.y = Math.PI / 4; roof.scale.set(w / d > 1 ? 1 : .9, 1, 1); break; }
    case 'building': {
      const t = ctex(windowsTex(shade(MP.stone, -.2), MP.neon ? .45 : .2), 0, 256); t.repeat.set(Math.round(w / 3), Math.round(h / 3));
      addBox(x, z, w, d, h, Mt('#fff', .7, .2, t, MP.neon ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .55 } : {}));
      deco(new THREE.BoxGeometry(w + .3, .4, d + .3), Mt(shade(MP.stone, -.35), .8), x, h + .2, z);
      if (MP.neon) { const sc = ['#ff3d7f', '#3dd0ff', '#b04dff', '#3dffb5'][Math.floor(sd * 4)]; const sign = deco(new THREE.BoxGeometry(Math.min(w, d) * .7, 1, .15), new THREE.MeshBasicMaterial({ color: sc }), x, h * .6, z + d / 2 + .1, false); sign.userData.neon = sc; }
      break;
    }
    case 'shrine': {
      addBox(x, z, w, d, h * .75, Mt('#fff', .9, 0, texFor('c', w, h)));
      const roof = deco(new THREE.BoxGeometry(w + 1.6, .35, d + 1.6), Mt('#3a2a2a', .8), x, h * .75 + .2, z); roof.rotation.x = 0;
      deco(new THREE.BoxGeometry(w + .8, .3, d + .8), Mt('#2a2020', .8), x, h * .75 + .55, z);
      const red = Mt('#c8302a', .7); for (const s of [-1, 1]) addBox(x + s * (w / 2 + 1.6), z + d / 2 + 2.2, .5, .5, 4, red); deco(new THREE.BoxGeometry(w + 4.6, .4, .6), red, x, 4.1, z + d / 2 + 2.2); deco(new THREE.BoxGeometry(w + 3.6, .25, .4), red, x, 3.5, z + d / 2 + 2.2);
      break;
    }
    case 'barrel': { const m = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 1.15, 16), Mt(BARCOL[k] || '#9b3b25', .5, .45)); m.position.set(x, .575, z); m.castShadow = m.receiveShadow = true; world.add(m); cover.push(m); boxes.push({ x0: x - .42, x1: x + .42, z0: z - .42, z1: z + .42, h: 1.15 }); for (const y of [.25, .9]) { const r = deco(new THREE.TorusGeometry(.42, .03, 6, 20), m.material, x, y, z, false); r.rotation.x = Math.PI / 2; } break; }
  }
}
const BARCOL = { desert: '#9b3b25', snow: '#3d5a7a', dusk: '#6a2f1f', jungle: '#3f5a2a', night: '#2f4f6f', docks: '#c8401a', neon: '#3a2a5a', canyon: '#7a3a1a', volcano: '#4a2a1a', sakura: '#7a2a2a' };

function disposeWorld() {
  while (world.children.length) { const o = world.children.pop(); o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) { const ms = Array.isArray(n.material) ? n.material : [n.material]; for (const m of ms) { for (const k of ['map', 'emissiveMap']) if (m[k] && m[k] !== gunTexKeep) m[k].dispose(); m.dispose(); } } }); }
  for (const l of mapLights) scene.remove(l); mapLights = []; lavaMats = [];
}
const gunTexKeep = null;
function buildMap(k) {
  if (!MAPS[k]) k = 'desert'; if (MAPK === k) return; MAPK = k; MP = MAPS[k];
  disposeWorld(); boxes = []; cover = [];
  skyU.top.value.set(MP.top); skyU.bot.value.set(MP.bot); skyU.sunC.value.set(MP.sun); skyU.sunDir.value.set(...MP.sd).normalize(); skyU.cloud.value = MP.neon || MP.lava ? .15 : k === 'night' ? .3 : .55;
  baseFog = MP.fog; scene.fog.color.set(MP.fog); scene.background = new THREE.Color(MP.fog);
  hemi.color.set(MP.hemi[0]); hemi.groundColor.set(MP.hemi[1]); hemi.intensity = MP.hi; sun.color.set(MP.sun); sun.intensity = MP.si;
  const d = skyU.sunDir.value; sun.position.set(d.x * 150, Math.max(d.y, .3) * 150, d.z * 150);
  const Rn = mulberry(hashStr(k) * 3 + 1);
  TX = { s: ctex(bricks(MP.stone, shade(MP.stone, -.45))), c: ctex(planks(MP.cov, shade(MP.cov, -.5))), b: ctex(bags(MP.bag, shade(MP.bag, -.45))), r: ctex(noiseFill([MP.cliff, shade(MP.cliff, -.3), shade(MP.cliff, .2)], 4000, 4), 2) };
  // ground with detail + darker arena edges
  const gt = ctex((x, s) => { noiseFill(MP.gr, 9000, 3)(x, s); x.globalAlpha = .08; for (let i = 0; i < 40; i++) { x.fillStyle = Math.random() < .5 ? '#000' : '#fff'; x.beginPath(); x.ellipse(Math.random() * s, Math.random() * s, 10 + Math.random() * 40, 6 + Math.random() * 20, Math.random() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; if (MP.lava) { x.strokeStyle = '#ff5a10'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { let px = Math.random() * s, py = Math.random() * s; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 5; j++) { px += (Math.random() - .5) * 50; py += (Math.random() - .5) * 50; x.lineTo(px, py); } x.stroke(); } } }, 120, 512);
  const gm = Mt('#fff', 1, 0, gt, MP.lava ? { emissive: '#ff4a10', emissiveMap: gt, emissiveIntensity: .35 } : {}); if (MP.lava) lavaMats.push(gm);
  ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; world.add(ground);
  // boundary
  const edge = Mt('#fff', .95, 0, ctex(noiseFill([MP.cliff, shade(MP.cliff, -.35), shade(MP.cliff, .2)], 5000), 4));
  for (const [x, z, w, dd] of [[0, -HALF - 1, HALF * 2 + 4, 2], [0, HALF + 1, HALF * 2 + 4, 2], [-HALF - 1, 0, 2, HALF * 2 + 4], [HALF + 1, 0, 2, HALF * 2 + 4]]) addBox(x, z, w, dd, 6, edge);
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r = HALF + 4 + Rn() * 6; const s = 3 + Rn() * 5; const m = deco(new THREE.DodecahedronGeometry(s, 0), Mt(shade(MP.cliff, -.1), 1, 0, TX.r), Math.cos(a) * r, s * .4, Math.sin(a) * r); m.material.flatShading = true; m.scale.y = .9 + Rn(); }
  for (const p of layout(k)) { buildProp(p); if (p.x !== 0 || p.z !== 0) buildProp(Object.assign({}, p, { x: -p.x, z: -p.z })); }
  // scenery outside the arena
  const trunkM = Mt(k === 'dusk' ? '#3a2c22' : '#5a3e26'), leafM = Mt(k === 'snow' ? '#2f4a3a' : k === 'jungle' ? '#2f7a2a' : '#3f6a3a'), cactM = Mt('#4f7a3a', .8), snowM = Mt('#f4f8fc'), pinkM = Mt('#ffb0cc', .9), rockM = Mt(shade(MP.cliff, -.1), 1); rockM.flatShading = true;
  for (let i = 0; i < 90; i++) {
    const a = Rn() * Math.PI * 2, r = 76 + Rn() * 110, x = Math.cos(a) * r, z = Math.sin(a) * r, g = new THREE.Group(), s = .8 + Rn() * 1; g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = Rn() * 6;
    const typ = Rn() < .3 ? 'rock' : MP.deco;
    if (typ === 'rock') { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + Rn() * 2, 0), rockM); m.position.y = .6; m.scale.y = .6; g.add(m); }
    else if (typ === 'cactus') { const t = new THREE.Mesh(new THREE.CylinderGeometry(.32, .38, 3.4, 8), cactM); t.position.y = 1.7; g.add(t); for (const sd of [-1, 1]) if (Rn() < .8) { const ar = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 1.3, 8), cactM); ar.position.set(sd * .7, 2 + Rn(), 0); g.add(ar); const j = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .6, 8), cactM); j.rotation.z = Math.PI / 2; j.position.set(sd * .4, ar.position.y - .55, 0); g.add(j); } }
    else if (typ === 'palm') { const t = new THREE.Mesh(new THREE.CylinderGeometry(.16, .26, 5, 7), trunkM); t.position.set(.3, 2.5, 0); t.rotation.z = -.12; g.add(t); for (let j = 0; j < 7; j++) { const lf = new THREE.Mesh(new THREE.BoxGeometry(2.6, .05, .55), leafM); const aa = j / 7 * Math.PI * 2; lf.position.set(.6 + Math.cos(aa) * 1.1, 4.85, Math.sin(aa) * 1.1); lf.rotation.set(0, -aa, -.35); g.add(lf); } }
    else if (typ === 'pine') { const t = new THREE.Mesh(new THREE.CylinderGeometry(.2, .3, 1.6, 6), trunkM); t.position.y = .8; g.add(t); for (let j = 0; j < 3; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2 - j * .5, 2.4, 8), leafM); c.position.y = 2 + j * 1.3; g.add(c); if (k === 'snow') { const sc = new THREE.Mesh(new THREE.ConeGeometry(1.4 - j * .4, .9, 8), snowM); sc.position.y = 2.9 + j * 1.3; g.add(sc); } } }
    else if (typ === 'sakura') { const t = new THREE.Mesh(new THREE.CylinderGeometry(.18, .32, 3.2, 7), Mt('#4a2e22')); t.position.y = 1.6; g.add(t); for (let j = 0; j < 5; j++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 + Rn() * .6, 0), pinkM); c.position.set((Rn() - .5) * 2.2, 3.4 + Rn() * 1.2, (Rn() - .5) * 2.2); g.add(c); } }
    else if (typ === 'crane') { if (i % 6) continue; const y = Mt('#e0a020', .6, .4); const t = new THREE.Mesh(new THREE.BoxGeometry(1.2, 22, 1.2), y); t.position.y = 11; g.add(t); const arm = new THREE.Mesh(new THREE.BoxGeometry(16, 1, 1), y); arm.position.set(5, 21.5, 0); g.add(arm); g.scale.setScalar(1); }
    else if (typ === 'tower') { const h = 20 + Rn() * 40; const t = ctex(windowsTex('#1a1626', .4), 0, 256); t.repeat.set(3, Math.round(h / 4)); const m = new THREE.Mesh(new THREE.BoxGeometry(8, h, 8), Mt('#fff', .6, .3, t, { emissive: '#fff', emissiveMap: t, emissiveIntensity: .6 })); m.position.y = h / 2; g.add(m); g.scale.setScalar(1); }
    else if (typ === 'mesa') { const h = 8 + Rn() * 14; const m = new THREE.Mesh(new THREE.CylinderGeometry(4 + Rn() * 4, 6 + Rn() * 4, h, 7), Mt(MP.cliff, 1, 0, TX.r)); m.material.flatShading = true; m.position.y = h / 2; g.add(m); }
    else if (typ === 'spire') { const h = 6 + Rn() * 12; const m = new THREE.Mesh(new THREE.ConeGeometry(1.5 + Rn() * 2, h, 6), rockM); m.position.y = h / 2; g.add(m); }
    else { const t = new THREE.Mesh(new THREE.CylinderGeometry(.15, .3, 4, 6), trunkM); t.position.y = 2; g.add(t); for (let j = 0; j < 4; j++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(.05, .1, 1.8, 5), trunkM); br.position.set(0, 2.2 + j * .5, 0); br.rotation.set(Rn() - .5, Rn() * 6, .9 + Rn() * .4); br.translateY(.8); g.add(br); } }
    g.traverse(n => { if (n.isMesh) n.castShadow = true; }); world.add(g);
  }
  const mtM = Mt(shade(MP.cliff, -.25), 1); mtM.flatShading = true;
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + Rn() * .2, r = 260 + Rn() * 90, h = 50 + Rn() * 90; const m = new THREE.Mesh(new THREE.ConeGeometry(36 + Rn() * 46, h, 7), mtM); m.position.set(Math.cos(a) * r, h / 2 - 4, Math.sin(a) * r); world.add(m); if (k === 'snow') { const c = new THREE.Mesh(new THREE.ConeGeometry(14 + Rn() * 6, h * .3, 7), snowM); c.position.set(m.position.x, h - 4 - h * .15, m.position.z); world.add(c); } }
  if (k === 'docks') { const w = new THREE.Mesh(new THREE.PlaneGeometry(700, 300), Mt('#2a5a7a', .15, .3, null, { transparent: true, opacity: .92 })); w.rotation.x = -Math.PI / 2; w.position.set(0, .05, -HALF - 160); world.add(w); }
  if (MP.lava) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, r = HALF + 22; const lm = new THREE.MeshBasicMaterial({ color: '#ff5a10' }); const pool = new THREE.Mesh(new THREE.CircleGeometry(6 + Rn() * 6, 16), lm); pool.rotation.x = -Math.PI / 2; pool.position.set(Math.cos(a) * r, .06, Math.sin(a) * r); world.add(pool); }
  // watch towers in the corners
  const postM = Mt('#4a3824');
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const g = new THREE.Group(); g.position.set(sx * (HALF + 7), 0, sz * (HALF + 7));
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.25, 9, .25), postM); p.position.set(px * 1.5, 4.5, pz * 1.5); g.add(p); }
    const pl = new THREE.Mesh(new THREE.BoxGeometry(3.8, .3, 3.8), postM); pl.position.y = 9; g.add(pl); const rf = new THREE.Mesh(new THREE.ConeGeometry(3, 1.6, 4), Mt(MP.cov)); rf.position.y = 11.2; rf.rotation.y = Math.PI / 4; g.add(rf);
    g.traverse(n => { if (n.isMesh) n.castShadow = true; }); world.add(g);
  }
  // lamps / neon lights (a few real lights + glow sprites)
  if (MP.lamps) {
    const lampM = Mt('#2a2d33', .5, .6); const bulbM = new THREE.MeshBasicMaterial({ color: MP.neon ? '#ff9ae0' : '#ffe2a8' });
    const spots = [[-30, -30], [30, 30], [30, -30], [-30, 30], [0, -48], [0, 48], [-48, 0], [48, 0]];
    spots.forEach(([x, z], i) => {
      if (collide(x, z)) return; deco(new THREE.CylinderGeometry(.08, .12, 6, 8), lampM, x, 3, z); deco(new THREE.SphereGeometry(.25, 10, 8), bulbM, x, 6.1, z, false);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(MP.neon ? '#ff5ad0' : '#ffd080'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); gl.position.set(x, 6.1, z); gl.scale.set(4, 4, 1); world.add(gl);
      if (i < 4) { const L = new THREE.PointLight(MP.neon ? ['#ff3d7f', '#3dd0ff', '#b04dff', '#3dffb5'][i] : '#ffd8a0', 1.4, 30, 1.6); L.position.set(x, 5.8, z); scene.add(L); mapLights.push(L); }
    });
  }
  const N0 = SET.particles ? 900 : 250, pos = new Float32Array(N0 * 3); fxV = new Float32Array(N0); for (let i = 0; i < N0; i++) { pos[i * 3] = (Math.random() - .5) * 140; pos[i * 3 + 1] = Math.random() * 22; pos[i * 3 + 2] = (Math.random() - .5) * 140; fxV[i] = .5 + Math.random(); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const f = MP.fx; fxPts = new THREE.Points(pg, new THREE.PointsMaterial({ color: FXCOL[f], size: f === 'snow' ? .14 : f === 'fireflies' ? .12 : f === 'rain' ? .06 : f === 'petals' ? .16 : .08, transparent: true, opacity: f === 'dust' ? .5 : f === 'rain' ? .6 : .9, depthWrite: false, blending: f === 'embers' || f === 'fireflies' ? THREE.AdditiveBlending : THREE.NormalBlending }));
  world.add(fxPts);
  applyGfx();
}
let baseFog = '#fff';
function updWorldFx(dt, T) {
  skyU.time.value = T;
  if (fxPts) {
    const a = fxPts.geometry.attributes.position.array, f = MP.fx, cx = cam.position.x, cz = cam.position.z;
    for (let i = 0; i < fxV.length; i++) {
      const j = i * 3;
      if (f === 'snow') { a[j + 1] -= fxV[i] * 1.6 * dt; a[j] += Math.sin(T + i) * .3 * dt; }
      else if (f === 'rain') { a[j + 1] -= fxV[i] * 18 * dt; a[j] += .6 * dt; }
      else if (f === 'petals') { a[j + 1] -= fxV[i] * .9 * dt; a[j] += (Math.sin(T * .7 + i) * .6 + .5) * dt; a[j + 2] += Math.cos(T * .5 + i) * .4 * dt; }
      else if (f === 'fireflies') { a[j + 1] += Math.sin(T * .8 + i) * .4 * dt; a[j] += Math.sin(T * .5 + i * 1.7) * .6 * dt; a[j + 2] += Math.cos(T * .6 + i) * .6 * dt; }
      else if (f === 'embers') { a[j + 1] += fxV[i] * .9 * dt; a[j] += Math.sin(T * .7 + i) * .4 * dt; }
      else { a[j] += fxV[i] * 1.2 * dt; a[j + 1] += Math.sin(T + i) * .1 * dt; }
      if (a[j + 1] < 0) a[j + 1] = 22; if (a[j + 1] > 22) a[j + 1] = 0;
      if (a[j] - cx > 70) a[j] -= 140; if (a[j] - cx < -70) a[j] += 140; if (a[j + 2] - cz > 70) a[j + 2] -= 140; if (a[j + 2] - cz < -70) a[j + 2] += 140;
    }
    fxPts.geometry.attributes.position.needsUpdate = true;
  }
  for (const m of lavaMats) m.emissiveIntensity = .3 + Math.sin(T * 1.5) * .12;
}
function applyGfx() {
  const g = SET.gfx, retro = typeof hasEv === 'function' && hasEv('retro');
  const pr = retro ? .28 : (g === 'low' ? .75 : g === 'medium' ? 1 : Math.min(devicePixelRatio, 1.75)) * SET.res;
  R.setPixelRatio(pr); R.shadowMap.enabled = g !== 'low';
  const sm = g === 'ultra' ? 4096 : g === 'high' ? 2048 : 1024; if (sun.shadow.mapSize.x !== sm) { sun.shadow.mapSize.set(sm, sm); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  cv.style.imageRendering = retro ? 'pixelated' : '';
  R.setSize(innerWidth, innerHeight, false);
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
}
