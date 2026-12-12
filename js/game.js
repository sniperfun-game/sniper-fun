// Gameplay: input, movement, shooting, actors, bots, rounds, events, spectating, HUD
'use strict';
// ---------- state ----------
let state = 'menu', MATCH = null, MYID = 'me', T = 0, EVS = [];
const ACT = new Map();
const hasEv = k => EVS.includes(k);
const P = { x: 0, z: -50, y: 0, vx: 0, vz: 0, vy: 0, yaw: Math.PI, pitch: 0, alive: true, ground: true, lean: 0, stam: 1, stamWait: 0, sprint: false, slideT: 0, slideCd: 0, dip: 0 };
const BOLT = 1.25, ROUND_T = 120, REVEAL_T = 75; let roundClock = 0, pingT = 0; let boltT = 0, boltMax = BOLT, dblShot = 0, lastScopedT = -9, aimHeld = false, rmbHeld = false, ads = 0, wasScoped = false, recoil = 0, breath = 1, eyeH = 1.62;
let keys = {}, locked = false, leanLatch = 0, stepAcc = 0, countT = 0, lastBeep = 0, streak = 0, killerPos = null, between = 0, carryK = 0, sprK = 0, slK = 0, rollK = 0, specId = null, specFirst = false, specT = 0, fovK = 0, deathT = 0;
const ray = new THREE.Raycaster();
const keyDown = a => !!keys[KB(a)];
const isTeamMode = () => MATCH && MATCH.teamMode;
const meAct = () => ACT.get(MYID);
const enemyOf = (a, b) => a && b && a !== b && (!isTeamMode() || a.team !== b.team);

// ---------- HUD helpers ----------
function banner(t, c) { $('banner').textContent = t; $('banner').style.color = c || '#fff'; }
let subT = 0; function sub2(t, c, dur) { $('sub2').textContent = t; $('sub2').style.color = c || '#ffd24a'; subT = dur || 1.8; }
function popCount(t) { const c = $('count'); c.textContent = t; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); c.classList.toggle('go', t === 'GO'); }
let kcT = 0, SLOWMO = 0;
function killConfirm(name, hs, n) {
  const k = $('kc'); k.innerHTML = `<div class="kcX">${hs ? ic('target', 46) : ic('skull', 46)}</div><div class="kcT"><small>${hs ? 'HEADSHOT' : n >= 2 ? (['', '', 'DOUBLE KILL', 'TRIPLE KILL', 'QUAD KILL'][n] || 'UNSTOPPABLE') : 'ELIMINATED'}</small>${esc(name)}</div>`;
  k.className = hs ? 'on hs' : 'on'; void k.offsetWidth; clearTimeout(kcT); kcT = setTimeout(() => k.className = '', 1500);
  const f = $('kflash'); if (!SET.reduceFlash) { f.className = hs ? 'hs' : ''; void f.offsetWidth; f.classList.add('on'); }
  const h = $('hm'); h.classList.remove('kill'); void h.offsetWidth; h.classList.add('kill'); setTimeout(() => h.classList.remove('kill'), 450);
}
function flashHit() { if (SET.reduceFlash) return; $('hit').style.opacity = 1; setTimeout(() => $('hit').style.opacity = 0, 500); }
function hitMarker(head) { const h = $('hm'); h.style.setProperty('--c', head ? '#ffd24a' : '#fff'); h.style.transition = 'none'; h.style.opacity = 1; h.style.transform = 'scale(1.3)'; requestAnimationFrame(() => { h.style.transition = 'opacity .35s,transform .2s'; h.style.opacity = 0; h.style.transform = 'scale(1)'; }); }
function feed(k, v, hs, kc, vc, extra) { const d = document.createElement('div'); d.innerHTML = `<b style="color:${kc}">${esc(k)}</b> <span class="kfi">${hs ? '◎ HEADSHOT' : '⌖'}${extra ? ' · ' + extra : ''}</span> <b style="color:${vc}">${esc(v)}</b>`; $('kf').prepend(d); setTimeout(() => d.remove(), 5500); while ($('kf').children.length > 5) $('kf').lastChild.remove(); }
const PCOL = ['#3d8bff', '#e74c3c', '#2ecc71', '#f1c40f', '#9b59b6', '#1abc9c', '#e67e22', '#ecf0f1'], TCOL = ['#3d8bff', '#e74c3c'], TNAME = ['BLUE', 'RED'];
function colOf(a) { if (!a) return '#fff'; if (isTeamMode()) return TCOL[a.team]; return a.col || '#fff'; }
const scoreKey = a => isTeamMode() ? 'T' + a.team : a.id;
function scoreLabel(k) { if (k[0] === 'T' && isTeamMode()) return TNAME[+k[1]]; const a = ACT.get(k); return a ? (a.id === MYID ? 'YOU' : a.name) : '?'; }
function scoreCol(k) { if (k[0] === 'T' && isTeamMode()) return TCOL[+k[1]]; return colOf(ACT.get(k)); }
function renderHud() {
  if (!MATCH) return;
  const sc = MATCH.scores; $('score').innerHTML = Object.keys(sc).map(k => `<span style="color:${scoreCol(k)}">${esc(scoreLabel(k))} ${sc[k]}</span>`).join('<i class="sep"></i>');
  { const al = [...ACT.values()].filter(a => a.alive), myT = meAct() ? scoreKey(meAct()) : null, foes = al.filter(a => scoreKey(a) !== myT).length;
    $('ft').innerHTML = `Last one standing wins the round · First to ${MATCH.first} wins${MATCH.ranked ? ' · RANKED' : ''}${foes ? `<span class="alive">${foes} enem${foes === 1 ? 'y' : 'ies'} left</span>` : ''}`; }
  const rows = [...ACT.values()].map(a => [a, MATCH.kills[a.id] || 0]).sort((x, y) => y[1] - x[1]);
  $('lb').innerHTML = '<b>Eliminations</b>' + rows.map(([a, k]) => `<div style="opacity:${a.alive ? 1 : .45}"><span style="color:${colOf(a)}">■</span> ${esc(a.id === MYID ? (a.name + ' (you)') : a.name)} — ${k}</div>`).join('');
  $('evts').innerHTML = EVS.map(e => `<div class="evb"><span>${EVENTS[e].ic}</span>${EVENTS[e].n}</div>`).join('');
}

// ---------- actors ----------
function addActor(o) {
  const a = Object.assign({ x: 0, z: 0, y: 0, yaw: 0, pitch: 0, lean: 0, alive: true, team: 0, flags: 0, tx: 0, tz: 0, ty: 0, tyaw: 0, tpitch: 0, sp: 0 }, o);
  if (a.id !== MYID) { a.mesh = buildPerson(a.look || { c: 'ray', h: 'none', g: 'field' }, a.id, { name: a.name, tagCol: '#fff' }); }
  ACT.set(a.id, a); return a;
}
function clearActors() { for (const a of ACT.values()) if (a.mesh) removePerson(a.mesh); ACT.clear(); }
function refreshTags() {
  const me = meAct();
  for (const a of ACT.values()) {
    if (!a.mesh || !a.mesh.userData.tag) continue; const mate = isTeamMode() && me && a.team === me.team;
    const tag = a.mesh.userData.tag; const want = mate ? '#7fe08a' : (isTeamMode() ? TCOL[a.team] : '#fff');
    if (tag.userData.col !== want) { const nt = nameTag(a.name, want); a.mesh.remove(tag); a.mesh.add(nt); nt.userData.col = want; a.mesh.userData.tag = nt; }
  }
}
function updTags() {
  const me = meAct();
  for (const a of ACT.values()) {
    if (!a.mesh || !a.mesh.userData.tag) continue; const mate = isTeamMode() && me && a.team === me.team;
    if (!mate && a.alive && (T - (a.losT || 0) > .2)) { a.losT = T + Math.random() * .1; const c = cam.position; a.tagSeen = segHit(c.x, c.y, c.z, a.x, (a.y || 0) + 1.7, a.z, .1) > 1; }
    a.mesh.userData.tag.visible = a.alive && SET.tags && (mate || (!MATCH.hideTags && a.tagSeen !== false) || (!P.alive && specId)) && !(specFirst && specId === a.id);
    const hs = a.mesh.userData.headScale || 1; a.mesh.userData.tag.position.y = 2.25 + (hs - 1) * .25;
  }
}
function applyBodyScale(a) { if (!a.mesh) return; const s = hasEv('tiny') ? .62 : 1; a.mesh.scale.setScalar(s); setHeadScale(a.mesh, hasEv('bighead') ? 2.3 : 1); }

