// 3D people, outfits, hats (hats have NO hitbox), third-person rifle, portraits
'use strict';
const _faceCache = {};
function faceTex(ch) {
  if (_faceCache[ch.id]) return _faceCache[ch.id];
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = ch.sk; x.fillRect(0, 0, 512, 256);
  const cx = 128, ey = 118; // face centre (u=.25 is +Z on a three.js sphere)
  // soft shading
  const g = x.createRadialGradient(cx, 130, 10, cx, 130, 120); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  const dark = shadeHex(ch.sk, -.35);
  // cheeks
  x.fillStyle = 'rgba(220,90,80,.12)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 30, 150, 14, 9, 0, 0, 7); x.fill(); }
  if (ch.ex.includes('stubble') || ch.ex.includes('beard')) { x.fillStyle = shadeHex(ch.hc, ch.ex.includes('beard') ? 0 : .1); x.globalAlpha = ch.ex.includes('beard') ? .95 : .35; x.beginPath(); x.ellipse(cx, 178, 46, 34, 0, 0, Math.PI); x.fill(); x.fillRect(cx - 46, 160, 92, 18); x.globalAlpha = 1; }
  if (ch.ex.includes('facepaint')) { x.fillStyle = 'rgba(30,45,20,.75)'; x.fillRect(cx - 50, 132, 100, 12); x.fillStyle = 'rgba(80,100,40,.6)'; x.fillRect(cx - 44, 104, 30, 8); x.fillRect(cx + 14, 104, 30, 8); }
  // eyes
  for (const s of [-1, 1]) {
    const ex = cx + s * 22; x.fillStyle = '#fbf7f2'; x.beginPath(); x.ellipse(ex, ey, 10, 6, 0, 0, 7); x.fill();
    x.fillStyle = ['#3a2a1a', '#2a5a8a', '#3a6a3a', '#5a3a1a'][hashStr(ch.id) % 4]; x.beginPath(); x.arc(ex, ey, 5, 0, 7); x.fill();
    x.fillStyle = '#111'; x.beginPath(); x.arc(ex, ey, 2.4, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + 1.5, ey - 1.5, 1.2, 0, 7); x.fill();
    x.strokeStyle = dark; x.lineWidth = 1.5; x.beginPath(); x.ellipse(ex, ey, 10, 6, 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
    x.strokeStyle = shadeHex(ch.hc, -.1); x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(ex - 9 * s * -1 - 0, ey - 12); x.lineTo(ex + 9, ey - 13 - (s > 0 ? 1 : 0)); x.stroke();
  }
  // nose + mouth
  x.strokeStyle = dark; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 2, 124); x.quadraticCurveTo(cx - 7, 145, cx - 4, 148); x.quadraticCurveTo(cx, 151, cx + 5, 148); x.stroke();
  x.strokeStyle = shadeHex(ch.sk, -.45); x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 13, 166); x.quadraticCurveTo(cx, 171, cx + 13, 166); x.stroke();
  // ears
  x.fillStyle = shadeHex(ch.sk, -.08); for (const ux of [0, 256]) { x.beginPath(); x.ellipse(ux, 128, 12, 20, 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return _faceCache[ch.id] = t;
}
const _clothCache = {};
function clothTex(col, col2, pat, seed) { const k = col + col2 + pat; if (_clothCache[k]) return _clothCache[k]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); paintPattern(x, pat, 128, 128, col, col2, seed || 7); x.globalAlpha = .06; for (let i = 0; i < 1500; i++) { x.fillStyle = Math.random() < .5 ? '#000' : '#fff'; x.fillRect(Math.random() * 128, Math.random() * 128, 1, 1); } x.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return _clothCache[k] = t; }

