// V2.1 characters: smooth sculpted bodies, blank stylized faces, unique signature gear per outfit,
// capes / glowing trims / particle auras on rare outfits. Static parts are merged per bone so it stays fast.
'use strict';
const LSEG = 20;
const latheG = (pts, seg) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg || LSEG);
// rounded tapered limb hanging from the origin down to -l
function limbG(r1, r2, l, seg) {
  const pts = [], n = 5;
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; pts.push([Math.cos(a) * r2, -l + r2 + Math.sin(a) * r2]); }
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push([Math.cos(a) * r1, -r1 + Math.sin(a) * r1]); }
  return latheG(pts, seg || 14);
}
const sph = (r, sx, sy, sz, ws) => { const g = new THREE.SphereGeometry(r, ws || 16, Math.max(8, (ws || 16) * .7 | 0)); g.scale(sx || 1, sy || 1, sz || 1); return g; };
const PREM = { Common: 0, Rare: 1, Epic: 2, Legendary: 3, Mythic: 4 };
// signature gear per outfit (makes every skin's silhouette unique)
const KIT = {
  ray: ['dogtags', 'pack'], mia: ['dogtags', 'pack'], sam: ['sling'], lena: ['hiker'], omar: ['toolbelt', 'wrench'], jun: ['messenger', 'neckphones'],
  ranger: ['hood', 'canteen', 'pouches'], scout: ['furhood', 'pack'], tracker: ['machete', 'wrap', 'pouches'], kai: ['skateboard'], jo: ['axe'], dee: ['whistle', 'sweatband'],
  stalker: ['nvg', 'pouches', 'kneepads'], noir: ['lapels', 'tie'], ghillie: ['fronds', 'hood'], rae: ['racestripe', 'kneepads'],
  storm: ['epaulettes', 'cape', 'medals'], warden: ['crystals', 'cape'], blaze: ['flamesleeves'], viperops: ['helmet', 'kneepads', 'pouches'],
  commander: ['epaulettes', 'cape', 'medals', 'lapels'], ronin: ['katana', 'shoulderplates', 'visor'], aurora: ['cape', 'orbs'], phantom: ['cloak', 'eyes'],
  elf: ['elfhood'], snowpatrol: ['furhood', 'goggles'], fox: ['foxears', 'tail', 'shoulderplates']
};
const AURA = { warden: '#9fe8ff', blaze: '#ff7a1a', viperops: '#7bdc1c', storm: '#ffd24a', commander: '#ffd24a', ronin: '#ff3d7f', aurora: '#3dffb5', phantom: '#b48cff', fox: '#3dd0ff' };