// ---------- events ----------
function applyEvents(list) {
  EVS = (list || []).filter(e => EVENTS[e]);
  const fog = hasEv('fog'), night = hasEv('night');
  scene.fog.near = fog ? 6 : night ? 14 : 90; scene.fog.far = fog ? 46 : night ? 95 : 260;
  scene.fog.color.set(night ? '#05070d' : baseFog); scene.background = new THREE.Color(night ? '#05070d' : baseFog);
  if (MP) { hemi.intensity = MP.hi * (night ? .18 : 1); sun.intensity = MP.si * (night ? .08 : 1); }
  skyU.top.value.set(night ? '#02030a' : MP ? MP.top : '#000'); skyU.bot.value.set(night ? '#0a0e1c' : MP ? MP.bot : '#000');
  skyU.disco.value = hasEv('disco') ? 1 : 0;
  cv.style.filter = hasEv('invert') ? 'invert(1) hue-rotate(180deg)' : '';
  for (const a of ACT.values()) applyBodyScale(a);
  applyGfx(); renderHud();
}

// ---------- input ----------
function lock() { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
async function goFullscreen() {
  if (!SET.keyLock) return; try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { }
  // Keyboard Lock (Chrome / Chromebook, fullscreen only) captures Ctrl+W and friends so they can't close the tab mid-match
  try { if (navigator.keyboard && navigator.keyboard.lock) await navigator.keyboard.lock(); } catch (e) { }
}
function exitFullscreen() { try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch (e) { } try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { } }
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === cv;
  if (!locked) { aimHeld = false; rmbHeld = false; keys = {}; if (inMatch()) showPause(); }
});
const inMatch = () => ['play', 'between', 'count'].includes(state);
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { keys = {}; });
cv.addEventListener('mousedown', e => {
  if (!locked) return;
  if (e.button === 2) { rmbHeld = true; }
  if (e.button === 0) { if (state === 'play' && P.alive && boltT <= 0) fire(); else if (!P.alive) specNext(); }
});
addEventListener('mouseup', e => { if (e.button === 2) rmbHeld = false; });
addEventListener('mousemove', e => {
  if (!locked || !P.alive) return; const scoped = ads > .9;
  const k = .0022 * SET.sens * (scoped ? SET.scopeSens * .55 : 1);
  P.yaw -= e.movementX * k; P.pitch = clamp(P.pitch - e.movementY * k * (SET.invertY ? -1 : 1), -1.45, 1.45);
});
addEventListener('keydown', e => {
  // block browser shortcuts that kicked people out (Ctrl+D bookmark, Tab focus, Space scroll...)
  if (inMatch() || state === 'over') { if (e.ctrlKey || e.metaKey || e.altKey || e.code === 'Tab' || e.code === 'Space' || e.code === 'F1' || e.code === 'F3' || e.code === 'F7') e.preventDefault(); }
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  keys[e.code] = true;
  if (!inMatch()) return;
  if (e.repeat) return;
  const c = e.code;
  if (c === KB('help')) toggleCtrls();
  if (!locked) return;
  if (c === KB('scope') && P.alive && SET.scopeMode === 'toggle') aimHeld = !aimHeld;
  if (c === KB('leanR')) leanLatch = leanLatch === 1 ? 0 : 1; else if (c === KB('leanL')) leanLatch = leanLatch === -1 ? 0 : -1; else if (c === KB('fwd')) leanLatch = 0;
  if (c === KB('sprint') && SET.sprintMode === 'toggle') { if (P.sprint) P.sprint = false; else if (P.stam > .15 || hasEv('stamina')) P.sprint = true; }
  if (c === KB('slide')) trySlide();
  if (c === KB('jump') && state === 'play' && P.alive && P.ground && ads < .92) { P.vy = (hasEv('bouncy') ? 9.6 : 5.6); P.ground = false; if (P.slideT > 0) { P.slideT = 0; } sfx('jump'); }
  if (c === KB('tags')) { SET.tags = !SET.tags; saveSet(); sub2('Name tags ' + (SET.tags ? 'on' : 'off'), '#cfd6df', 1.2); }
  if (c === KB('spec') && !P.alive) { specFirst = !specFirst; }
  if (!P.alive && (c === 'ArrowRight' || c === 'ArrowLeft')) specNext(c === 'ArrowLeft' ? -1 : 1);
});
addEventListener('keyup', e => { keys[e.code] = false; });
cv.addEventListener('click', () => { if (inMatch() && !locked && $('pause').style.display === 'none' && !$('setOv').classList.contains('on')) lock(); });
addEventListener('beforeunload', e => { if (inMatch() || (typeof N !== 'undefined' && N.ref)) { e.preventDefault(); e.returnValue = ''; } });
function trySlide() { if (state === 'play' && P.alive && P.ground && P.slideCd <= 0 && P.slideT <= 0 && ads < .5) { const sp = Math.hypot(P.vx, P.vz); if (sp < 3.6) return; P.slideT = .85; P.slideCd = 1.1; const k = 12.5 / sp; P.vx *= k; P.vz *= k; P.sprint = false; sfx('slide'); } }