function cylY(r1, r2, l, s) { const g = new THREE.CylinderGeometry(r1, r2, l, s || 12); g.translate(0, -l / 2, 0); return g; }
function buildHat(id, hg) {
  const M = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r === undefined ? .7 : r, metalness: m || 0 }, o || {}));
  const add = (geo, mat, x, y, z, rx, ry, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = true; hg.add(m); return m; };
  const dome = (r, c) => add(new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(c), 0, 0, 0);
  const T = .07; // top of head offset (hat group sits at head centre)
  switch (id) {
    case 'cap': dome(.128, '#c8302a').position.y = T - .02; add(new THREE.CylinderGeometry(.1, .1, .015, 16, 1, false, 0, Math.PI), M('#9a201a'), 0, T - .02, .07, 0, Math.PI / 2, 0).scale.set(1, 1, 1.4); break;
    case 'beanie': { const b = dome(.132, '#3a6a8a'); b.position.y = T - .03; b.scale.y = 1.25; add(new THREE.TorusGeometry(.128, .025, 8, 20), M('#2a5070'), 0, T - .02, 0, Math.PI / 2); add(new THREE.SphereGeometry(.04, 10, 8), M('#f2f2f2'), 0, T + .14, 0); break; }
    case 'snowcap': { const b = dome(.132, '#2b6cb0'); b.position.y = T - .03; b.scale.y = 1.25; add(new THREE.TorusGeometry(.128, .028, 8, 20), M('#ffffff'), 0, T - .02, 0, Math.PI / 2); add(new THREE.SphereGeometry(.045, 10, 8), M('#bfe8ff', .4, 0, { emissive: '#3dd0ff', emissiveIntensity: .4 }), 0, T + .15, 0); break; }
    case 'cone': { add(new THREE.ConeGeometry(.12, .42, 16), M('#ff6a10', .5), 0, T + .2, 0); for (const y of [.12, .24]) add(new THREE.CylinderGeometry(.12 - y * .27, .12 - (y + .05) * .27, .05, 16), M('#ffffff', .4), 0, T + y, 0); add(new THREE.BoxGeometry(.26, .03, .26), M('#ff6a10'), 0, T - .005, 0); break; }
    case 'cowboy': { const br = add(new THREE.CylinderGeometry(.27, .27, .018, 24), M('#8a5a2a', .8), 0, T, 0); br.scale.set(1, 1, .85); add(new THREE.CylinderGeometry(.11, .13, .15, 16), M('#8a5a2a', .8), 0, T + .08, 0); add(new THREE.CylinderGeometry(.131, .131, .03, 16), M('#3a2210'), 0, T + .025, 0); const d = add(new THREE.SphereGeometry(.11, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M('#8a5a2a', .8), 0, T + .15, 0); d.scale.y = .35; for (const s of [-1, 1]) add(new THREE.BoxGeometry(.06, .015, .22), M('#8a5a2a', .8), s * .25, T + .03, 0, 0, 0, -s * .5); break; }
    case 'tophat': add(new THREE.CylinderGeometry(.21, .21, .015, 24), M('#151515', .4), 0, T, 0); add(new THREE.CylinderGeometry(.12, .115, .3, 20), M('#151515', .4), 0, T + .15, 0); add(new THREE.CylinderGeometry(.122, .118, .05, 20), M('#a01a1a'), 0, T + .035, 0); break;
    case 'santa': { const c = add(new THREE.ConeGeometry(.13, .34, 16), M('#d8202a'), .03, T + .15, -.02, -.3, 0, -.35); void c; add(new THREE.TorusGeometry(.128, .035, 8, 20), M('#ffffff', 1), 0, T - .01, 0, Math.PI / 2); add(new THREE.SphereGeometry(.045, 10, 8), M('#ffffff', 1), .12, T + .25, -.1); break; }
    case 'fedora': add(new THREE.CylinderGeometry(.2, .2, .015, 24), M('#3a3a42', .7), 0, T, 0); { const c = add(new THREE.CylinderGeometry(.11, .125, .13, 16), M('#3a3a42', .7), 0, T + .07, 0); c.scale.z = .9; } add(new THREE.CylinderGeometry(.127, .127, .03, 16), M('#121216'), 0, T + .02, 0); break;
    case 'headphones': { const band = add(new THREE.TorusGeometry(.135, .015, 8, 20, Math.PI), M('#222', .4, .4), 0, 0, 0); band.rotation.z = 0; for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.055, .055, .04, 16), M('#ff3d7f', .4), s * .13, -.01, 0, 0, 0, Math.PI / 2); } break; }
    case 'propeller': { const d = dome(.128, '#3d8bff'); d.position.y = T - .02; for (let i = 0; i < 4; i++) { const q = add(new THREE.SphereGeometry(.129, 8, 6, i * Math.PI / 2, Math.PI / 4, 0, Math.PI / 2), M(['#ffd24a', '#e0233a', '#2ecc71', '#ffd24a'][i]), 0, T - .02, 0); void q; } add(new THREE.CylinderGeometry(.008, .008, .07, 6), M('#ddd', .3, .6), 0, T + .14, 0); const pr = new THREE.Group(); pr.position.y = T + .18; hg.add(pr); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.16, .006, .035), M(s > 0 ? '#e0233a' : '#ffd24a')); b.position.x = s * .08; pr.add(b); } hg.userData.spin = pr; break; }
    case 'party': { const c = add(new THREE.ConeGeometry(.09, .28, 16), M('#ff4fd8', .5), .02, T + .13, 0, 0, 0, -.15); void c; for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(.075 - i * .02, .008, 6, 16), M(['#ffd24a', '#3dd0ff', '#7bdc1c'][i]), .02 + i * .012, T + .04 + i * .07, 0, Math.PI / 2, 0, -.15); add(new THREE.SphereGeometry(.03, 8, 6), M('#ffd24a'), .06, T + .27, 0); break; }
    case 'chef': add(new THREE.CylinderGeometry(.125, .13, .1, 16), M('#ffffff', 1), 0, T + .02, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; add(new THREE.SphereGeometry(.08, 10, 8), M('#ffffff', 1), Math.cos(a) * .06, T + .14, Math.sin(a) * .06); } add(new THREE.SphereGeometry(.09, 10, 8), M('#ffffff', 1), 0, T + .17, 0); break;
    case 'bunny': for (const s of [-1, 1]) { const e = add(new THREE.SphereGeometry(.04, 10, 8), M('#f2f2f2', 1), s * .06, T + .14, 0, 0, 0, s * .2); e.scale.set(1, 3.4, .6); const i = add(new THREE.SphereGeometry(.025, 8, 6), M('#ffb0cc', 1), s * .06, T + .14, .02, 0, 0, s * .2); i.scale.set(1, 3.6, .4); } break;
    case 'viking': { const d = dome(.135, '#8a8f96'); d.position.y = T - .04; d.material.metalness = .7; d.material.roughness = .35; add(new THREE.TorusGeometry(.133, .02, 6, 20), M('#6a4a2a', .6, .5), 0, T - .03, 0, Math.PI / 2); for (const s of [-1, 1]) { const h = add(new THREE.ConeGeometry(.035, .2, 10), M('#f2ead8', .6), s * .16, T + .06, 0, 0, 0, -s * .9); void h; } break; }
    case 'wizard': { add(new THREE.CylinderGeometry(.24, .24, .015, 24), M('#3a1a6a'), 0, T, 0); const c = add(new THREE.ConeGeometry(.13, .5, 20), M('#4a2a8a'), -.02, T + .25, -.02, -.15, 0, .1); void c; for (let i = 0; i < 4; i++) add(new THREE.OctahedronGeometry(.018), M('#ffd24a', .3, 0, { emissive: '#ffd24a', emissiveIntensity: .6 }), Math.sin(i * 2) * .08, T + .08 + i * .09, .07 - i * .015); break; }
    case 'pirate': { const b = add(new THREE.CylinderGeometry(.22, .22, .02, 3), M('#141414', .6), 0, T + .03, 0); b.rotation.y = Math.PI; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 2; const w = add(new THREE.BoxGeometry(.24, .1, .015), M('#141414', .6), Math.cos(a) * .12, T + .07, Math.sin(a) * .12); w.rotation.y = -a + Math.PI / 2; w.rotation.x = .25; } add(new THREE.CylinderGeometry(.11, .12, .1, 16), M('#141414', .6), 0, T + .06, 0); add(new THREE.CircleGeometry(.03, 12), M('#f2ece0', 1), 0, T + .08, .13); break; }
    case 'crown': case 'icecrown': {
      const ice = id === 'icecrown'; const gm = ice ? M('#bfe8ff', .15, .2, { emissive: '#3dd0ff', emissiveIntensity: .45, transparent: true, opacity: .9 }) : M('#ffc21a', .25, .9);
      add(new THREE.CylinderGeometry(.11, .11, .06, 20, 1, true), gm, 0, T + .02, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(new THREE.ConeGeometry(.022, ice ? .12 : .07, 6), gm, Math.cos(a) * .11, T + (ice ? .1 : .085), Math.sin(a) * .11); }
      if (!ice) for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .3; add(new THREE.SphereGeometry(.014, 8, 6), M(['#e0233a', '#3d8bff', '#2ecc71', '#b04dff'][i], .2, .3), Math.cos(a) * .112, T + .02, Math.sin(a) * .112); }
      break;
    }
    case 'halo': { const h = add(new THREE.TorusGeometry(.12, .015, 8, 28), new THREE.MeshBasicMaterial({ color: '#ffe680' }), 0, T + .16, 0, Math.PI / 2); h.castShadow = false; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('#ffe680'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .6 })); s.scale.set(.5, .2, 1); s.position.y = T + .16; hg.add(s); hg.userData.bob = h; break; }
    case 'antlers': for (const s of [-1, 1]) { const m = M('#7a4a26', .8); add(cylY(.012, .018, .2), m, s * .07, T + .2, 0, 0, 0, s * .4); add(cylY(.01, .012, .1), m, s * .12, T + .2, 0, 0, 0, s * 1.2); add(cylY(.01, .012, .09), m, s * .1, T + .27, 0, 0, 0, -s * .3); add(new THREE.SphereGeometry(.03, 8, 6), M('#e0233a', .3), 0, -.01, .125); } break;
  }
}
function buildRifle3P(gun) {
  const r = new THREE.Group(); const t = new THREE.CanvasTexture(patCanvas(gun, 64, 32));
  const body = new THREE.MeshStandardMaterial({ color: '#fff', map: t, roughness: .55, metalness: .15 }), metal = new THREE.MeshStandardMaterial({ color: '#1c1d20', roughness: .4, metalness: .6 });
  const k = gun.model === 'heavy' ? 1.12 : 1;
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; r.add(o); return o; };
  add(new THREE.BoxGeometry(.06 * k, .1 * k, .5), body, 0, 0, -.05); add(new THREE.BoxGeometry(.055, .12, .22), body, 0, -.02, -.38);
  const bar = add(new THREE.CylinderGeometry(.016 * k, .016 * k, .6, 8), metal, 0, .02, .45); bar.rotation.x = Math.PI / 2;
  const sc = add(new THREE.CylinderGeometry(.028, .028, .3, 10), metal, 0, .09, .02); sc.rotation.x = Math.PI / 2;
  if (gun.model !== 'bolt') add(new THREE.BoxGeometry(.04, .1, .06), metal, 0, -.08, .02);
  if (gun.model === 'heavy') { const br = add(new THREE.CylinderGeometry(.03, .03, .08, 8), metal, 0, .02, .76); br.rotation.x = Math.PI / 2; }
  return r;
}
function nameTag(text, col) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.font = 'bold 34px Rajdhani,sans-serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(0,0,0,.5)'; const w = Math.min(240, x.measureText(text).width + 30); x.fillRect(128 - w / 2, 8, w, 48);
  x.fillStyle = col; x.fillText(text, 128, 44);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(2, .5, 1); s.position.y = 2.25; s.renderOrder = 10; return s;
}
const glintT = glowTex('#ff3030'), flashT = glowTex('#ffcc66');
const people = new Set();
// look = {c: outfit id, h: hat id, g: gun id}
function buildPerson(look, pid, opts) {
  opts = opts || {}; const ch = charById(look.c), gun = gunById(look.g);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const parts = [];
  const skin = new THREE.MeshStandardMaterial({ color: ch.sk, roughness: .75 });
  const glowy = ch.ex.includes('glow');
  const topM = new THREE.MeshStandardMaterial({ color: '#fff', map: clothTex(ch.tc, ch.tc2, ch.tp, hashStr(ch.id)), roughness: ch.top === 'suit' || ch.top === 'racer' ? .5 : .9, emissive: glowy ? ch.tc2 : '#000', emissiveMap: glowy ? clothTex(ch.tc, ch.tc2, ch.tp, hashStr(ch.id)) : null, emissiveIntensity: glowy ? .35 : 0 });
  const accM = new THREE.MeshStandardMaterial({ color: ch.tc2, roughness: .6, emissive: glowy ? ch.tc2 : '#000', emissiveIntensity: glowy ? .8 : 0 });
  const pantM = new THREE.MeshStandardMaterial({ color: '#fff', map: clothTex(ch.pc, shadeHex(ch.pc, -.3), ch.top === 'ghillie' ? 'ghillie' : ch.tp === 'camo' || ch.tp === 'digital' ? 'camo' : 'solid', 3), roughness: .9 });
  const shoeM = new THREE.MeshStandardMaterial({ color: ch.sh, roughness: .7 }), gloveM = ch.gl ? new THREE.MeshStandardMaterial({ color: ch.gl, roughness: .8 }) : skin;
  const hairM = new THREE.MeshStandardMaterial({ color: ch.hc, roughness: .85 });
  const sleeveM = ch.top === 'tee' || ch.top === 'vest' && ch.tp !== 'camo' ? skin : topM;
  const mk = (geo, mat, x, y, z, parent, hit, head) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); if (hit !== false) { o.userData.pid = pid; o.userData.head = !!head; parts.push(o); } return o; };
  // legs
  const hips = new THREE.Group(); hips.position.y = .92; body.add(hips);
  const legs = [];
  for (const s of [-1, 1]) {
    const L = new THREE.Group(); L.position.x = s * .1; hips.add(L);
    mk(cylY(.088, .072, .46), pantM, 0, 0, 0, L);
    mk(new THREE.SphereGeometry(.09, 12, 10), pantM, 0, 0, 0, L, false);
    const K = new THREE.Group(); K.position.y = -.45; L.add(K); mk(new THREE.SphereGeometry(.073, 10, 8), pantM, 0, 0, 0, K, false);
    mk(cylY(.07, .058, .44), pantM, 0, 0, 0, K);
    if (ch.top === 'armor') mk(new THREE.BoxGeometry(.1, .1, .05), accM, 0, -.02, .07, K, false);
    mk(new THREE.BoxGeometry(.11, .08, .27), shoeM, 0, -.45, .05, K);
    legs.push({ L, K });
  }
  // torso
  const spine = new THREE.Group(); spine.position.y = .92; body.add(spine);
  mk(new THREE.BoxGeometry(.32, .16, .2), pantM, 0, .05, 0, spine);
  mk(new THREE.BoxGeometry(.33, .05, .21), new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: .6 }), 0, .13, 0, spine, false);
  const upper = new THREE.Group(); upper.position.y = .18; spine.add(upper);
  const chest = mk(new THREE.CylinderGeometry(.19, .16, .5, 14), topM, 0, .25, 0, upper); chest.scale.z = .64;
  if (ch.top === 'coat') { const sk = mk(new THREE.CylinderGeometry(.17, .21, .3, 14, 1, true), topM, 0, -.08, 0, upper); sk.scale.z = .7; sk.material.side = THREE.DoubleSide; }
  if (ch.top === 'vest' || ch.top === 'armor') { const v = mk(new THREE.BoxGeometry(.36, .36, .26), accM, 0, .27, 0, upper); v.scale.set(1, 1, 1); for (const s of [-1, 1]) mk(new THREE.BoxGeometry(.08, .1, .04), accM, s * .08, .2, .135, upper, false); }
  if (ch.top === 'armor') for (const s of [-1, 1]) mk(new THREE.BoxGeometry(.13, .07, .16), accM, s * .21, .5, 0, upper);
  if (ch.top === 'hoodie') { const h = mk(new THREE.TorusGeometry(.1, .045, 8, 16), topM, 0, .5, -.06, upper, false); h.rotation.x = Math.PI / 2.4; }
  if (ch.top === 'jacket' || ch.top === 'suit') { mk(new THREE.BoxGeometry(.012, .45, .02), accM, 0, .26, .118, upper, false); }
  if (ch.top === 'suit') { mk(new THREE.BoxGeometry(.08, .18, .01), new THREE.MeshStandardMaterial({ color: '#f2f2f2' }), 0, .4, .12, upper, false); mk(new THREE.BoxGeometry(.03, .14, .012), accM, 0, .37, .127, upper, false); }
  if (ch.top === 'ghillie') for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, y = Math.random() * .5; const f = mk(new THREE.ConeGeometry(.03, .16, 4), topM, Math.cos(a) * .18, y, Math.sin(a) * .12, upper, false); f.rotation.set(Math.PI + (Math.random() - .5), 0, (Math.random() - .5)); }
  if (ch.ex.includes('scarf')) { const sc = mk(new THREE.TorusGeometry(.075, .035, 8, 16), accM, 0, .52, 0, upper, false); sc.rotation.x = Math.PI / 2; }
  // backpack / pouch
  mk(new THREE.BoxGeometry(.24, .26, .1), new THREE.MeshStandardMaterial({ color: shadeHex(ch.tc, -.35), roughness: .9 }), 0, .28, -.15, upper);
  mk(new THREE.CylinderGeometry(.055, .06, .1, 10), skin, 0, .55, 0, upper);
  // head
  const head = new THREE.Group(); head.position.y = .7; upper.add(head);
  const hd = mk(new THREE.SphereGeometry(.112, 20, 16), new THREE.MeshStandardMaterial({ color: '#fff', map: faceTex(ch), roughness: .7 }), 0, 0, 0, head, true, true); hd.scale.set(.94, 1.12, 1.02);
  const hs = ch.hair;
  if (hs !== 'bald') {
    const cap = mk(new THREE.SphereGeometry(hs === 'buzz' ? .116 : .12, 18, 10, 0, Math.PI * 2, 0, Math.PI * .52), hairM, 0, .015, -.008, head, true, true); cap.rotation.x = -.32; cap.scale.set(.98, 1.12, 1.06);
    if (hs === 'mohawk') { cap.material = new THREE.MeshStandardMaterial({ color: shadeHex(ch.hc, -.5), roughness: .9 }); mk(new THREE.BoxGeometry(.035, .08, .22), hairM, 0, .13, -.01, head, true, true); }
    if (hs === 'long') mk(new THREE.BoxGeometry(.2, .22, .06), hairM, 0, -.08, -.09, head, true, true);
    if (hs === 'pony') { const p = mk(cylY(.035, .015, .2), hairM, 0, .02, -.13, head, true, true); p.rotation.x = .5; }
    if (hs === 'bun') mk(new THREE.SphereGeometry(.05, 10, 8), hairM, 0, .1, -.1, head, true, true);
    if (hs === 'curly') for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; mk(new THREE.SphereGeometry(.035, 8, 6), hairM, Math.cos(a) * .1, .07 + Math.sin(i) * .02, Math.sin(a) * .09 - .01, head, true, true); }
    if (hs === 'afro') { const a = mk(new THREE.SphereGeometry(.16, 14, 12), hairM, 0, .06, -.03, head, true, true); a.scale.set(1, .9, 1); }
    if (hs === 'side') mk(new THREE.BoxGeometry(.13, .04, .1), hairM, -.03, .11, .06, head, true, true).rotation.z = .25;
  }
  if (ch.ex.includes('beard')) mk(new THREE.SphereGeometry(.08, 12, 8, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5), hairM, 0, -.04, .04, head, true, true).scale.set(1.15, 1.1, 1);
  if (ch.ex.includes('shades') || ch.ex.includes('glasses')) mk(new THREE.BoxGeometry(.17, .035, .02), new THREE.MeshStandardMaterial({ color: '#0a0a0a', roughness: .1, metalness: .6 }), 0, .015, .105, head, true, true);
  if (ch.ex.includes('goggles')) { mk(new THREE.BoxGeometry(.18, .05, .03), new THREE.MeshStandardMaterial({ color: '#ffb21a', roughness: .1, metalness: .4, emissive: '#ff8a00', emissiveIntensity: .25 }), 0, .065, .1, head, true, true); mk(new THREE.TorusGeometry(.118, .01, 6, 20), new THREE.MeshStandardMaterial({ color: '#222' }), 0, .065, 0, head, false).rotation.x = Math.PI / 2; }
  if (ch.ex.includes('mask')) mk(new THREE.BoxGeometry(.17, .08, .05), accM, 0, -.06, .085, head, true, true);
  if (ch.ex.includes('earring')) mk(new THREE.SphereGeometry(.012, 6, 6), new THREE.MeshStandardMaterial({ color: '#ffd24a', metalness: .9, roughness: .2 }), .105, -.04, 0, head, false);
  const hatG = new THREE.Group(); head.add(hatG); buildHat(look.h || 'none', hatG);
  // arms holding the rifle
  const arms = [];
  for (const s of [-1, 1]) {
    const S = new THREE.Group(); S.position.set(s * .23, .45, 0); upper.add(S);
    mk(cylY(.06, .052, .29), topM, 0, 0, 0, S); mk(new THREE.SphereGeometry(.07, 12, 10), topM, 0, 0, 0, S);
    const E = new THREE.Group(); E.position.y = -.29; S.add(E);
    mk(cylY(.048, .04, .26), ch.top === 'tee' || (ch.top === 'vest' && ch.tp !== 'camo') ? skin : topM, 0, 0, 0, E);
    mk(new THREE.SphereGeometry(.052, 10, 8), ch.top === 'tee' ? skin : topM, 0, 0, 0, E, false);
    const hand = mk(new THREE.BoxGeometry(.075, .1, .05), gloveM, 0, -.3, 0, E); void hand;
    arms.push({ S, E, s });
  }
  const rifle = buildRifle3P(gun); rifle.position.set(.06, .34, .22); upper.add(rifle);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); gl.scale.set(1.1, 1.1, 1); gl.position.set(0, .09, .2); gl.visible = false; rifle.add(gl);
  if (opts.name) { const t = nameTag(opts.name, opts.tagCol || '#fff'); g.add(t); g.userData.tag = t; }
  g.userData = Object.assign(g.userData, { parts, legs, arms, head, hd, hatG, upper, spine, hips, body, rifle, glint: gl, phase: Math.random() * 6, dying: 0, px: 0, pz: 0, stepD: 0, look, idleT: Math.random() * 10, headScale: 1 });
  if (opts.scene !== false) { (opts.parent || scene).add(g); people.add(g); }
  poseArms(g, 0);
  return g;
}
// two-bone IK: point the upper arm + forearm so the hand lands on a target (all in "upper" space)
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q = new THREE.Quaternion(), _down = new THREE.Vector3(0, -1, 0);
function ikArm(a, target, hint) {
  const S = a.S.position, A = .29, Bl = .3; _v1.copy(target).sub(S); let d = _v1.length(); d = clamp(d, .12, A + Bl - .005); _v1.normalize();
  const cosA = clamp((A * A + d * d - Bl * Bl) / (2 * A * d), -1, 1), ang = Math.acos(cosA);
  // bend direction: hint projected perpendicular to the shoulder->hand line
  _v2.copy(hint).addScaledVector(_v1, -hint.dot(_v1)).normalize();
  const elbowDir = _v3.copy(_v1).multiplyScalar(Math.cos(ang)).addScaledVector(_v2, Math.sin(ang)).normalize();
  a.S.quaternion.setFromUnitVectors(_down, elbowDir);
  const E = _v2.copy(S).addScaledVector(elbowDir, A); const fore = _v1.copy(target).sub(E).normalize();
  _q.copy(a.S.quaternion).invert(); fore.applyQuaternion(_q); a.E.quaternion.setFromUnitVectors(_down, fore);
}
const GRIP = new THREE.Vector3(0, -.07, -.1), GUARD = new THREE.Vector3(0, -.03, .22), HINT_R = new THREE.Vector3(.6, -.8, -.2), HINT_L = new THREE.Vector3(-.7, -.7, -.1);
function poseArms(g, low) {
  const u = g.userData; // low: 0 = aiming at the shoulder, 1 = carried low across the chest
  u.rifle.position.set(lerp(.1, .02, low), lerp(.5, .3, low), lerp(.27, .28, low)); u.rifle.rotation.set(lerp(0, .55, low), lerp(0, -.75, low), lerp(0, -.25, low));
  u.rifle.updateMatrix();
  const grip = GRIP.clone().applyMatrix4(u.rifle.matrix), guard = GUARD.clone().applyMatrix4(u.rifle.matrix);
  for (const a of u.arms) ikArm(a, a.s > 0 ? grip : guard, a.s > 0 ? HINT_R : HINT_L);
}
function removePerson(g) { if (!g) return; if (g.parent) g.parent.remove(g); people.delete(g); g.traverse(n => { if (n.geometry) n.geometry.dispose(); }); }
function setDead(g, dead) { const u = g.userData; if (dead) { if (!u.dying) u.dying = .001; } else { u.dying = 0; u.body.rotation.set(0, 0, 0); u.body.position.set(0, 0, 0); } }
function setHeadScale(g, s) { g.userData.head.scale.setScalar(s); g.userData.headScale = s; }
// st: {sp, slide, air, lean, pitch, scoped, sprint, low}
function animPerson(g, dt, st) {
  const u = g.userData; st = st || {};
  if (u.hatG.userData.spin) u.hatG.userData.spin.rotation.y += dt * 18;
  if (u.hatG.userData.bob) u.hatG.userData.bob.position.y = .23 + Math.sin(performance.now() / 400) * .015;
  if (u.dying) {
    u.dying = Math.min(1, u.dying + dt * 2.2); const e = 1 - Math.pow(1 - u.dying, 3);
    u.body.rotation.x = -Math.PI / 2 * e; u.body.position.y = e * .12; u.body.position.z = -e * .3;
    for (const l of u.legs) { l.L.rotation.x *= .9; l.K.rotation.x = lerp(l.K.rotation.x, .2, dt * 4); }
    for (const a of u.arms) { a.S.rotation.x = lerp(a.S.rotation.x, -2.6, dt * 3); a.E.rotation.x = lerp(a.E.rotation.x, 0, dt * 3); }
    u.rifle.visible = u.dying < .5; return;
  }
  u.rifle.visible = true;
  const sp = st.sp || 0, m = Math.min(1, sp / 5), run = Math.min(1, Math.max(0, (sp - 5) / 3.5));
  u.phase += sp * dt * (2.1 - run * .3);
  const sw = Math.sin(u.phase);
  if (st.slide) {
    u.legs[0].L.rotation.x = lerp(u.legs[0].L.rotation.x, -1.45, dt * 14); u.legs[0].K.rotation.x = lerp(u.legs[0].K.rotation.x, .15, dt * 14);
    u.legs[1].L.rotation.x = lerp(u.legs[1].L.rotation.x, -.6, dt * 14); u.legs[1].K.rotation.x = lerp(u.legs[1].K.rotation.x, 1.7, dt * 14);
    u.spine.rotation.x = lerp(u.spine.rotation.x, -.55, dt * 12); u.body.position.y = lerp(u.body.position.y, -.48, dt * 14);
  } else if (st.air) {
    for (const [i, l] of u.legs.entries()) { l.L.rotation.x = lerp(l.L.rotation.x, i ? -.5 : -.2, dt * 10); l.K.rotation.x = lerp(l.K.rotation.x, i ? .9 : .5, dt * 10); }
    u.spine.rotation.x = lerp(u.spine.rotation.x, 0, dt * 10); u.body.position.y = lerp(u.body.position.y, 0, dt * 10);
  } else {
    const amp = .55 + run * .35;
    u.legs[0].L.rotation.x = sw * amp * m; u.legs[1].L.rotation.x = -sw * amp * m;
    u.legs[0].K.rotation.x = Math.max(0, -Math.cos(u.phase)) * (.9 + run * .6) * m + .04; u.legs[1].K.rotation.x = Math.max(0, Math.cos(u.phase)) * (.9 + run * .6) * m + .04;
    u.spine.rotation.x = lerp(u.spine.rotation.x, run * .22, dt * 8);
    u.body.position.y = lerp(u.body.position.y, Math.abs(Math.cos(u.phase)) * .045 * m - run * .03, dt * 12);
  }
  // idle breathing / weight shift
  u.idleT += dt; const br = Math.sin(u.idleT * 1.6) * .012 * (1 - m);
  u.upper.scale.set(1 + br * .5, 1 + br, 1 + br);
  u.spine.rotation.z = lerp(u.spine.rotation.z, -(st.lean || 0) * .32 + Math.sin(u.idleT * .5) * .02 * (1 - m), dt * 10);
  u.upper.rotation.x = lerp(u.upper.rotation.x, -(st.pitch || 0) * .6, dt * 12);
  u.head.rotation.x = lerp(u.head.rotation.x, -(st.pitch || 0) * .4, dt * 12);
  u.head.rotation.y = st.lobby ? Math.sin(u.idleT * .4) * .25 : 0;
  const low = st.low !== undefined ? st.low : (run > .1 && !st.scoped ? 1 : 0); u.lowK = lerp(u.lowK || 0, low, dt * 8); poseArms(g, u.lowK);
}

