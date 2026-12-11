// First-person rifle + arms (three models: bolt, tactical, heavy)
'use strict';
const gunRoot = new THREE.Group(), gun = new THREE.Group(); gunRoot.add(gun); cam.add(gunRoot);
const gMat = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .5, metalness: .15 });
const gMetal = new THREE.MeshStandardMaterial({ color: '#17181b', roughness: .32, metalness: .75 });
const lensM = new THREE.MeshStandardMaterial({ color: '#1a3a5a', roughness: .05, metalness: .9, emissive: '#0a1a2a', emissiveIntensity: .4 });
let boltH = null, flash = null, flashL = null, gunTex = null, sleeveMat = null, handMat = null;
const cyl = (r, l, s) => { const g = new THREE.CylinderGeometry(r, r, l, s || 16); g.rotateX(Math.PI / 2); return g; };
function buildFPGun() {
  while (gun.children.length) { const o = gun.children.pop(); o.traverse(n => { if (n.geometry) n.geometry.dispose(); }); }
  const g = gunById(PROF.eq.g), ch = charById(PROF.eq.c);
  const gp = (geo, m, x, y, z, p) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); (p || gun).add(o); return o; };
  const M = g.model;
  if (M === 'tactical') {
    gp(new THREE.BoxGeometry(.075, .1, .36), gMat, 0, -.005, -.12); // receiver
    gp(new THREE.BoxGeometry(.06, .025, .5), gMetal, 0, .052, -.1); // rail
    gp(new THREE.BoxGeometry(.07, .085, .32), gMat, 0, -.005, -.46); // handguard
    for (let i = 0; i < 4; i++) gp(new THREE.BoxGeometry(.072, .02, .04), gMetal, 0, -.01, -.36 - i * .07);
    gp(new THREE.BoxGeometry(.03, .1, .3), gMat, 0, -.01, .2); gp(new THREE.BoxGeometry(.045, .16, .05), gMat, 0, -.06, .36); gp(new THREE.BoxGeometry(.04, .03, .22), gMat, 0, .045, .24); // skeleton stock
    gp(new THREE.BoxGeometry(.05, .13, .07), gMat, 0, -.1, .06).rotation.x = .25; // grip
    gp(new THREE.BoxGeometry(.05, .12, .07), gMetal, 0, -.1, -.12); // mag
    gp(cyl(.015, .5), gMetal, 0, .01, -.82); gp(cyl(.028, .16), gMetal, 0, .01, -1.1); // barrel + suppressor
  } else if (M === 'heavy') {
    gp(new THREE.BoxGeometry(.09, .13, .42), gMat, 0, -.01, -.1); gp(new THREE.BoxGeometry(.085, .11, .36), gMat, 0, -.01, -.48);
    gp(new THREE.BoxGeometry(.08, .15, .32), gMat, 0, -.02, .28); gp(new THREE.BoxGeometry(.03, .06, .05), gMetal, 0, -.12, .4);
    gp(new THREE.BoxGeometry(.06, .14, .08), gMat, 0, -.12, .07).rotation.x = .3; gp(new THREE.BoxGeometry(.06, .16, .1), gMetal, 0, -.13, -.15);
    gp(cyl(.022, .58), gMetal, 0, .01, -.92); const br = gp(new THREE.BoxGeometry(.07, .05, .1), gMetal, 0, .01, -1.24); void br;
    for (const s of [-1, 1]) { const l = gp(new THREE.CylinderGeometry(.008, .008, .3, 6), gMetal, s * .03, -.12, -.62); l.rotation.x = -.9; l.rotation.z = s * .2; }
    gp(new THREE.BoxGeometry(.07, .025, .5), gMetal, 0, .068, -.12);
  } else {
    gp(new THREE.BoxGeometry(.07, .13, .3), gMat, 0, -.02, .27); gp(new THREE.BoxGeometry(.08, .09, .46), gMat, 0, 0, -.06); gp(new THREE.BoxGeometry(.05, .13, .07), gMat, 0, -.1, .1).rotation.x = .3;
    gp(new THREE.BoxGeometry(.065, .08, .34), gMat, 0, -.015, -.44); gp(new THREE.BoxGeometry(.06, .035, .2), gMat, 0, .03, .24); // cheek rest
    gp(cyl(.015, .64), gMetal, 0, .01, -.68); gp(cyl(.024, .07), gMetal, 0, .01, -1.02);
    gp(new THREE.BoxGeometry(.05, .03, .06), gMetal, 0, -.065, -.12); gp(new THREE.TorusGeometry(.03, .006, 6, 12, Math.PI), gMetal, 0, -.07, .02).rotation.y = Math.PI / 2;
  }
  // scope (all models)
  const sy = M === 'heavy' ? .118 : M === 'tactical' ? .11 : .095;
  gp(cyl(.03, .3), gMetal, 0, sy, -.1); gp(cyl(.042, .08), gMetal, 0, sy, -.28); gp(cyl(.037, .06), gMetal, 0, sy, .07);
  gp(cyl(.015, .03), gMetal, 0, sy + .035, -.1).rotation.set(0, 0, 0); { const t = gp(new THREE.CylinderGeometry(.013, .013, .03, 10), gMetal, 0, sy + .04, -.1); void t; } { const t2 = gp(new THREE.CylinderGeometry(.013, .013, .03, 10), gMetal, .04, sy, -.1); t2.rotation.z = Math.PI / 2; }
  for (const z of [-.18, 0]) gp(new THREE.BoxGeometry(.025, sy - .04, .025), gMetal, 0, sy / 2 + .01, z);
  const lens = gp(new THREE.CircleGeometry(.038, 20), lensM, 0, sy, -.321); lens.rotation.y = Math.PI;
  boltH = new THREE.Group(); boltH.position.set(.045, .03, .06); gun.add(boltH); gp(new THREE.CylinderGeometry(.008, .008, .08, 8), gMetal, .04, 0, 0, boltH).rotation.z = Math.PI / 2; gp(new THREE.SphereGeometry(.017, 10, 8), gMetal, .08, 0, 0, boltH);
  // arms with sleeves matching your outfit
  sleeveMat = new THREE.MeshStandardMaterial({ color: '#fff', map: clothTex(ch.tc, ch.tc2, ch.tp, hashStr(ch.id)), roughness: .9 });
  handMat = new THREE.MeshStandardMaterial({ color: ch.gl || ch.sk, roughness: .8 });
  const armM = ch.top === 'tee' ? new THREE.MeshStandardMaterial({ color: ch.sk, roughness: .8 }) : sleeveMat;
  const limb = (a, b, r1, r2) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); const m = gp(new THREE.CylinderGeometry(r2, r1, L, 12), armM, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  // right hand on the grip, forearm running back toward the bottom right of the screen
  gp(new THREE.BoxGeometry(.075, .09, .11), handMat, .005, -.12, .1); limb([.03, -.16, .16], [.2, -.42, .5], .05, .065);
  // left hand under the handguard, forearm back toward the bottom left
  const fz = M === 'heavy' ? -.5 : -.45; gp(new THREE.BoxGeometry(.085, .06, .13), handMat, -.012, -.075, fz); limb([-.03, -.1, fz + .04], [-.3, -.42, fz + .42], .045, .065);
  flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); flash.scale.set(.5, .5, 1); flash.position.set(0, .01, M === 'tactical' ? -1.2 : M === 'heavy' ? -1.3 : -1.08); flash.visible = false; gun.add(flash);
  flashL = new THREE.PointLight('#ffb050', 0, 12); flashL.position.set(0, 0, -1); gun.add(flashL);
  gun.add(gPts); paintGun();
}
// rarity effects
const RFX = { Common: null, Rare: { rate: 14, sz: .007, mode: 'spark', life: .7, emi: .08 }, Epic: { rate: 45, sz: .009, mode: 'rise', life: 1, emi: .3 }, Legendary: { rate: 95, sz: .011, mode: 'rise', life: 1.1, emi: .5 }, Mythic: { rate: 150, sz: .012, mode: 'swirl', life: 1.4, emi: .6 } };
const GN = 220, gPos = new Float32Array(GN * 3), gCol = new Float32Array(GN * 3), gBase = new Float32Array(GN * 3), gVel = new Float32Array(GN * 3), gLife = new Float32Array(GN), gLmax = new Float32Array(GN).fill(1);
const gGeo = new THREE.BufferGeometry(); gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3)); gGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
const gPts = new THREE.Points(gGeo, new THREE.PointsMaterial({ size: .008, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, map: glowTex('#ffffff') })); gPts.frustumCulled = false;
let gGlow = null, gRing = [];
let gCfg = null, gAcc = 0; const tmpC = new THREE.Color();
const curGun = () => gunById(PROF.eq.g);
function gunFx(dt, T) {
  const s = curGun();
  if (!gCfg || !gunRoot.visible) { gPts.visible = false; gMat.emissiveIntensity = 0; return; }
  gPts.visible = true; if (s.r === 'Mythic') gMat.emissive.setHSL((T * .12) % 1, .9, .5);
  if (gGlow) { gGlow.material.opacity = .4 + Math.sin(T * 4) * .15; gGlow.material.rotation = T; }
  gRing.forEach((r, i) => { r.rotation.y = T * 2 + i; r.rotation.x = T * 1.3 + i * 2; r.material.color.setHSL((T * .25 + i * .33) % 1, 1, .6); r.scale.setScalar(1 + Math.sin(T * 3 + i) * .15); });
  gMat.emissiveIntensity = gCfg.emi * (.7 + .3 * Math.sin(T * 3)); gAcc += dt * gCfg.rate;
  while (gAcc >= 1) {
    gAcc--; for (let i = 0; i < GN; i++) if (gLife[i] <= 0) {
      const j = i * 3; gPos[j] = (Math.random() - .5) * .1; gPos[j + 1] = Math.random() * .11 - .03; gPos[j + 2] = -.85 + Math.random() * 1.1;
      if (gCfg.mode === 'spark') { gVel[j] = (Math.random() - .5) * .03; gVel[j + 1] = (Math.random() - .5) * .03; gVel[j + 2] = 0; }
      else if (gCfg.mode === 'rise') { gVel[j] = (Math.random() - .5) * .05; gVel[j + 1] = .06 + Math.random() * .12; gVel[j + 2] = (Math.random() - .5) * .03; }
      else { gVel[j] = Math.random() * 6.28; gVel[j + 1] = .04 + Math.random() * .05; gVel[j + 2] = -.25 - Math.random() * .25; gPos[j + 2] = .25 - Math.random() * .3; }
      tmpC.set(Math.random() < .5 ? s.c : Math.random() < .5 ? s.c2 : RAR[s.r]); gBase[j] = tmpC.r; gBase[j + 1] = tmpC.g; gBase[j + 2] = tmpC.b;
      gLife[i] = gLmax[i] = gCfg.life * (.7 + Math.random() * .6); break;
    }
  }
  for (let i = 0; i < GN; i++) {
    const j = i * 3; if (gLife[i] <= 0) { gCol[j] = gCol[j + 1] = gCol[j + 2] = 0; continue; }
    gLife[i] -= dt; const f = Math.max(0, gLife[i] / gLmax[i]), a = Math.sin(f * Math.PI);
    if (gCfg.mode === 'swirl') { const th = gVel[j] + T * 6; gPos[j] = Math.cos(th) * gVel[j + 1] * 1.4; gPos[j + 1] = .04 + Math.sin(th) * gVel[j + 1] * 1.4; gPos[j + 2] += gVel[j + 2] * dt; tmpC.setHSL((T * .2 + i * .03) % 1, 1, .6); gCol[j] = tmpC.r * a; gCol[j + 1] = tmpC.g * a; gCol[j + 2] = tmpC.b * a; }
    else { gPos[j] += gVel[j] * dt; gPos[j + 1] += gVel[j + 1] * dt; gPos[j + 2] += gVel[j + 2] * dt; const tw = gCfg.mode === 'spark' ? (.5 + .5 * Math.sin(T * 20 + i)) : 1; gCol[j] = gBase[j] * a * tw; gCol[j + 1] = gBase[j + 1] * a * tw; gCol[j + 2] = gBase[j + 2] * a * tw; }
  }
  gGeo.attributes.position.needsUpdate = true; gGeo.attributes.color.needsUpdate = true;
}
function shotCol(id) { const s = gunById(id), r = RORD.indexOf(s.r); if (r < 2) return null; if (s.r === 'Mythic') { tmpC.setHSL(Math.random(), 1, .6); return '#' + tmpC.getHexString(); } return s.c2 === '#3a0800' ? s.c : (r >= 3 ? s.c2 : s.c); }
function paintGun() {
  const s = curGun(); if (gunTex) gunTex.dispose(); gunTex = new THREE.CanvasTexture(patCanvas(s, 128)); gMat.map = gunTex; gMat.color.set('#fff');
  gCfg = RFX[s.r]; gMat.emissiveMap = gCfg && gCfg.emi ? gunTex : null; gMat.emissive.set(gCfg && gCfg.emi ? s.c : '#000'); gMat.emissiveIntensity = 0; gMat.needsUpdate = true;
  gLife.fill(0); gCol.fill(0); gAcc = 0; if (gCfg) gPts.material.size = gCfg.sz; lensM.color.set(shadeHex(s.c2, -.3));
  if (gGlow) { gun.remove(gGlow); gGlow = null; } for (const r of gRing) gun.remove(r); gRing = [];
  const ri = RORD.indexOf(s.r);
  if (ri >= 2) { gGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(ri >= 3 ? s.c2 : RAR[s.r]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55, fog: false })); gGlow.scale.set(ri >= 3 ? .5 : .32, ri >= 3 ? .5 : .32, 1); gGlow.position.set(0, .01, flash ? flash.position.z + .08 : -1); gun.add(gGlow); }
  if (ri >= 4) for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.055, .0035, 6, 32), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); r.position.set(0, .01, -.4 - i * .22); gun.add(r); gRing.push(r); }
}
gunRoot.scale.setScalar(.72);
const HIP = new THREE.Vector3(.13, -.18, -.45), ADS = new THREE.Vector3(0, -.069, -.24);
function adsFor() { const m = curGun().model; return m === 'heavy' ? new THREE.Vector3(0, -.085, -.24) : m === 'tactical' ? new THREE.Vector3(0, -.079, -.24) : ADS; }