// ---------- shooting ----------
function spread() {
  const sp = Math.hypot(P.vx, P.vz), mv = sp > .8;
  if (hasEv('noscope')) return (mv ? .008 : .002) + (P.ground ? 0 : .02);
  if (ads > .92 || T - lastScopedT < .3) return (mv ? .012 : 0) + (P.ground ? 0 : .05);
  return .045 + (mv ? .035 : 0) + (P.sprint ? .05 : 0) + (P.slideT > 0 ? .08 : 0) + (P.ground ? 0 : .1);
}
function eyePos() { return new THREE.Vector3(P.x + Math.cos(P.yaw) * P.lean * .5, P.y + eyeH * (hasEv('tiny') ? .62 : 1) - Math.abs(P.lean) * .06, P.z - Math.sin(P.yaw) * P.lean * .5); }
const fxs = [];
function tracer(a, b, col, gunId) {
  const g = new THREE.BufferGeometry().setFromPoints([a, b]); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .9 })); scene.add(l); fxs.push({ o: l, t: .3, T: .3, k: 'fade' });
  const gg = gunId ? gunById(gunId) : null, ri = gg ? RORD.indexOf(gg.r) : 0; if (ri < 2) return;
  // glowing energy beam for Epic+ snipers
  const d = b.clone().sub(a), L = d.length(); const w = ri >= 4 ? .06 : ri >= 3 ? .045 : .03;
  for (const [ww, op] of [[w, .9], [w * 3.5, .25]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(ww, ww, L, 6, 1, true), new THREE.MeshBasicMaterial({ color: ri >= 4 ? '#ffffff' : col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); scene.add(m); fxs.push({ o: m, t: ri >= 3 ? .6 : .4, T: ri >= 3 ? .6 : .4, k: 'fade', hue: ri >= 4 });
  }
  // impact burst
  puff(b, col, ri >= 4 ? 60 : ri >= 3 ? 40 : 22, ri >= 3 ? 6 : 4); const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(col), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); f.position.copy(b); f.scale.set(2.2, 2.2, 1); scene.add(f); fxs.push({ o: f, t: .3, T: .3, k: 'fade' });
  if (ri >= 4) for (let i = 0; i < 6; i++) { const r = Math.random(); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('#ffffff'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.material.color.setHSL(r, 1, .6); sp.position.copy(a).addScaledVector(d, Math.random()); sp.scale.set(.5, .5, 1); scene.add(sp); fxs.push({ o: sp, t: .7, T: .7, k: 'fade' }); }
}
function puff(p, col, n, spd) { if (!SET.particles) n = Math.ceil(n / 3); const pos = new Float32Array(n * 3), v = []; for (let i = 0; i < n; i++) { pos.set([p.x, p.y, p.z], i * 3); v.push((Math.random() - .5) * spd, Math.random() * spd * .9, (Math.random() - .5) * spd); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size: .12, transparent: true, depthWrite: false })); scene.add(o); fxs.push({ o, v, t: .7, T: .7, k: 'puff' }); }
function farFlash(p) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.copy(p); s.scale.set(1.2, 1.2, 1); scene.add(s); fxs.push({ o: s, t: .08, T: .08, k: 'fade' }); }
function explode(p) { puff(p, '#ff9a3a', 34, 7); puff(p, '#555555', 20, 3); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.copy(p); s.scale.set(5, 5, 1); scene.add(s); fxs.push({ o: s, t: .25, T: .25, k: 'fade' }); sfx('boom'); }
function updFx(dt) { for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.t -= dt; const a = Math.max(0, f.t / f.T); f.o.material.opacity = a * (f.op || .95); if (f.hue) f.o.material.color.setHSL((T * 2 + i * .1) % 1, 1, .6); if (f.k === 'puff') { const p = f.o.geometry.attributes.position; for (let j = 0; j < f.v.length / 3; j++) { f.v[j * 3 + 1] -= 5 * dt; p.array[j * 3] += f.v[j * 3] * dt; p.array[j * 3 + 1] += f.v[j * 3 + 1] * dt; p.array[j * 3 + 2] += f.v[j * 3 + 2] * dt; } p.needsUpdate = true; } if (f.t <= 0) { scene.remove(f.o); if (f.o.geometry) f.o.geometry.dispose(); f.o.material.dispose(); fxs.splice(i, 1); } } }
function targetParts() { const me = meAct(), out = []; for (const a of ACT.values()) if (a.id !== MYID && a.alive && a.mesh && enemyOf(me, a)) out.push(...a.mesh.userData.parts); return out; }
function nearEnemy(p, r) { const me = meAct(); for (const a of ACT.values()) { if (a.id === MYID || !a.alive || !enemyOf(me, a)) continue; if (Math.hypot(a.x - p.x, (a.y + 1) - p.y, a.z - p.z) < r) return a.id; } return null; }
// cast a shot: cover boxes (same math the host uses), the ground, and enemy bodies
function castShot(o, dir, parts) {
  const far = 500; let best = { d: far, kind: 'none', point: o.clone().addScaledVector(dir, far) };
  const tb = segHit(o.x, o.y, o.z, o.x + dir.x * far, o.y + dir.y * far, o.z + dir.z * far, 0); if (tb <= 1) best = { d: tb * far, kind: 'cover' };
  if (dir.y < -1e-4) { const tg = -o.y / dir.y; if (tg < best.d) best = { d: tg, kind: 'ground' }; }
  ray.set(o, dir); ray.far = best.d; const hits = parts.length ? ray.intersectObjects(parts) : [];
  if (hits[0]) return { d: hits[0].distance, kind: 'body', point: hits[0].point, pid: hits[0].object.userData.pid, head: !!hits[0].object.userData.head };
  best.point = o.clone().addScaledVector(dir, best.d); return best;
}
function fire() {
  const sp = spread(), g = curGun(), tc = shotCol(g.id);
  if (hasEv('double') && !dblShot) { dblShot = 1; boltT = boltMax = .22; } else { dblShot = 0; boltT = boltMax = hasEv('rapid') ? .32 : BOLT; if (boltMax > 1) sfx('bolt'); }
  carryK = 0; recoil += ads > .9 ? .05 : .07; sfx('shot', 1); if (SET.shake) P.dip -= .01;
  flash.material.color.set(tc || '#ffffff'); flashL.color.set(tc || '#ffb050'); flash.visible = true; flash.material.rotation = Math.random() * 6; flashL.intensity = 4; setTimeout(() => { flash.visible = false; }, 50);
  cam.updateMatrixWorld(); const o = cam.getWorldPosition(new THREE.Vector3());
  const dir = new THREE.Vector3((Math.random() - .5) * 2 * sp, (Math.random() - .5) * 2 * sp, -1).normalize().applyQuaternion(cam.quaternion);
  const h = castShot(o, dir, targetParts());
  const from = flash.getWorldPosition(new THREE.Vector3());
  tracer(ads > .9 || carryK > .25 ? o.clone().addScaledVector(dir, 2).add(new THREE.Vector3(0, -.05, 0)) : from, h.point, tc || '#ffe9a8', g.id);
  let pid = h.pid || null, hs = !!h.head;
  if (h.kind === 'cover' || h.kind === 'ground') {
    puff(h.point, MAPK === 'snow' ? '#ffffff' : MP.gr[2], 14, 3); setTimeout(() => sfx('impact', .6), Math.min(400, h.d * 2));
    if (hasEv('explosive')) { explode(h.point); const t = nearEnemy(h.point, 2.6); if (t) { pid = t; hs = false; hitMarker(false); sfx('hit'); } }
  } else if (pid) { puff(h.point, '#ffd24a', 10, 2); hitMarker(hs); sfx(hs ? 'hs' : 'hit'); if (hasEv('hs') && !hs) { sub2('BODY SHOT — HEADSHOTS ONLY', '#cfd6df'); pid = null; } }
  if (pid && RORD.indexOf(g.r) >= 3) puff(h.point, tc || g.c, 40, 4);
  const flags = { slide: P.slideT > 0 || !P.ground, dist: 0 };
  if (pid) { const v = ACT.get(pid); if (v) flags.dist = Math.hypot(v.x - P.x, v.z - P.z); }
  if (MATCH.online) { netSend({ t: 'shot', k: g.id, a: from.toArray().map(v => +v.toFixed(2)), b: h.point.toArray().map(v => +v.toFixed(2)) }); if (pid) netSend({ t: 'hit', v: pid, hs, f: flags.slide ? 1 : 0 }); }
  else if (pid) localKill(MYID, pid, hs, flags);
}
function showShot(a, b, gunId, fromId) {
  const A = new THREE.Vector3().fromArray(a), Bv = new THREE.Vector3().fromArray(b); tracer(A, Bv, (gunId && shotCol(gunId)) || '#ff7050', gunId); farFlash(A);
  const eye = state === 'menu' ? cam.position : eyePos(), d = A.distanceTo(eye); sfx('shot', clamp(1.4 / (1 + d / 12), .08, .9));
  const line = new THREE.Line3(A, Bv), cp = new THREE.Vector3(); line.closestPointToPoint(eye, true, cp); if (cp.distanceTo(eye) < 3 && d > 4 && fromId !== MYID) sfx('whiz');
  puff(Bv, '#cfc6b0', 6, 2);
}

// ---------- kills, rewards, challenges ----------
const REW = { kill: [15, 60], hs: [25, 90], win: [100, 300], loss: [30, 100], round: [0, 20] };
function botMult() { return MATCH && !MATCH.online ? ({ Easy: .35, Normal: .5, Hard: .7, Insane: .9 }[MATCH.diff] || .5) : 1; }
function reward(kind) { const [c, x] = REW[kind]; const m = botMult(); giveCoins(c * m); addStat('xp', Math.round(x * m)); }
function challenge(id, n) {
  const d = PROF.daily, list = dailyFor(dayIndex(srvNow())); if (d.d !== dayIndex(srvNow())) { d.d = dayIndex(srvNow()); d.p = [0, 0, 0]; d.c = [0, 0, 0]; }
  list.forEach((c, i) => { if (c.id === id && !d.c[i]) { d.p[i] = Math.min(c.n, (d.p[i] || 0) + n); if (d.p[i] >= c.n) { d.c[i] = 1; giveCoins(c.c); addStat('xp', c.xp); setTimeout(() => sub2('CHALLENGE DONE! +' + c.c + ' coins', '#7fe08a', 2.4), 900); sfx('lvl'); } } });
  saveSoon();
}
function myKill(hs, flags) {
  streak++; reward(hs ? 'hs' : 'kill'); { const [c, x] = REW[hs ? 'hs' : 'kill'], m = botMult(); popReward(Math.round(c * m), Math.round(x * m)); }
  if (MATCH.online) { addStat('kills', 1); if (hs) addStat('hs', 1); }
  challenge('kills', 1); if (hs) challenge('hs', 1); if (flags && flags.slide) challenge('slidek', 1); if (flags && flags.dist >= 60) challenge('longk', 1);
  if (streak >= 2) setTimeout(() => sfx('streak'), 350);
}
function popReward(c, x) { const d = document.createElement('div'); d.className = 'pop'; d.innerHTML = `${c ? ic('coin', 18) + ' +' + c : ''} <span>${ic('star', 16)} +${x} XP</span>`; $('hud').appendChild(d); setTimeout(() => d.remove(), 1500); }
function myDeath() { if (MATCH.online) addStat('deaths', 1); streak = 0; P.alive = false; aimHeld = false; deathT = 0; specId = null; flashHit(); sfx('death'); }
function onKillShown(kId, vId, hs, flags) {
  const k = ACT.get(kId), v = ACT.get(vId); if (v) { v.alive = false; if (v.mesh) { setDead(v.mesh, true); v.mesh.userData.glint.visible = false; } }
  MATCH.kills[kId] = (MATCH.kills[kId] || 0) + 1;
  if (state === 'play' && new Set([...ACT.values()].filter(a => a.alive).map(scoreKey)).size <= 1) { SLOWMO = 1.1; sub2('FINAL KILL', '#ffd24a', 1.6); $('hud').classList.add('slowmo'); setTimeout(() => $('hud').classList.remove('slowmo'), 1300); }
  const dist = k && v ? Math.round(Math.hypot(k.x - v.x, k.z - v.z)) : 0;
  feed(k ? (kId === MYID ? k.name + ' (you)' : k.name) : '?', v ? (vId === MYID ? v.name + ' (you)' : v.name) : '?', hs, colOf(k), colOf(v), dist + 'm');
  if (vId === MYID) { myDeath(); if (k) killerPos = new THREE.Vector3(k.x, (k.y || 0) + 1.6, k.z); banner('SNIPED BY ' + (k ? k.name : '?').toUpperCase(), '#ff6b5b'); }
  else if (kId === MYID) { sfx('kill', hs ? 2 : 1); killConfirm(v ? v.name : '?', hs, streak + 1); if (SET.shake) P.dip -= .025; myKill(hs, flags);  }
  renderHud();
}