// ---------- portraits for shop / locker / pass cards ----------
const studio = new THREE.Scene(); studio.add(new THREE.HemisphereLight('#ffffff', '#5a6070', .75)); { const d = new THREE.DirectionalLight('#fff', 1.05); d.position.set(2, 4, 5); studio.add(d); const d2 = new THREE.DirectionalLight('#9fd0ff', .8); d2.position.set(-4, 2, -3); studio.add(d2); }
const studioCam = new THREE.PerspectiveCamera(30, .78, .1, 50);
let studioRT = null; const portraitCache = {};
function portrait(key, w, h) {
  w = w || 200; h = h || 256; const ck = key + w + 'x' + h; if (portraitCache[ck]) return portraitCache[ck];
  const it = ITEMS[key]; if (!it) return '';
  if (it.kind === 'g') return portraitCache[ck] = sniperURL(it, w * 2, Math.round(w * .6));
  if (!studioRT || studioRT.width !== w || studioRT.height !== h) { if (studioRT) studioRT.dispose(); studioRT = new THREE.WebGLRenderTarget(w, h); }
  const look = it.kind === 'c' ? { c: it.id, h: 'none', g: 'field' } : { c: 'ray', h: it.id, g: 'field' };
  const p = buildPerson(look, null, { scene: false }); studio.add(p); p.rotation.y = it.kind === 'c' ? -.35 : -.5; poseArms(p, .9);
  studioCam.aspect = w / h;
  if (it.kind === 'c') { studioCam.fov = 30; studioCam.position.set(0, 1.05, 4.1); studioCam.lookAt(0, .98, 0); }
  else { studioCam.fov = 30; studioCam.position.set(0, 1.85, 1.25); studioCam.lookAt(0, 1.7, 0); }
  studioCam.updateProjectionMatrix();
  const prevT = R.getRenderTarget(), tm = R.toneMapping; R.setRenderTarget(studioRT); R.setClearColor(0x000000, 0); R.clear(); R.render(studio, studioCam); R.setRenderTarget(prevT);
  const px = new Uint8Array(w * h * 4); R.readRenderTargetPixels(studioRT, 0, 0, w, h, px); void tm;
  studio.remove(p); p.traverse(n => { if (n.geometry) n.geometry.dispose(); });
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const id = x.createImageData(w, h);
  for (let y = 0; y < h; y++) id.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  x.putImageData(id, 0, 0); R.setClearColor(0x000000, 1);
  return portraitCache[ck] = c.toDataURL();
}
