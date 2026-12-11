// 3D people, outfits, hats (hats have NO hitbox), third-person rifle, portraits
'use strict';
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
  const r = new THREE.Group(); const t = new THREE.CanvasTexture(patCanvas(gun, 64, 32)); const ri = RORD.indexOf(gun.r);
  const body = new THREE.MeshStandardMaterial({ color: '#fff', map: t, roughness: .55, metalness: .15, emissive: ri >= 2 ? gun.c2 : '#000', emissiveMap: ri >= 2 ? t : null, emissiveIntensity: ri >= 4 ? .7 : ri >= 3 ? .5 : .3 }), metal = new THREE.MeshStandardMaterial({ color: '#1c1d20', roughness: .4, metalness: .6 });
  const k = gun.model === 'heavy' ? 1.12 : 1;
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; r.add(o); return o; };
  add(new THREE.BoxGeometry(.06 * k, .1 * k, .5), body, 0, 0, -.05); add(new THREE.BoxGeometry(.055, .12, .22), body, 0, -.02, -.38);
  const bar = add(new THREE.CylinderGeometry(.016 * k, .016 * k, .6, 8), metal, 0, .02, .45); bar.rotation.x = Math.PI / 2;
  const sc = add(new THREE.CylinderGeometry(.028, .028, .3, 10), metal, 0, .09, .02); sc.rotation.x = Math.PI / 2;
  if (gun.model !== 'bolt') add(new THREE.BoxGeometry(.04, .1, .06), metal, 0, -.08, .02);
  if (gun.model === 'heavy') { const br = add(new THREE.CylinderGeometry(.03, .03, .08, 8), metal, 0, .02, .76); br.rotation.x = Math.PI / 2; }
  if (ri >= 3) { const gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(gun.r === 'Mythic' ? '#ffffff' : RAR[gun.r]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .7 })); gs.scale.set(.9, .35, 1); gs.position.set(0, 0, .1); r.add(gs); }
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
  if (u.showcase) { for (const a of u.arms) ikArm(a, new THREE.Vector3(a.s * .31, -.06, .07), new THREE.Vector3(a.s * .3, 0, -1)); return; }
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
  if (u.fx) for (const f of u.fx) f(dt, st.sp || 0);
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
  const p = buildPerson(look, null, { scene: false, showcase: true }); studio.add(p); for (const f of p.userData.fx || []) f(0, 0); p.rotation.y = it.kind === 'c' ? -.3 : -.5; poseArms(p, .9);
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