// ---------- spawns ----------
function freeSpot(a, r) { for (let n = 0; n < 90; n++) { const x = Math.sin(a) * r, z = -Math.cos(a) * r; if (!collide(x, z) && !collide(-x, -z)) return [x, z]; a += .07; if (n % 12 === 11) r -= 2; } return [Math.sin(a) * 30, -Math.cos(a) * 30]; }
function makeSpawns(list, teamMode) {
  const sp = {}, base = Math.random() * Math.PI * 2;
  if (teamMode) {
    const [cx, cz] = freeSpot(base, 53), px = -cz / 53, pz = cx / 53; const cnt = [0, 0];
    for (const a of list) {
      const s = a.team ? -1 : 1, i = cnt[a.team]++; const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 4.5; let x = cx * s, z = cz * s;
      for (const o of [off, off + 1.5, off - 1.5, off + 3, off - 3, 0]) { const tx = cx * s + px * o, tz = cz * s + pz * o; if (!collide(tx, tz)) { x = tx; z = tz; break; } }
      sp[a.id] = [+x.toFixed(2), +z.toFixed(2), +Math.atan2(x, z).toFixed(3)];
    }
    return sp;
  }
  list.forEach((a, i) => { const [x, z] = freeSpot(base + Math.PI * 2 * i / list.length, 53); sp[a.id] = [+x.toFixed(2), +z.toFixed(2), +Math.atan2(x, z).toFixed(3)]; });
  return sp;
}
function placeAll(spawns) {
  for (const a of ACT.values()) {
    const s = spawns[a.id]; if (!s) { a.alive = false; if (a.mesh) setDead(a.mesh, true); continue; }
    Object.assign(a, { x: s[0], z: s[1], y: 0, yaw: s[2], tx: s[0], tz: s[1], ty: 0, tyaw: s[2], alive: true, pitch: 0, lean: 0, flags: 0 });
    if (a.mesh) { setDead(a.mesh, false); a.mesh.position.set(s[0], 0, s[1]); a.mesh.rotation.y = s[2] + Math.PI; a.mesh.userData.px = s[0]; a.mesh.userData.pz = s[1]; applyBodyScale(a); }
    if (a.ai) resetAI(a);
  }
  const s = spawns[MYID]; if (s) Object.assign(P, { x: s[0], z: s[1], y: 0, vx: 0, vz: 0, vy: 0, yaw: s[2], pitch: 0, alive: true, lean: 0, stam: 1, sprint: false, slideT: 0 });
  else P.alive = false;
}
function teamHint() { if (!MATCH || !MATCH.teamMode || EVS.length && $('banner').textContent) return; const me = meAct(); if (me) banner('YOU ARE ' + TNAME[me.team] + ' TEAM', TCOL[me.team]); }
function startCount() { roundClock = 0; pingT = 0; state = 'count'; countT = 3; lastBeep = 4; killerPos = null; P.vy = 0; P.lean = 0; leanLatch = 0; dblShot = 0; boltMax = BOLT; boltT = 0; specId = null; specFirst = false; banner(''); }
function roundIntro(chgMap, newEv) {
  // match point: someone is one round from winning
  const mp = Object.keys(MATCH.scores).filter(k => MATCH.scores[k] === MATCH.first - 1);
  if (mp.length && !newEv) { const me = meAct(), mine = me && mp.includes(scoreKey(me)); banner(mp.length > 1 ? 'MATCH POINT — EVERYONE' : mine ? 'MATCH POINT — WIN THIS ONE!' : 'MATCH POINT — ' + scoreLabel(mp[0]).toUpperCase(), mine ? '#7fe08a' : '#ff8a6a'); setTimeout(() => sfx('event'), 200); }
  else if (MATCH.round === 1 && !newEv) banner(MATCH.teamMode ? 'TAKE OUT THE OTHER TEAM' : 'LAST ONE STANDING WINS', '#fff');
  const t = [chgMap ? 'MAP: ' + MP.n.toUpperCase() : '', ...EVS.map(e => EVENTS[e].d)].filter(Boolean).join('  ·  ');
  if (t) sub2(t, newEv ? '#fff' : '#ffd24a', 3.4);
  if (newEv && EVS.length) { banner((EVS.length > 1 ? 'EVENTS: ' : 'EVENT: ') + EVS.map(e => EVENTS[e].n).join(' + '), '#ffd24a'); sfx('event'); }
}

// ---------- match setup (shared) ----------
function beginMatch(cfg) {
  MATCH = Object.assign({ scores: {}, kills: {}, round: 0, first: 5, hideTags: false, ev: 'on' }, cfg);
  buildFPGun(); $('kf').innerHTML = ''; streak = 0; P.alive = true;
  hideAllOverlays(); $('hud').style.display = 'block'; $('lobbyUI').style.display = 'none'; state = 'count';
  goFullscreen().then(() => lock()); lock(); ambience(MP && MP.amb);
  let seen = 0; try { seen = +localStorage.getItem('sf2tut') || 0; localStorage.setItem('sf2tut', seen + 1); } catch (e) { }
  showCtrls(seen < 3 ? 11000 : 6000, seen >= 3);
}
function endMatchCleanup() {
  $('ctrls').classList.remove('on'); state = 'menu'; clearActors(); MATCH = null; EVS = []; cv.style.filter = ''; applyEvents([]); $('hud').style.display = 'none'; aimHeld = false;
  try { document.exitPointerLock(); } catch (e) { } exitFullscreen(); ambience(null); $('count').textContent = ''; banner(''); $('sub2').textContent = '';
}

// ---------- LOCAL matches (practice vs bots, any team sizes) ----------
function startPractice(o) {
  // o: {ffa, bots, allies, enemies, diff, map, ev, first}
  clearActors(); MYID = 'me'; const used = new Set();
  const rndLook = () => ({ c: CHARS[Math.floor(Math.random() * CHARS.length)].id, h: Math.random() < .55 ? HATS[1 + Math.floor(Math.random() * (HATS.length - 1))].id : 'none', g: GUNS[Math.floor(Math.random() * GUNS.length)].id });
  const bname = () => { let n; do n = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)]; while (used.has(n) && used.size < BOT_NAMES.length); used.add(n); return n + ' (bot)'; };
  const teamMode = !o.ffa;
  addActor({ id: 'me', name: PROF.name, team: 0, look: PROF.eq, col: PCOL[0] });
  let i = 1;
  if (teamMode) { for (let k = 0; k < o.allies; k++) addActor({ id: 'b' + i, name: bname(), team: 0, look: rndLook(), bot: true, col: PCOL[i++ % 8] }); for (let k = 0; k < o.enemies; k++) addActor({ id: 'b' + i, name: bname(), team: 1, look: rndLook(), bot: true, col: PCOL[i++ % 8] }); }
  else for (let k = 0; k < o.bots; k++) addActor({ id: 'b' + i, name: bname(), team: i, look: rndLook(), bot: true, col: PCOL[i++ % 8] });
  for (const a of ACT.values()) if (a.bot) a.ai = {};
  const scores = {}; if (teamMode) { scores.T0 = 0; scores.T1 = 0; } else for (const a of ACT.values()) scores[a.id] = 0;
  buildMap(o.map && o.map !== 'rotate' ? o.map : MAPKEYS[Math.floor(Math.random() * MAPKEYS.length)]);
  beginMatch({ online: false, teamMode, scores, diff: o.diff, ev: o.ev, first: o.first || 5, rotate: o.map === 'rotate' || !o.map, hideTags: !!o.hideTags });
  refreshTags(); localRound(true);
}
function localRound(first) {
  MATCH.round++; const prev = MAPK;
  if (!first && MATCH.rotate) buildMap(MAPKEYS.filter(k => k !== MAPK)[Math.floor(Math.random() * (MAPKEYS.length - 1))]);
  let newEv = false; if (MATCH.ev !== 'off' && (MATCH.ev === 'chaos' || MATCH.round % 2 === 1)) { applyEvents(rollEvents(EVS, MATCH.ev === 'chaos')); newEv = true; } else if (MATCH.ev === 'off') applyEvents([]); else applyEvents(EVS);
  placeAll(makeSpawns([...ACT.values()], MATCH.teamMode)); startCount(); roundIntro(!first && prev !== MAPK, newEv); renderHud(); teamHint();
  if (!first) ambience(MP.amb);
}
function localKill(k, v, hs, flags) {
  const va = ACT.get(v); if (!va || !va.alive || state !== 'play') return;
  if (hasEv('hs') && !hs) return; onKillShown(k, v, hs, flags); localCheckRound();
}
function localCheckRound() {
  const alive = new Set([...ACT.values()].filter(a => a.alive).map(scoreKey)); if (alive.size > 1 || state !== 'play') return;
  const w = [...alive][0]; if (w) MATCH.scores[w]++; state = 'between'; between = 2.8; aimHeld = false;
  const me = meAct(), mine = w && w === scoreKey(me); if (mine) { reward('round'); challenge('rounds', 1); }
  banner(w ? (mine ? 'ROUND WON' : scoreLabel(w).toUpperCase() + ' TAKES THE ROUND') : 'NOBODY SURVIVED', mine ? '#7fe08a' : '#ff6b5b'); if (mine) sfx('streak'); renderHud();
}
function localAfterRound() {
  const top = Object.keys(MATCH.scores).find(k => MATCH.scores[k] >= MATCH.first);
  if (!top) { localRound(false); return; }
  const won = top === scoreKey(meAct()); reward(won ? 'win' : 'loss'); challenge('matches', 1); if (won) challenge('wins', 1);
  showResults(won, null);
}