function buildPerson(look, pid, opts) {
  opts = opts || {}; const ch = charById(look.c), gun = gunById(look.g), kit = KIT[ch.id] || [], tier = PREM[ch.r] || 0;
  const has = k => kit.includes(k) || ch.ex.includes(k);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const parts = [], fxList = [];
  const glowy = ch.ex.includes('glow');
  const std = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r === undefined ? .7 : r, metalness: m || 0 }, o || {}));
  const skin = std(shadeHex(ch.sk, .04), .55);
  const clothMap = clothTex(ch.tc, ch.tc2, ch.tp, hashStr(ch.id));
  const topM = std('#fff', ch.top === 'suit' || ch.top === 'racer' ? .38 : .78, 0, { map: clothMap });
  const accM = tier >= 2 ? new THREE.MeshPhysicalMaterial({ color: ch.tc2, roughness: .28, metalness: .55, clearcoat: .8, clearcoatRoughness: .2 }) : std(ch.tc2, .5, .1);
  const pantM = std('#fff', .82, 0, { map: clothTex(ch.pc, shadeHex(ch.pc, -.28), ch.top === 'ghillie' ? 'ghillie' : (ch.tp === 'camo' ? 'camo' : 'solid'), 3) });
  const bootM = std(shadeHex(ch.sh, -.05), .45, .05), soleM = std('#151515', .9);
  const gloveM = ch.gl ? std(ch.gl, .55, .05) : skin;
  const hairM = std(ch.hc, .6, .05);
  const metalM = std(tier >= 3 ? '#e8c15a' : '#8a9099', .25, .9);
  const darkM = std('#1b1c20', .5, .3);
  const trimM = new THREE.MeshBasicMaterial({ color: glowy || tier >= 3 ? ch.tc2 : shadeHex(ch.tc2, -.1) });
  const visorM = new THREE.MeshPhysicalMaterial({ color: '#0b0d12', roughness: .05, metalness: .9, clearcoat: 1, emissive: glowy ? ch.tc2 : '#000', emissiveIntensity: glowy ? .5 : 0 });
  const mk = (geo, mat, x, y, z, parent, hit, head, rx, ry, rz) => { const o = new THREE.Mesh(geo, mat); o.position.set(x || 0, y || 0, z || 0); if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = true; o.receiveShadow = true; parent.add(o); if (hit !== false) { o.userData.pid = pid; o.userData.head = !!head; parts.push(o); } return o; };
  const acc = (geo, mat, x, y, z, parent, rx, ry, rz) => mk(geo, mat, x, y, z, parent, false, false, rx, ry, rz);

  // ---------------- legs ----------------
  const hips = new THREE.Group(); hips.position.y = .92; body.add(hips);
  const legs = [];
  for (const s of [-1, 1]) {
    const L = new THREE.Group(); L.position.x = s * .1; hips.add(L);
    mk(limbG(.108, .084, .47), pantM, 0, .02, 0, L);
    const K = new THREE.Group(); K.position.y = -.44; L.add(K);
    mk(limbG(.084, .066, .43), pantM, 0, .03, 0, K);
    // boots
    mk(limbG(.08, .078, .17), bootM, 0, -.28, 0, K);
    mk(sph(.082, 1, .62, 1.75, 16), bootM, 0, -.42, .06, K);
    acc(new THREE.BoxGeometry(.15, .03, .3), soleM, 0, -.455, .055, K);
    if (has('kneepads')) acc(sph(.06, 1, 1, .7, 12), darkM, 0, .0, .055, K);
    legs.push({ L, K });
  }
  // ---------------- torso ----------------
  const spine = new THREE.Group(); spine.position.y = .92; body.add(spine);
  mk(latheG([[0, -.1], [.13, -.09], [.18, -.03], [.182, .06], [.168, .14], [0, .15]]), pantM, 0, 0, 0, spine).scale.z = .72;
  acc(new THREE.TorusGeometry(.172, .024, 8, 28), darkM, 0, .12, 0, spine, Math.PI / 2).scale.y = .72;
  acc(new THREE.BoxGeometry(.065, .05, .02), metalM, 0, .12, .128, spine);
  const upper = new THREE.Group(); upper.position.y = .16; spine.add(upper);
  const torsoPts = [[0, -.02], [.162, -.02], [.168, .08], [.19, .2], [.218, .33], [.226, .42], [.205, .5], [.14, .555], [.07, .575], [0, .58]];
  const chest = mk(latheG(torsoPts, 24), topM, 0, 0, 0, upper); chest.scale.z = .66;
  // outfit layers
  const T = ch.top;
  if (T === 'vest' || has('pouches')) {
    const v = acc(latheG([[0, .1], [.168, .1], [.195, .22], [.208, .33], [.205, .44], [.13, .5], [0, .5]], 22), accM, 0, 0, 0, upper); v.scale.z = .72;
    for (const x of [-.09, -.03, .03, .09]) acc(new THREE.BoxGeometry(.05, .065, .035), accM, x, .2, .148, upper);
    for (const s of [-1, 1]) acc(new THREE.BoxGeometry(.035, .32, .012), darkM, s * .085, .33, .142, upper, -.1);
  }
  if (T === 'armor') {
    const p = acc(latheG([[0, .14], [.17, .14], [.205, .26], [.214, .38], [.19, .48], [0, .5]], 24), accM, 0, 0, 0, upper); p.scale.z = .74;
    acc(new THREE.BoxGeometry(.2, .012, .02), trimM, 0, .33, .16, upper); acc(new THREE.BoxGeometry(.012, .16, .02), trimM, 0, .25, .158, upper);
  }
  if (T === 'jacket' || T === 'hoodie' || T === 'coat' || T === 'racer') acc(new THREE.BoxGeometry(.012, .44, .012), tier >= 2 ? trimM : metalM, 0, .27, .133, upper);
  if (T === 'suit' || has('lapels')) {
    acc(new THREE.BoxGeometry(.1, .2, .01), std('#f4f4f4', .5), 0, .4, .128, upper);
    for (const s of [-1, 1]) acc(new THREE.BoxGeometry(.05, .22, .012), accM, s * .05, .38, .13, upper, 0, 0, s * .25);
  }
  if (T === 'suit' || has('tie')) acc(new THREE.BoxGeometry(.028, .17, .01), accM, 0, .36, .136, upper);
  if (T === 'hoodie') { acc(new THREE.BoxGeometry(.2, .1, .02), topM, 0, .16, .118, upper); for (const s of [-1, 1]) acc(new THREE.CylinderGeometry(.004, .004, .12, 5), std('#f2f2f2'), s * .035, .46, .13, upper); }
  if (T === 'coat' || has('cloak')) { const cm = has('cloak') ? std('#141020', .6, .1, { side: THREE.DoubleSide }) : topM.clone(); cm.side = THREE.DoubleSide; const c = acc(latheG([[.2, -.62], [.22, -.3], [.18, 0], [.165, .02]], 22), cm, 0, -.02, 0, upper); c.scale.z = .8; }
  if (T === 'ghillie' || has('fronds')) for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, y = Math.random() * .58, r = .16 + Math.random() * .05; const f = acc(new THREE.ConeGeometry(.025, .14 + Math.random() * .08, 4), Math.random() < .5 ? topM : accM, Math.cos(a) * r, y, Math.sin(a) * r * .7, upper, Math.PI + (Math.random() - .5), 0, (Math.random() - .5)); void f; }
  if (has('racestripe')) for (const s of [-1, 1]) acc(new THREE.BoxGeometry(.03, .5, .01), accM, s * .06, .27, .132, upper);
  if (has('scarf')) acc(new THREE.TorusGeometry(.085, .04, 8, 18), accM, 0, .53, .01, upper, Math.PI / 2.2);
  if (has('dogtags')) { acc(new THREE.TorusGeometry(.07, .004, 4, 16), metalM, 0, .5, .04, upper, Math.PI / 2.6); acc(new THREE.BoxGeometry(.025, .04, .005), metalM, 0, .42, .125, upper); }
  if (has('medals')) for (let i = 0; i < 3; i++) acc(new THREE.CylinderGeometry(.018, .018, .006, 12), std(['#ffd24a', '#c8d0d8', '#e74c3c'][i], .3, .8), -.08 + i * .045, .42, .14, upper, Math.PI / 2);
  if (has('whistle')) { acc(new THREE.TorusGeometry(.07, .004, 4, 16), std('#e74c3c'), 0, .5, .04, upper, Math.PI / 2.6); acc(new THREE.CylinderGeometry(.012, .012, .04, 8), metalM, 0, .4, .13, upper, 0, 0, Math.PI / 2); }
  if (has('neckphones')) { acc(new THREE.TorusGeometry(.085, .012, 6, 18, Math.PI), darkM, 0, .55, .02, upper, Math.PI / 2.4); for (const s of [-1, 1]) acc(new THREE.CylinderGeometry(.035, .035, .03, 14), accM, s * .085, .54, .05, upper, 0, 0, Math.PI / 2); }
  if (has('crystals')) for (let i = 0; i < 7; i++) acc(new THREE.OctahedronGeometry(.03 + Math.random() * .035), new THREE.MeshPhysicalMaterial({ color: '#bfe8ff', emissive: '#3dd0ff', emissiveIntensity: .5, roughness: .1, transmission: 0, transparent: true, opacity: .9 }), (Math.random() - .5) * .3, .45 + Math.random() * .12, -.05 + (Math.random() - .5) * .12, upper, Math.random(), Math.random(), Math.random());
  // glowing seam lines for glow outfits
  if (glowy) { for (const y of [.12, .3]) acc(new THREE.TorusGeometry(.185, .006, 4, 30), trimM, 0, y, 0, upper, Math.PI / 2).scale.y = .68; acc(new THREE.TorusGeometry(.16, .006, 4, 30), trimM, 0, .07, 0, spine, Math.PI / 2).scale.y = .72; }
  // ---------------- back gear ----------------
  const back = (geo, mat, x, y, z, rx, ry, rz) => acc(geo, mat, x, y, z - .02, upper, rx, ry, rz);
  if (has('pack')) { back(sph(.13, 1, 1.2, .55, 14), std(shadeHex(ch.tc, -.3), .85), 0, .3, -.15); back(new THREE.BoxGeometry(.16, .04, .06), darkM, 0, .16, -.17); }
  if (has('hiker')) { back(sph(.14, .95, 1.5, .6, 14), std('#c8502a', .8), 0, .3, -.16); back(new THREE.CylinderGeometry(.05, .05, .3, 12), std('#3a6a4a', .9), 0, .54, -.16, 0, 0, Math.PI / 2); }
  if (has('sling') || has('messenger')) { acc(new THREE.BoxGeometry(.03, .6, .01), darkM, 0, .3, .135, upper, 0, 0, .7); acc(new THREE.BoxGeometry(.2, .15, .06), std(has('messenger') ? '#2a2d33' : '#6a4a2a', .8), .14, .06, .05, upper, 0, .4, 0); }
  if (has('skateboard')) { const b = back(new THREE.BoxGeometry(.18, .62, .02), std('#e0482a', .5), 0, .26, -.15, 0, 0, .2); void b; for (const y of [.08, .44]) back(new THREE.BoxGeometry(.12, .02, .04), metalM, Math.sin(.2) * (y - .26), y, -.17, 0, 0, .2); }
  if (has('axe')) { back(new THREE.CylinderGeometry(.015, .015, .62, 8), std('#7a5230', .8), .05, .28, -.12, 0, 0, -.5); back(new THREE.BoxGeometry(.13, .09, .015), metalM, .17, .5, -.12, 0, 0, -.5); }
  if (has('katana') || has('machete')) { const L = has('katana') ? .78 : .45; back(new THREE.BoxGeometry(.025, L, .012), std('#d8dde5', .15, 1), -.02, .25, -.13, 0, 0, .55); back(new THREE.CylinderGeometry(.016, .016, .16, 8), std(has('katana') ? '#ff3d7f' : '#2a2018', .6), .14, .57, -.13, 0, 0, .55); }
  if (has('canteen')) acc(new THREE.CylinderGeometry(.045, .045, .11, 14), std('#5a6a3a', .7), .15, .03, .05, spine);
  if (has('toolbelt')) { for (const x of [-.12, .12]) acc(new THREE.BoxGeometry(.07, .09, .05), std('#8a5a2a', .8), x, .06, .11, spine); }
  if (has('wrench')) acc(new THREE.BoxGeometry(.02, .2, .01), metalM, .15, .03, .12, spine, 0, 0, .2);
  if (has('tail')) { const t = acc(latheG([[0, 0], [.05, .06], [.08, .2], [.06, .36], [0, .42]], 12), std('#e6f4ff', .6), 0, .04, -.14, spine, -2.1); fxList.push(dt => { t.rotation.z = Math.sin(performance.now() / 300) * .25; }); acc(sph(.05, 1, 1, 1, 10), std('#3dd0ff', .4, 0, { emissive: '#3dd0ff', emissiveIntensity: .6 }), 0, -.29, -.36, spine); }
  // shoulders
  if (has('epaulettes') || has('shoulderplates')) for (const s of [-1, 1]) { const e = acc(sph(.1, 1.15, .55, 1, 16), has('epaulettes') ? metalM : accM, s * .22, .5, 0, upper, 0, 0, -s * .25); if (has('epaulettes')) for (let i = 0; i < 5; i++) acc(new THREE.CylinderGeometry(.006, .006, .07, 4), metalM, s * (.16 + i * .026), .45, .06, upper); void e; }
  // cape (animated)
  if (has('cape') || has('cloak')) {
    const cg = new THREE.PlaneGeometry(.42, has('cloak') ? .95 : .82, 6, 10); cg.translate(0, -(has('cloak') ? .95 : .82) / 2, 0);
    const capeCol = ch.id === 'aurora' ? '#06243a' : ch.id === 'phantom' ? '#141020' : ch.tc2;
    const cm = std(capeCol, .55, .1, { side: THREE.DoubleSide, emissive: glowy ? ch.tc2 : '#000', emissiveIntensity: glowy ? .15 : 0 });
    if (ch.id === 'aurora') { cm.map = clothTex('#06243a', '#3dffb5', 'gradient', 4); cm.color.set('#fff'); }
    const cape = new THREE.Mesh(cg, cm); cape.position.set(0, .54, -.16); cape.castShadow = true; upper.add(cape);
    const base = cg.attributes.position.array.slice();
    fxList.push((dt, sp) => { const p = cg.attributes.position.array, t = performance.now() / 1000; for (let i = 0; i < p.length; i += 3) { const d = -base[i + 1]; p[i + 2] = base[i + 2] - d * d * (.25 + Math.min(1, (sp || 0) / 6) * .55) - Math.sin(t * 2.4 + d * 4 + base[i] * 3) * .025 * d; } cg.attributes.position.needsUpdate = true; });
  }
  // ---------------- neck + head (blank stylized face) ----------------
  mk(limbG(.058, .062, .12, 12), skin, 0, .62, 0, upper);
  const head = new THREE.Group(); head.position.y = .7; upper.add(head);
  const hd = mk(sph(.118, .9, 1.08, 1.0, 22), skin, 0, 0, 0, head, true, true);
  acc(sph(.06, 1, .7, .9, 12), skin, 0, -.07, .035, head); // jaw
  for (const s of [-1, 1]) acc(sph(.024, .5, 1, .8, 8), skin, s * .105, 0, 0, head); // ears
  // face treatments (no facial features — visors / masks / eyes glow)
  if (has('mask')) acc(sph(.121, .93, .55, 1.03, 18), std('#15161b', .45, .3), 0, -.048, .004, head);
  if (has('wrap')) acc(sph(.121, .92, .45, 1.03, 18), std('#3a3a2a', .9), 0, -.05, .004, head);
  if (has('shades') || has('visor')) acc(new THREE.SphereGeometry(.121, 22, 8, Math.PI * .22, Math.PI * .56, Math.PI * .4, Math.PI * .13), has('visor') ? new THREE.MeshBasicMaterial({ color: ch.tc2 }) : visorM, 0, 0, 0, head).scale.set(.93, 1.08, 1.03);
  if (has('goggles') || has('nvg')) { acc(new THREE.TorusGeometry(.12, .012, 6, 26), darkM, 0, .06, 0, head, Math.PI / 2); for (const s of [-1, 1]) acc(new THREE.CylinderGeometry(.03, .032, .035, 14), has('nvg') ? darkM : visorM, s * .042, .065, .112, head, Math.PI / 2); if (has('nvg')) for (const s of [-1, 1]) acc(new THREE.CircleGeometry(.022, 12), new THREE.MeshBasicMaterial({ color: '#4dff6a' }), s * .042, .065, .131, head); }
  if (has('eyes') || (has('mask') && tier >= 2)) for (const s of [-1, 1]) acc(new THREE.BoxGeometry(.035, .009, .01), new THREE.MeshBasicMaterial({ color: ch.tc2 }), s * .038, .02, .118, head, 0, s * .25);
  if (has('helmet')) { acc(new THREE.SphereGeometry(.135, 22, 12, 0, Math.PI * 2, 0, Math.PI * .58), accM, 0, .005, -.005, head).scale.set(.95, 1.05, 1.05); acc(new THREE.SphereGeometry(.124, 22, 8, Math.PI * .22, Math.PI * .56, Math.PI * .36, Math.PI * .2), new THREE.MeshBasicMaterial({ color: ch.tc2 }), 0, 0, 0, head).scale.set(.95, 1.08, 1.05); }
  // hair / hoods
  const hs = ch.hair, hooded = has('hood') || has('furhood') || has('elfhood') || has('cloak');
  if (hooded) {
    const hm = has('cloak') ? std('#141020', .7) : has('elfhood') ? std('#1f7a3a', .7) : topM;
    acc(new THREE.SphereGeometry(.15, 20, 12, 0, Math.PI * 2, 0, Math.PI * .62), hm, 0, .015, -.015, head, -.25).scale.set(.98, 1.05, 1.08);
    if (has('furhood')) acc(new THREE.TorusGeometry(.12, .035, 8, 22), std('#f2ece0', 1), 0, -.01, .045, head, -.25);
    if (has('elfhood')) acc(new THREE.ConeGeometry(.08, .3, 14), std('#1f7a3a', .7), 0, .12, -.18, head, -1.3);
  } else if (hs !== 'bald' && !has('helmet')) {
    const cap = mk(new THREE.SphereGeometry(hs === 'buzz' ? .122 : .127, 22, 12, 0, Math.PI * 2, 0, Math.PI * .5), hairM, 0, .012, -.01, head, true, true); cap.rotation.x = -.3; cap.scale.set(.95, 1.1, 1.06);
    if (hs === 'mohawk') { cap.material = std(shadeHex(ch.hc, -.55), .8); mk(latheG([[0, 0], [.03, .02], [.02, .1], [0, .12]], 8), hairM, 0, .1, -.01, head, true, true).scale.set(.5, 1, 2.2); }
    if (hs === 'long') mk(limbG(.1, .09, .26, 14), hairM, 0, .06, -.06, head, true, true).scale.z = .55;
    if (hs === 'pony') mk(limbG(.035, .018, .24, 10), hairM, 0, .03, -.12, head, true, true).rotation.x = .55;
    if (hs === 'bun') mk(sph(.055, 1, 1, 1, 12), hairM, 0, .11, -.09, head, true, true);
    if (hs === 'curly') for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; mk(sph(.038, 1, 1, 1, 8), hairM, Math.cos(a) * .1, .075 + Math.sin(i * 1.7) * .02, Math.sin(a) * .09 - .01, head, true, true); }
    if (hs === 'afro') mk(sph(.165, 1, .92, 1, 18), hairM, 0, .065, -.03, head, true, true);
    if (hs === 'side') mk(sph(.07, 1.6, .45, 1.2, 12), hairM, -.035, .11, .055, head, true, true).rotation.z = .3;
  }
  if (has('foxears')) for (const s of [-1, 1]) { acc(new THREE.ConeGeometry(.045, .12, 4), std('#e6f4ff', .6), s * .07, .14, -.01, head, 0, 0, -s * .3); acc(new THREE.ConeGeometry(.025, .08, 4), std('#3dd0ff', .4, 0, { emissive: '#3dd0ff', emissiveIntensity: .4 }), s * .07, .135, .006, head, 0, 0, -s * .3); }
  if (has('sweatband')) acc(new THREE.TorusGeometry(.115, .014, 6, 24), accM, 0, .05, 0, head, Math.PI / 2);
  if (has('earring')) acc(sph(.012, 1, 1, 1, 6), metalM, .105, -.04, 0, head);
  const hatG = new THREE.Group(); head.add(hatG); buildHat(look.h || 'none', hatG);
  // ---------------- arms (IK keeps hands on the rifle) ----------------
  const arms = [];
  const sleeveSkin = T === 'tee';
  for (const s of [-1, 1]) {
    const S = new THREE.Group(); S.position.set(s * .24, .46, 0); upper.add(S);
    mk(sph(.088, 1, 1, 1, 14), topM, 0, 0, 0, S);
    mk(limbG(.08, .066, .3), topM, 0, 0, 0, S);
    if (has('flamesleeves')) acc(limbG(.071, .058, .2), std('#ff6a1a', .4, 0, { emissive: '#ff4a00', emissiveIntensity: .7 }), 0, -.1, 0, S);
    const E = new THREE.Group(); E.position.y = -.29; S.add(E);
    mk(limbG(.066, .054, .28), sleeveSkin ? skin : topM, 0, .025, 0, E);
    if (T === 'armor' || has('shoulderplates')) acc(limbG(.062, .052, .16), accM, 0, -.08, 0, E);
    if (!sleeveSkin) acc(new THREE.TorusGeometry(.056, .011, 6, 16), glowy ? trimM : accM, 0, -.235, 0, E, Math.PI / 2);
    mk(sph(.054, .85, 1.15, .65, 12), gloveM, 0, -.3, .005, E); acc(sph(.02, 1, 1.6, 1, 8), gloveM, s * -.035, -.285, .03, E);
    arms.push({ S, E, s });
  }
  // ---------------- rifle ----------------
  const rifle = buildRifle3P(gun); rifle.position.set(.06, .34, .22); upper.add(rifle); if (opts.showcase) rifle.visible = false;
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); gl.scale.set(1.1, 1.1, 1); gl.position.set(0, .09, .2); gl.visible = false; rifle.add(gl);
  // ---------------- aura particles for rare outfits ----------------
  const auraCol = AURA[ch.id] || (tier >= 3 ? ch.tc2 : null);
  if (auraCol && opts.aura !== false) {
    const n = tier >= 4 ? 46 : 28, pos = new Float32Array(n * 3), seed = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { seed[i * 3] = Math.random() * 6.28; seed[i * 3 + 1] = Math.random(); seed[i * 3 + 2] = .25 + Math.random() * .25; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: auraCol, size: ch.id === 'blaze' ? .07 : .045, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending, map: glowTex(auraCol) }));
    pts.frustumCulled = false; body.add(pts);
    const rise = ch.id === 'blaze' ? 1.4 : ch.id === 'warden' || ch.id === 'fox' ? -.35 : .45;
    fxList.push(dt => { const t = performance.now() / 1000; for (let i = 0; i < n; i++) { const a = seed[i * 3] + t * (tier >= 4 ? .9 : .5), f = (seed[i * 3 + 1] + t * rise * .25) % 1, ff = f < 0 ? f + 1 : f, r = seed[i * 3 + 2] * (1 - ff * .3); pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = .15 + ff * 1.85; pos[i * 3 + 2] = Math.sin(a) * r; } pg.attributes.position.needsUpdate = true; });
    if (ch.id === 'aurora' || has('orbs')) { const orbs = []; for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(sph(.035, 1, 1, 1, 10), new THREE.MeshBasicMaterial({ color: '#3dffb5' })); body.add(o); orbs.push(o); } fxList.push(() => { const t = performance.now() / 1000; orbs.forEach((o, i) => { const a = t * 1.3 + i * 2.09; o.position.set(Math.cos(a) * .42, 1.35 + Math.sin(t * 2 + i) * .12, Math.sin(a) * .42); }); }); }
  }
  // pulsing trims
  if (glowy || tier >= 3) fxList.push(() => { const k = .75 + Math.sin(performance.now() / 260) * .25; trimM.color.set(ch.tc2).multiplyScalar(k + .25); });
  // merge static meshes per bone (big draw-call saving)
  for (const grp of [hips, spine, upper, head, ...legs.flatMap(l => [l.L, l.K]), ...arms.flatMap(a => [a.S, a.E])]) mergeChildren(grp);
  if (opts.name) { const t = nameTag(opts.name, opts.tagCol || '#fff'); g.add(t); g.userData.tag = t; }
  g.userData = Object.assign(g.userData, { showcase: !!opts.showcase, parts: [], legs, arms, head, hd, hatG, upper, spine, hips, body, rifle, glint: gl, phase: Math.random() * 6, dying: 0, px: 0, pz: 0, stepD: 0, look, idleT: Math.random() * 10, headScale: 1, fx: fxList });
  g.traverse(n => { if (n.isMesh && n.userData.pid !== undefined && n.userData.hit) g.userData.parts.push(n); });
  if (opts.scene !== false) { (opts.parent || scene).add(g); people.add(g); }
  poseArms(g, 0);
  return g;
}
// merge direct child meshes that share a material (and hit flags) into one mesh
function mergeChildren(grp) {
  const buckets = new Map();
  for (const c of grp.children.slice()) {
    if (!c.isMesh || c.children.length || !c.geometry.attributes.position) continue;
    const hit = c.userData.pid !== undefined && c.userData.pid !== null || c.userData.head;
    const key = c.material.uuid + '|' + (c.userData.pid !== undefined ? 'h' : 'n') + (c.userData.head ? 'H' : '');
    if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(c); void hit;
  }
  for (const list of buckets.values()) {
    const isHit = list[0].userData.pid !== undefined;
    if (list.length < 2) { if (isHit) list[0].userData.hit = true; continue; }
    let total = 0; const geos = list.map(m => { m.updateMatrix(); const gg = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); gg.applyMatrix4(m.matrix); if (!gg.attributes.uv) gg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * 2), 2)); if (!gg.attributes.normal) gg.computeVertexNormals(); total += gg.attributes.position.count; return gg; });
    const P = new Float32Array(total * 3), Nn = new Float32Array(total * 3), U = new Float32Array(total * 2); let o = 0;
    for (const gg of geos) { P.set(gg.attributes.position.array, o * 3); Nn.set(gg.attributes.normal.array, o * 3); U.set(gg.attributes.uv.array, o * 2); o += gg.attributes.position.count; gg.dispose(); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(P, 3)); mg.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); mg.setAttribute('uv', new THREE.BufferAttribute(U, 2)); mg.computeBoundingSphere();
    const m = new THREE.Mesh(mg, list[0].material); m.castShadow = true; m.receiveShadow = true; m.userData = Object.assign({}, list[0].userData, { hit: isHit });
    for (const c of list) { grp.remove(c); c.geometry.dispose(); }
    grp.add(m);
  }
}