// ---------- bot AI ----------
function resetAI(a) { a.ai = { st: 'roam', tgt: null, see: 0, cd: 1.2 + Math.random(), wp: null, last: null, lastT: -99, think: Math.random() * .15, strafe: Math.random() < .5 ? -1 : 1, sT: 0, stam: 1, sprint: false, slideT: 0, scoped: false, settle: 0, stuckT: 0, sx: a.x, sz: a.z, relocT: 0, peek: 0, vy: 0, jumpT: 2 + Math.random() * 4, lean: 0 }; }
const eyeOf = a => new THREE.Vector3(a.x + Math.cos(a.yaw + Math.PI) * 0, (a.y || 0) + (hasEv('tiny') ? 1.0 : 1.62), a.z);
function actorPos(a) { return a.id === MYID ? { x: P.x, y: P.y, z: P.z } : a; }
function canSee(from, a) {
  const p = actorPos(a), s = hasEv('tiny') ? .62 : 1, maxD = hasEv('fog') ? 40 : hasEv('night') ? 75 : 999;
  if (Math.hypot(p.x - from.x, p.z - from.z) > maxD) return false;
  const lean = a.id === MYID ? P.lean : (a.ai ? a.ai.lean : a.lean || 0); const yaw = a.id === MYID ? P.yaw : a.yaw;
  const pts = [[0, 1.6], [0, 1.1], [0, .5]].map(([o, h]) => ({ x: p.x + Math.cos(yaw) * lean * .45, y: (p.y || 0) + h * s, z: p.z - Math.sin(yaw) * lean * .45 }));
  return pts.some(q => losClear(from, q));
}
function coverPoint(b, threat) {
  // pick a spot behind the nearest cover box relative to the threat
  let best = null, bd = 1e9;
  for (const bx of boxes) {
    if (bx.h < 1.1 || bx.x1 - bx.x0 > 40 || bx.z1 - bx.z0 > 40) continue; const cx = (bx.x0 + bx.x1) / 2, cz = (bx.z0 + bx.z1) / 2;
    const d = Math.hypot(cx - b.x, cz - b.z); if (d > 26 || d > bd) continue;
    let dx = cx - threat.x, dz = cz - threat.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const r = Math.max(bx.x1 - bx.x0, bx.z1 - bx.z0) / 2 + 1; const px = cx + dx * r, pz = cz + dz * r;
    if (collide(px, pz)) continue; bd = d; best = [px, pz];
  }
  return best;
}
function randWp() { for (let i = 0; i < 30; i++) { const x = (Math.random() - .5) * 110, z = (Math.random() - .5) * 110; if (!collide(x, z)) return [x, z]; } return [0, 10]; }
function botStep(a, dt) {
  const d = DIFF[MATCH.diff] || DIFF.Normal, ai = a.ai; if (!a.alive) return;
  ai.think -= dt; ai.cd -= dt; ai.relocT -= dt; ai.jumpT -= dt;
  const eye = new THREE.Vector3(a.x + Math.cos(a.yaw) * ai.lean * .45, a.y + (hasEv('tiny') ? 1.0 : 1.62), a.z - Math.sin(a.yaw) * ai.lean * .45);
  if (ai.think <= 0) {
    ai.think = .12 + Math.random() * .06; let best = null, bd = 1e9;
    for (const o of ACT.values()) { if (!o.alive || !enemyOf(a, o)) continue; const p = actorPos(o); const dd = Math.hypot(p.x - a.x, p.z - a.z); if ((o.id === ai.tgt ? dd * .7 : dd) < bd && canSee(eye, o)) { bd = dd; best = o.id; } }
    if (best !== ai.tgt) { ai.tgt = best; ai.see = best ? Math.min(ai.see, .1) : 0; ai.settle = 0; }
    ai.vis = !!best;
  }
  const tg = ai.tgt ? ACT.get(ai.tgt) : null;
  let mx = 0, mz = 0, spd = 4.6 * d.spd * (hasEv('speed') ? 1.5 : 1);
  if (tg && ai.vis && tg.alive) {
    const tp = actorPos(tg); ai.last = [tp.x, tp.z]; ai.lastT = T; ai.see += dt; ai.settle += dt;
    const want = Math.atan2(-(tp.x - a.x), -(tp.z - a.z)); let dy = want - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.yaw += dy * Math.min(1, dt * (4 + d.spd * 3));
    const dz_ = (tp.y || 0) + 1.4 - eye.y, dist = Math.hypot(tp.x - a.x, tp.z - a.z); a.pitch = Math.atan2(dz_, dist);
    ai.scoped = !hasEv('noscope') && ai.see > d.react * .35 && ai.slideT <= 0; ai.st = 'engage';
    // strafe / peek movement, stand still right before the shot
    ai.sT -= dt; if (ai.sT <= 0) { ai.sT = .6 + Math.random() * 1.3; ai.strafe = Math.random() < .5 ? -1 : 1; ai.lean = Math.random() < .3 ? (Math.random() < .5 ? -1 : 1) : 0; }
    const steady = ai.see > d.react * .75 && ai.cd < .5;
    if (!steady) { mx = Math.cos(a.yaw) * ai.strafe; mz = -Math.sin(a.yaw) * ai.strafe; spd *= ai.scoped ? .45 : .8; }
    if (dist < 14) { mx += Math.sin(a.yaw) * .8; mz += Math.cos(a.yaw) * .8; }
    if (ai.jumpT <= 0 && d.spd >= 1 && Math.random() < .3) { ai.vy = 5.6; ai.jumpT = 3 + Math.random() * 5; }
    if (ai.see >= d.react && ai.cd <= 0) botShoot(a, tg, d, eye, dist);
  } else {
    ai.see = Math.max(0, ai.see - dt * 2); ai.scoped = false; ai.lean = 0;
    if (ai.relocT > 0 && ai.wp) ai.st = 'cover';
    else if (ai.last && T - ai.lastT < 7) { ai.st = 'hunt'; ai.wp = ai.last; if (Math.hypot(ai.last[0] - a.x, ai.last[1] - a.z) < 2) ai.last = null; }
    else { ai.st = 'roam'; if (!ai.wp || Math.hypot(ai.wp[0] - a.x, ai.wp[1] - a.z) < 1.5) ai.wp = Math.random() < .6 ? (coverPoint(a, { x: -a.x, z: -a.z }) || randWp()) : randWp(); }
    if (ai.wp) { const dx = ai.wp[0] - a.x, dz = ai.wp[1] - a.z, l = Math.hypot(dx, dz) || 1; mx = dx / l; mz = dz / l; const w = Math.atan2(-dx, -dz); let dy = w - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.yaw += dy * Math.min(1, dt * 6); a.pitch *= .9; }
    // sprint across open ground (3s stamina like players), sometimes slide into cover
    const far = ai.wp && Math.hypot(ai.wp[0] - a.x, ai.wp[1] - a.z) > 10;
    if (far && ai.stam > .4 && !ai.sprint) ai.sprint = true; if (ai.stam <= 0 || !far) ai.sprint = false;
    if (ai.sprint) spd = 8.2 * d.spd * (hasEv('speed') ? 1.5 : 1);
    if (ai.sprint && ai.wp && Math.hypot(ai.wp[0] - a.x, ai.wp[1] - a.z) < 9 && ai.slideT <= 0 && Math.random() < .02) { ai.slideT = .8; ai.sprint = false; }
  }
  if (ai.sprint && !hasEv('stamina')) ai.stam = Math.max(0, ai.stam - dt / 3); else ai.stam = Math.min(1, ai.stam + dt * .4);
  if (ai.slideT > 0) { ai.slideT -= dt; spd = 4 + 8 * (ai.slideT / .8); }
  const l = Math.hypot(mx, mz); if (l > 0) { mx /= l; mz /= l; }
  const nx = a.x + mx * spd * dt, nz = a.z + mz * spd * dt;
  let moved = false; if (!blocked(nx, a.z, a.y)) { a.x = nx; moved = true; } else { ai.strafe *= -1; } if (!blocked(a.x, nz, a.y)) { a.z = nz; moved = true; } else { ai.strafe *= -1; }
  ai.stuckT += dt; if (ai.stuckT > 1.2) { if (Math.hypot(a.x - ai.sx, a.z - ai.sz) < .4 && l > 0) { ai.wp = randWp(); ai.relocT = 0; if (Math.random() < .5) ai.vy = 5.6; } ai.stuckT = 0; ai.sx = a.x; ai.sz = a.z; }
  // gravity
  ai.vy -= (hasEv('lowgrav') ? 5 : 16) * dt; a.y += ai.vy * dt; const fl = floorAt(a.x, a.z, a.y); if (a.y <= fl) { a.y = fl; ai.vy = 0; }
  a.sp = l > 0 && moved ? spd : 0; a.lean = lerp(a.lean, ai.lean, dt * 8);
  a.flags = (ai.slideT > 0 ? 1 : 0) | (a.y > fl + .05 ? 2 : 0) | (ai.sprint ? 4 : 0) | (ai.scoped ? 8 : 0);
}
function botShoot(a, tg, d, eye, dist) {
  const ai = a.ai; let cd = d.cd; if (hasEv('double')) cd *= .6; if (hasEv('rapid')) cd *= .45; ai.cd = cd * (.85 + Math.random() * .3);
  const tp = actorPos(tg); const tMoving = tg.id === MYID ? Math.hypot(P.vx, P.vz) > 1 : tg.sp > 1; const tSlide = tg.id === MYID ? P.slideT > 0 : (tg.flags & 1); const tAir = tg.id === MYID ? !P.ground : (tg.flags & 2);
  let acc = d.acc * Math.min(1, .55 + ai.settle / d.settle * .45) * (tMoving ? .72 : 1) * (tSlide ? .55 : 1) * (tAir ? .6 : 1) * (dist > 70 ? .8 : 1) * (ai.scoped || hasEv('noscope') ? 1 : .6);
  if (hasEv('hs')) acc *= .55; if (hasEv('bighead') || hasEv('explosive')) acc = Math.min(.97, acc * 1.15); if (hasEv('tiny')) acc *= .8; if (hasEv('night')) acc *= .85;
  const lean = tg.id === MYID ? Math.abs(P.lean) : Math.abs(tg.lean || 0); acc *= 1 - lean * .2;
  const hit = Math.random() < acc; const hs = hit && (hasEv('hs') || Math.random() < d.hsr * (hasEv('bighead') ? 1.8 : 1));
  const s = hasEv('tiny') ? .62 : 1; const aimP = new THREE.Vector3(tp.x, (tp.y || 0) + (hs ? 1.68 : 1.2) * s, tp.z);
  const dir = aimP.clone().sub(eye).normalize(); const from = eye.clone().addScaledVector(dir, .9).add(new THREE.Vector3(0, -.15, 0));
  const to = hit ? aimP : aimP.clone().add(new THREE.Vector3((Math.random() - .5) * 2.4, Math.random() * 1.4 - .3, (Math.random() - .5) * 2.4)).addScaledVector(dir, 40);
  showShot(from.toArray(), to.toArray(), a.look.g, a.id);
  if (hit) localKill(a.id, tg.id, hs, {});
  // after a shot: sometimes relocate to cover while bolting
  if (Math.random() < .45) { const cp = coverPoint(a, tp); if (cp) { ai.wp = cp; ai.relocT = 1.2 + Math.random(); } }
  ai.settle *= .5;
}

// ---------- spectating ----------
function specCandidates() { const me = meAct(); const al = [...ACT.values()].filter(a => a.alive && a.id !== MYID); return al.sort((x, y) => ((isTeamMode() && me && x.team === me.team) ? 0 : 1) - ((isTeamMode() && me && y.team === me.team) ? 0 : 1)); }
function specNext(dir) { const c = specCandidates(); if (!c.length) { specId = null; return; } const i = c.findIndex(a => a.id === specId); specId = c[(i + (dir || 1) + c.length) % c.length].id; }

// ---------- results ----------
function showResults(won, extra) {
  state = 'over'; aimHeld = false; try { document.exitPointerLock(); } catch (e) { } exitFullscreen();
  sfx(won ? 'win' : 'lose');
  if (MATCH.online) { addStat('matches', 1); if (won) addStat('wins', 1); }
  const rows = [...ACT.values()].map(a => [a, MATCH.kills[a.id] || 0]).sort((x, y) => y[1] - x[1]);
  $('resTitle').textContent = won ? 'VICTORY' : 'DEFEAT'; $('resTitle').style.color = won ? '#7fe08a' : '#ff6b5b';
  document.querySelectorAll('.confetti').forEach(c => c.remove());
  if (won && !SET.reduceFlash) { const box = document.createElement('div'); box.className = 'confetti'; const cols = ['#ffe14a', '#ff7a1a', '#3d8bff', '#7fe08a', '#ff5ab0', '#fff']; box.innerHTML = Array.from({ length: 70 }, () => `<i style="left:${Math.random() * 100}%;background:${cols[Math.floor(Math.random() * cols.length)]};animation-delay:${(Math.random() * .8).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 1.6).toFixed(2)}s;--dx:${(Math.random() * 200 - 100).toFixed(0)}px;--r:${(Math.random() * 900).toFixed(0)}deg"></i>`).join(''); $('results').appendChild(box); setTimeout(() => box.remove(), 4500); }
  const sc = Object.keys(MATCH.scores).map(k => `<span style="color:${scoreCol(k)}">${esc(scoreLabel(k))} ${MATCH.scores[k]}</span>`).join(' · ');
  $('resBody').innerHTML = `<div class="rsc">${sc}</div>${extra || ''}<div class="lbl">Eliminations</div>` + rows.map(([a, k]) => `<div class="rrow"><span style="color:${colOf(a)}">${esc(a.name)}${a.id === MYID ? ' (you)' : ''}</span><b>${k}</b></div>`).join('') + `<div class="rew">${ic('coin', 18)} +${Math.round((won ? REW.win[0] : REW.loss[0]) * botMult())} match bonus · ${ic('star', 18)} XP added to your battle pass</div>`;
  $('resBack').textContent = MATCH.online && !MATCH.ranked ? 'Back to party' : 'Back to lobby';
  $('results').classList.add('on'); $('hud').style.display = 'none';
}
function resultsDone() {
  $('results').classList.remove('on'); const wasRanked = !!(MATCH && MATCH.ranked);
  endMatchCleanup(); if (wasRanked && N.ref) { leaveParty(true); UI.sel = 'ranked'; } openLobbyUI();
}

// ---------- main per-frame gameplay ----------
let netT = 0;
function gameFrame(dt) {
  const active = state === 'play' && locked && P.alive;
  // --- stamina + sprint (F by default, ~3 seconds) ---
  const fwd = keyDown('fwd'), mvKeys = fwd || keyDown('back') || keyDown('left') || keyDown('right');
  if (SET.sprintMode === 'hold') P.sprint = keyDown('sprint') && (P.stam > .02 || hasEv('stamina')) && (P.sprint || P.stam > .15 || hasEv('stamina'));
  if (!fwd || ads > .3 || !active || P.slideT > 0) P.sprint = false;
  if (P.sprint && !hasEv('stamina')) { P.stam -= dt / 3; P.stamWait = .8; if (P.stam <= 0) { P.stam = 0; P.sprint = false; sfx('tired'); } }
  else { P.stamWait -= dt; if (P.stamWait <= 0) P.stam = Math.min(1, P.stam + dt * .4); }
  P.slideCd -= dt;
  // --- movement with momentum ---
  const evSp = hasEv('speed') ? 1.5 : 1, tiny = hasEv('tiny') ? .62 : 1;
  if (P.slideT > 0) {
    P.slideT -= dt; const f = Math.exp(-dt * 1.7); P.vx *= f; P.vz *= f; if (Math.hypot(P.vx, P.vz) < 3.2 || !P.ground) P.slideT = 0;
  } else if (active) {
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    let mx = 0, mz = 0; if (fwd) { mx += fx; mz += fz; } if (keyDown('back')) { mx -= fx; mz -= fz; } if (keyDown('right')) { mx += rx; mz += rz; } if (keyDown('left')) { mx -= rx; mz -= rz; }
    const l = Math.hypot(mx, mz); const max = (ads > .5 ? 2.3 : P.sprint ? 8.6 : 5.2) * evSp; if (l) { mx = mx / l * max; mz = mz / l * max; }
    const acc = P.ground ? (l ? 11 : 13) : 2.2; P.vx += (mx - P.vx) * Math.min(1, dt * acc); P.vz += (mz - P.vz) * Math.min(1, dt * acc);
  } else { const f = Math.exp(-dt * 10); P.vx *= f; P.vz *= f; }
  const dx = P.vx * dt, dz = P.vz * dt;
  if (!blocked(P.x + dx, P.z, P.y)) P.x += dx; else { P.vx = 0; if (P.slideT > 0) P.slideT = 0; }
  if (!blocked(P.x, P.z + dz, P.y)) P.z += dz; else { P.vz = 0; if (P.slideT > 0) P.slideT = 0; }
  const hsp = Math.hypot(P.vx, P.vz);
  if (P.ground && hsp > 1 && P.slideT <= 0) { stepAcc += hsp * dt; if (stepAcc > (P.sprint ? 2.9 : 2.2)) { stepAcc = 0; sfx('step', P.sprint ? 1.1 : .75); } }
  // lean (won't lean into walls)
  { const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw); let lt = active && !P.sprint && P.slideT <= 0 ? leanLatch : 0; if (lt && blocked(P.x + rx * lt * .5, P.z + rz * lt * .5, P.y)) lt = 0; P.lean += (lt - P.lean) * Math.min(1, dt * 10); if (Math.abs(P.lean) < .001) P.lean = 0; }
  // gravity
  P.vy -= (hasEv('lowgrav') ? 5 : 16) * dt; P.y += P.vy * dt; const fl = floorAt(P.x, P.z, P.y);
  if (P.y <= fl) { if (!P.ground && P.vy < -6) { sfx('land', Math.min(1, -P.vy / 12)); P.dip = Math.min(.12, -P.vy * .009); } P.y = fl; P.vy = 0; P.ground = true; } else if (P.y > fl + .05) P.ground = false;
  // --- camera ---
  const sliding = P.slideT > 0;
  eyeH += ((P.alive ? (sliding ? .95 : 1.62) : .35) - eyeH) * Math.min(1, dt * (sliding ? 14 : 9));
  const wantAim = (aimHeld || (SET.scopeMode === 'hold' ? keyDown('scope') : false) || rmbHeld) && active && !hasEv('noscope') && (boltT <= 0 || dblShot) && !P.sprint && !sliding;
  ads += ((wantAim ? 1 : 0) - ads) * Math.min(1, dt * 11);
  const scoped = ads > .92; if (scoped) lastScopedT = T; if (scoped !== wasScoped) { wasScoped = scoped; sfx(scoped ? 'zoom' : 'unzoom'); if (scoped) drawScope(); }
  $('scope').style.display = scoped ? 'block' : 'none'; gunRoot.visible = !scoped && P.alive && !specId;
  $('xh').style.display = ads > .3 || !P.alive ? 'none' : 'block';
  fovK += ((P.sprint ? 1 : 0) - fovK) * Math.min(1, dt * 6);
  const fovT = scoped ? 13 : SET.fov - ads * 8 + fovK * 7 + (sliding ? 5 : 0); cam.fov += (fovT - cam.fov) * Math.min(1, dt * 16); cam.updateProjectionMatrix();
  const holding = scoped && keyDown('jump') && breath > 0; breath = clamp(breath + (holding ? -dt / 3.5 : dt / 5), 0, 1);
  setBar('breath', breath, scoped || breath < 1); setBar('stam', P.stam, P.stam < 1 || P.sprint);
  const gap = 6 + spread() * 420, xs = $('xh').children; xs[0].style.top = (-gap - 8) + 'px'; xs[1].style.top = gap + 'px'; xs[2].style.left = (-gap - 8) + 'px'; xs[3].style.left = gap + 'px';
  recoil *= Math.exp(-dt * 7); P.dip *= Math.exp(-dt * 8);
  let sx = 0, sy = 0; if (scoped) { const amp = (holding ? .0004 : breath <= 0 ? .006 : .0035) * (hsp > 1 ? 2.5 : 1); sx = Math.sin(T * 1.3) * amp + Math.sin(T * 2.9) * amp * .4; sy = Math.sin(T * 1.7) * amp; }
  if (!P.alive) {
    deathT += dt;
    if (killerPos && deathT < 1.8) { const kx = killerPos.x - P.x, kz = killerPos.z - P.z; const ty = Math.atan2(-kx, -kz); let d = ty - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); P.yaw += d * Math.min(1, dt * 3); const tp = Math.atan2(killerPos.y - (P.y + eyeH), Math.hypot(kx, kz)); P.pitch += (tp - P.pitch) * Math.min(1, dt * 3); }
    else if (deathT >= 1.8 && (!specId || !(ACT.get(specId) || {}).alive)) specNext(1);
  }
  const spA = specId && !P.alive ? ACT.get(specId) : null;
  if (spA && spA.alive) {
    // spectator camera: over-the-shoulder (or first person with F)
    if (spA.mesh) spA.mesh.visible = !specFirst;
    const s = hasEv('tiny') ? .62 : 1, ey = (spA.y || 0) + 1.62 * s;
    if (specFirst) { cam.position.set(spA.x, ey, spA.z); cam.rotation.set(spA.pitch || 0, spA.yaw || 0, 0); }
    else {
      const yaw = spA.yaw || 0, back = 3.4; const tx = spA.x + Math.sin(yaw) * back + Math.cos(yaw) * .7, tz = spA.z + Math.cos(yaw) * back - Math.sin(yaw) * .7, ty = ey + .35;
      const f = segHit(spA.x, ey, spA.z, tx, ty, tz, 0); const k = f <= 1 ? Math.max(.15, f - .08) : 1;
      cam.position.set(lerp(spA.x, tx, k), lerp(ey, ty, k), lerp(spA.z, tz, k)); cam.rotation.set((spA.pitch || 0) * .5 - .08, yaw, 0);
    }
    $('spec').style.display = 'block'; $('spec').innerHTML = `SPECTATING <b style="color:${colOf(spA)}">${esc(spA.name)}</b><small>Click / ← → switch · ${keyName(KB('spec'))} ${specFirst ? '3rd' : '1st'} person</small>`;
  } else {
    for (const a of ACT.values()) if (a.mesh && !a.mesh.visible) a.mesh.visible = true;
    $('spec').style.display = !P.alive && inMatch() && deathT > 1.8 ? 'block' : 'none'; if (!P.alive && !spA) $('spec').innerHTML = 'Waiting for the next round…';
    const e = eyePos(); cam.position.set(e.x, e.y - P.dip, e.z);
    const bobF = P.sprint ? 13 : 9, bobA = P.ground && hsp > 1 && !sliding ? Math.min(1, hsp / 5) : 0;
    const bobY = Math.abs(Math.sin(T * bobF)) * (P.sprint ? .045 : .022) * bobA, bobX = Math.sin(T * bobF) * (P.sprint ? .02 : .01) * bobA;
    cam.position.y += bobY - .02 * bobA; cam.position.x += Math.cos(P.yaw) * bobX; cam.position.z -= Math.sin(P.yaw) * bobX;
    const strafe = (P.vx * Math.cos(P.yaw) - P.vz * Math.sin(P.yaw)) / 8; rollK += ((sliding ? .07 : 0) - strafe * .02 - rollK) * Math.min(1, dt * 8);
    cam.rotation.set(P.pitch + recoil + sy, P.yaw + sx, P.alive ? -P.lean * .2 + rollK : .3);
  }
  // --- gun pose ---
  sprK += ((P.sprint ? 1 : 0) - sprK) * Math.min(1, dt * 8); slK += ((sliding ? 1 : 0) - slK) * Math.min(1, dt * 10);
  const ADSv = adsFor(), tp = HIP.clone().lerp(ADSv, ads), ha = 1 - ads, bob = hsp > 1 && P.ground ? Math.sin(T * (P.sprint ? 13 : 9)) * (P.sprint ? .016 : .008) : 0, bob2 = hsp > 1 && P.ground ? Math.abs(Math.cos(T * (P.sprint ? 13 : 9))) * (P.sprint ? .014 : .006) : 0;
  carryK += (((hsp > 1 || sliding) && ads < .3 && !aimHeld ? (P.sprint ? 1 : .75) : 0) - carryK) * Math.min(1, dt * 9); const ck2 = carryK * ha;
  const swayX = clamp(-(lastMX || 0) * .0004, -.03, .03), swayY = clamp((lastMY || 0) * .0004, -.03, .03); lastMX *= .8; lastMY *= .8;
  gunRoot.position.set(tp.x + bob * ha - ck2 * .05 + swayX * ha, tp.y - bob2 * ha - ck2 * .03 + slK * .02 + swayY * ha - P.dip * .3, tp.z + recoil * .8 + ck2 * .08);
  gunRoot.rotation.set(recoil * 2.5 - ck2 * .22 + bob2 * 1.5 * ha, ck2 * .65 + bob * .8 * ha + sprK * .15, slK * .3 + ck2 * .45 + bob * .6 * ha);
  const pr = 1 - boltT / boltMax, u = boltT > 0 && boltMax > 1 ? Math.sin(clamp((pr - .18) / .55, 0, 1) * Math.PI) : 0; if (boltH) { boltH.rotation.x = -u * 1.3; boltH.position.z = .06 + u * .09; } gun.rotation.z = u * .35; gun.position.y = -u * .04;
  if (flashL) flashL.intensity *= Math.exp(-dt * 40);
  boltT = Math.max(0, boltT - dt); setBar('bolt', 1 - boltT / boltMax, true);
  gunFx(dt, T);
  // --- me as an actor (for bots / spectating / hud) ---
  const me = meAct(); if (me) Object.assign(me, { x: P.x, y: P.y, z: P.z, yaw: P.yaw, pitch: P.pitch, lean: P.lean, alive: P.alive, sp: hsp, flags: (sliding ? 1 : 0) | (P.ground ? 0 : 2) | (P.sprint ? 4 : 0) | (scoped ? 8 : 0) });
  // --- round timer: after 75s everyone gets pinged, at 120s the round is a draw ---
  if (state === 'play') {
    roundClock += dt; const left = Math.max(0, ROUND_T - roundClock);
    setTimer(left);
    if (roundClock > REVEAL_T) { pingT -= dt; if (pingT <= 0) { pingT = 3; revealPing(); if (roundClock - REVEAL_T < 3.1) { sub2('ENEMIES REVEALED — FIND THEM!', '#ff6b5b', 2.5); sfx('event'); } } }
    if (!MATCH.online && roundClock >= ROUND_T) { state = 'between'; between = 2.8; aimHeld = false; banner("TIME'S UP — NO WINNER", '#cfd6df'); renderHud(); }
  } else setTimer(-1);
  // --- countdown / rounds ---
  if (state === 'count') { countT -= dt; const n = Math.ceil(countT); if (n !== lastBeep && n > 0) { lastBeep = n; sfx('beep', 1); popCount(n); } if (countT <= 0) { state = 'play'; sfx('beep', 2); banner(''); popCount('GO'); setTimeout(() => { if ($('count').textContent === 'GO') $('count').textContent = ''; }, 600); } }
  else if (state !== 'play' && $('count').textContent !== 'GO') $('count').textContent = '';
  // --- actors ---
  if (!MATCH.online) { if (state === 'play') for (const a of ACT.values()) if (a.bot) botStep(a, dt); if (state === 'between') { between -= dt; if (between <= 0) localAfterRound(); } }
  else { netT += dt; if (netT > 1 / 12) { netT = 0; netPos(); } }
  const camP = cam.position;
  for (const a of ACT.values()) {
    if (!a.mesh) continue; const g = a.mesh;
    if (MATCH.online && a.id !== MYID && a.alive) { const k = Math.min(1, dt * 12); a.x += (a.tx - a.x) * k; a.z += (a.tz - a.z) * k; a.y += (a.ty - a.y) * k; let dy = a.tyaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.yaw += dy * k; a.pitch += (a.tpitch - a.pitch) * k; }
    if (a.alive) { g.position.set(a.x, a.y || 0, a.z); g.rotation.y = a.yaw + Math.PI; }
    const sp = Math.hypot(g.position.x - g.userData.px, g.position.z - g.userData.pz) / Math.max(dt, 1e-3); g.userData.px = g.position.x; g.userData.pz = g.position.z;
    animPerson(g, dt, { sp: a.alive ? sp : 0, slide: a.flags & 1, air: a.flags & 2, lean: a.lean, pitch: a.pitch, scoped: a.flags & 8 });
    // scope glint: visible when they're scoped and roughly facing you
    const sc = !!(a.flags & 8) && a.alive; if (sc) { const toMe = Math.atan2(camP.x - a.x, camP.z - a.z); let d = toMe - (a.yaw + Math.PI); d = Math.atan2(Math.sin(d), Math.cos(d)); g.userData.glint.visible = Math.abs(d) < .5 && enemyOf(me, a); g.userData.glint.scale.setScalar(hasEv('night') ? 2 : 1.1); } else g.userData.glint.visible = false;
    if (a.alive && sp > 1 && a.id !== MYID) { g.userData.stepD += sp * dt; if (g.userData.stepD > 2.3) { g.userData.stepD = 0; const d = g.position.distanceTo(camP); if (d < 24) sfx('step', .55 * (1 - d / 24)); } }
  }
  updTags();
  $('ftHint').textContent = locked ? '' : 'Click to aim';
}
function setTimer(left) { const el = $('rtime'); if (left < 0) { if (el.textContent) el.textContent = ''; return; } const t = Math.ceil(left), txt = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); if (el.textContent !== txt) { el.textContent = txt; el.classList.toggle('low', t <= 45); } }
function revealPing() {
  const me = meAct();
  for (const a of ACT.values()) {
    if (!a.alive || a.id === MYID || !enemyOf(me, a)) continue;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('#ff3040'), blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true })); s.position.set(a.x, (a.y || 0) + 2.4, a.z); s.scale.set(2.4, 2.4, 1); s.renderOrder = 20; scene.add(s); fxs.push({ o: s, t: 1.6, T: 1.6, k: 'fade' });
  }
}
let lastMX = 0, lastMY = 0; addEventListener('mousemove', e => { if (locked) { lastMX += e.movementX; lastMY += e.movementY; } });
const barState = {};
function setBar(id, v, show) { const b = barState[id] || (barState[id] = { v: -1, s: null, el: $(id), i: $(id + 'I') }); const vv = Math.round(v * 100); if (vv !== b.v) { b.v = vv; b.i.style.width = vv + '%'; } if (show !== b.s) { b.s = show; b.el.style.opacity = show ? 1 : 0; } }

// ---------- scope overlay ----------
const RCOL = { cross: '#000', dot: '#ff2b2b', mil: '#111', circle: '#00e1ff', chevron: '#ff7a1a' };
function drawScope() {
  const s = curGun(), r = s.ret, c = RCOL[r]; let ret = '';
  const L = (x1, y1, x2, y2, w) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w || 2}"/>`;
  if (r === 'cross' || r === 'mil') ret = L(-400, 0, -6, 0) + L(6, 0, 400, 0) + L(0, -400, 0, -6) + L(0, 6, 0, 400) + L(-400, 0, -120, 0, 6) + L(120, 0, 400, 0, 6) + L(0, 120, 0, 400, 6);
  if (r === 'mil') for (let i = -5; i <= 5; i++) if (i) ret += `<circle cx="${i * 20}" cy="0" r="2.5" fill="${c}"/><circle cx="0" cy="${i * 20}" r="2.5" fill="${c}"/>`;
  if (r === 'dot') ret = `<circle r="4" fill="${c}"/>` + L(-400, 0, -60, 0, 1.5) + L(60, 0, 400, 0, 1.5) + L(0, 60, 0, 400, 1.5);
  if (r === 'circle') ret = `<circle r="40" fill="none" stroke="${c}" stroke-width="2"/><circle r="3" fill="${c}"/>` + L(-400, 0, -40, 0) + L(40, 0, 400, 0);
  if (r === 'chevron') ret = `<path d="M-14 16 L0 0 L14 16" fill="none" stroke="${c}" stroke-width="3"/>` + L(0, 16, 0, 400, 2) + L(-400, 0, -30, 0) + L(30, 0, 400, 0);
  $('scopeSvg').innerHTML = `<defs><mask id="m"><rect x="-5000" y="-5000" width="10000" height="10000" fill="#fff"/><circle r="320" fill="#000"/></mask><radialGradient id="g"><stop offset="65%" stop-color="${s.c2}" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".7"/></radialGradient></defs>
  <g id="sg"><circle r="320" fill="url(#g)"/>${ret}<rect x="-5000" y="-5000" width="10000" height="10000" fill="#000" mask="url(#m)"/><circle r="320" fill="none" stroke="${s.c}" stroke-width="12"/><circle r="306" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="16"/></g>`;
  fitScope();
}
function fitScope() { const g = document.getElementById('sg'); if (!g) return; const w = innerWidth, h = innerHeight, k = Math.min(w, h) / 2 / 330; g.setAttribute('transform', `translate(${w / 2} ${h / 2}) scale(${k})`); }
