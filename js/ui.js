// Menus: Fortnite-style lobby, locker, item shop, battle pass, crates, leaderboards, settings
'use strict';
const UI = { view: 'play', sel: 'practice', lockKind: 'c', lbCat: 'xp', lbAll: false, prac: { ffa: false, allies: 0, enemies: 1, bots: 3, diff: 'Normal', map: 'rotate', ev: 'on', first: 5, hideTags: false } };
try { Object.assign(UI.prac, JSON.parse(localStorage.getItem('sf2prac') || '{}')); } catch (e) { }
const savePrac = () => { try { localStorage.setItem('sf2prac', JSON.stringify(UI.prac)); } catch (e) { } };
function toast(msg, ms) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; $('toasts').appendChild(d); setTimeout(() => d.remove(), ms || 3200); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); }
function hideAllOverlays() { for (const id of ['modeOv', 'itemOv', 'setOv', 'profOv', 'results', 'howOv']) $(id).classList.remove('on'); $('pause').style.display = 'none'; }
let hovB = null, hovT = 0; document.addEventListener('mouseover', e => { const b = e.target.closest('button:not(:disabled),.it,.si'); if (b && b !== hovB && state === 'menu') { hovB = b; const n = performance.now(); if (n - hovT > 60) { hovT = n; sfx('hover'); } } else if (!b) hovB = null; });
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b) sfx('ui'); const c = e.target.closest('[data-close]'); if (c) $(c.dataset.close).classList.remove('on'); });

// ---------- 3D lobby stage ----------
const lobbyScene = new THREE.Scene();
const lobbyCam = new THREE.PerspectiveCamera(40, 1, .1, 200); lobbyCam.position.set(0, 1.4, 7);
{
  const bg = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform float t;void main(){float y=p.y*.5+.5;vec3 c=mix(vec3(.02,.05,.16),vec3(.12,.35,.95),pow(y,1.6));float r=smoothstep(.0,.6,1.-length(p.xy-vec2(0.,.15)));c+=vec3(.15,.4,1.)*r*.45;float s=step(.995,fract(sin(dot(floor(p.xy*90.),vec2(12.9,78.2)))*43758.5));c+=s*.5*y;gl_FragColor=vec4(c,1.);}' }));
  lobbyScene.add(bg); lobbyScene.userData.bg = bg;
  lobbyScene.add(new THREE.HemisphereLight('#bcd4ff', '#20304a', 1.1));
  const key = new THREE.DirectionalLight('#fff4e0', 1.8); key.position.set(3, 6, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); { const s = key.shadow.camera; s.left = s.bottom = -12; s.right = s.top = 12; } lobbyScene.add(key);
  const rim = new THREE.DirectionalLight('#5aa8ff', 1.4); rim.position.set(-4, 3, -6); lobbyScene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: '#0d1a3a', roughness: .35, metalness: .4 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; lobbyScene.add(floor);
  const grid = new THREE.GridHelper(60, 60, '#2a5ad0', '#152a60'); grid.position.y = .005; grid.material.transparent = true; grid.material.opacity = .35; lobbyScene.add(grid);
}
const PAD_X = [0, -1.95, 1.95, -3.8, 3.8, -5.5, 5.5, -7.1];
const padMeshes = [];
for (let i = 0; i < 8; i++) {
  const x = PAD_X[i], z = -Math.abs(x) * .22; const g = new THREE.Group(); g.position.set(x, 0, z);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.8, .88, .14, 40), new THREE.MeshStandardMaterial({ color: '#2a3550', roughness: .3, metalness: .7 })); base.position.y = .07; base.receiveShadow = true; g.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.78, .03, 8, 48), new THREE.MeshBasicMaterial({ color: '#3dd0ff' })); ring.rotation.x = Math.PI / 2; ring.position.y = .145; g.add(ring);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(.75, 40), new THREE.MeshBasicMaterial({ color: '#3dd0ff', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = .146; g.add(glow);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.72, .76, 3.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#3dd0ff', transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 1.7; g.add(beam);
  lobbyScene.add(g); padMeshes.push({ g, ring, glow, beam });
}
let lobbyPeople = [], lobbyKey = '';
function partyList() {
  if (N.ref && N.order.length) { const me = N.order.includes(UID) ? [UID] : []; return [...me, ...N.order.filter(id => id !== UID)].map(id => ({ id, n: (N.players[id] || {}).n || '?', look: id === UID ? PROF.eq : (N.players[id] || {}).look || {}, ready: !!(N.players[id] || {}).ready, team: (N.players[id] || {}).team | 0 })); }
  return [{ id: UID || 'me', n: PROF.name, look: PROF.eq, ready: true }];
}
function syncLobbyPeople() {
  const list = partyList().slice(0, 8); const key = list.map(p => p.id + ':' + p.look.c + p.look.h + p.look.g).join('|');
  if (key === lobbyKey) return; lobbyKey = key;
  for (const p of lobbyPeople) { lobbyScene.remove(p.g); p.g.traverse(n => { if (n.geometry) n.geometry.dispose(); }); }
  lobbyPeople = list.map((p, i) => { const g = buildPerson(cleanLook(p.look), null, { scene: false }); g.position.set(PAD_X[i], .14, -Math.abs(PAD_X[i]) * .22); g.rotation.y = -PAD_X[i] * .06; g.traverse(n => { if (n.isMesh) n.castShadow = true; }); lobbyScene.add(g); return { g, p }; });
}
let lobbyT = 0, camX = 0;
function lobbyFrame(dt) {
  lobbyT += dt; syncLobbyPeople();
  const many = lobbyPeople.length > 3; const tx = UI.view === 'locker' ? -2.1 : 0, tz = UI.view === 'locker' ? 5.2 : many ? 9.2 : 7.4; camX = lerp(camX, tx, Math.min(1, dt * 6));
  lobbyCam.position.x = camX; lobbyCam.position.z = lerp(lobbyCam.position.z, tz, Math.min(1, dt * 6)); lobbyCam.lookAt(camX, UI.view === 'locker' ? 1.0 : 1.08, 0);
  lobbyCam.aspect = innerWidth / innerHeight; lobbyCam.updateProjectionMatrix();
  lobbyPeople.forEach(({ g, p }, i) => { animPerson(g, dt, { sp: 0, lobby: true, low: 1 }); g.visible = UI.view === 'play' || (UI.view === 'locker' && i === 0); if (UI.view === 'locker' && i === 0) g.rotation.y += dt * .35; else g.rotation.y = lerp(g.rotation.y, -PAD_X[i] * .06, dt * 4); });
  padMeshes.forEach((m, i) => { const on = i < lobbyPeople.length && (UI.view === 'play' || i === 0 && UI.view === 'locker'); m.g.visible = on || (UI.view === 'play' && i < 4); const pl = lobbyPeople[i] && lobbyPeople[i].p; const col = pl && N.ref && teamSizes() ? TCOL[pl.team] : '#3dd0ff'; m.ring.material.color.set(col); m.glow.material.color.set(col); m.beam.material.color.set(col); m.glow.material.opacity = on ? .3 + Math.sin(lobbyT * 2 + i) * .08 : .08; m.beam.visible = on; m.ring.material.opacity = on ? 1 : .4; });
  // labels
  if (UI.view === 'play') {
    let html = ''; const v = new THREE.Vector3();
    lobbyPeople.forEach(({ g, p }, i) => {
      v.set(g.position.x, 2.62, g.position.z).project(lobbyCam); const x = (v.x * .5 + .5) * innerWidth, y = (-v.y * .5 + .5) * innerHeight;
      const lead = N.ref ? N.hostId === p.id : true; const st = N.ref ? (lead ? '<span class="s" style="color:#ffe14a">Leader</span>' : p.ready ? '<span class="s" style="color:#7fe08a">Ready</span>' : '<span class="s" style="color:#ff6b5b">Not Ready</span>') : '';
      html += `<div class="plab" style="left:${x}px;top:${y}px">${lead && N.ref ? ic('crown', 18) + ' ' : ''}<span class="n">${esc(p.n)}</span><br>${st}</div>`;
    });
    if (!N.ref || N.order.length < 8) for (let i = lobbyPeople.length; i < 3; i++) { v.set(PAD_X[i], 1.1, -Math.abs(PAD_X[i]) * .22).project(lobbyCam); const x = (v.x * .5 + .5) * innerWidth, y = (-v.y * .5 + .5) * innerHeight; html += `<button class="plus" data-plus="1" style="left:${x}px;top:${y}px" title="Invite friends">${ICON.plus}</button>`; }
    if (html !== $('padLabels').dataset.h) { $('padLabels').innerHTML = html; $('padLabels').dataset.h = html; }
  } else if ($('padLabels').dataset.h) { $('padLabels').innerHTML = ''; $('padLabels').dataset.h = ''; }
  lobbyScene.userData.bg.material.uniforms.t.value = lobbyT;
}
$('padLabels').addEventListener('click', e => { if (e.target.closest('[data-plus]')) openFriends('friends'); });
function copyCode() { try { navigator.clipboard.writeText(N.code); toast('Party code ' + N.code + ' copied'); } catch (e) { toast('Party code: ' + N.code); } }

// ---------- open / views ----------
function openLobbyUI() {
  state = 'menu'; hideAllOverlays(); $('hud').style.display = 'none'; $('lobbyUI').style.display = 'block';
  if (N.ref) UI.sel = 'party'; else if (UI.sel === 'party') UI.sel = 'practice';
  setView(UI.view === 'settings' ? 'play' : UI.view); renderAll();
  try { if (!localStorage.getItem('sf2how')) { localStorage.setItem('sf2how', '1'); setTimeout(openHow, 700); } } catch (e) { }
}
function openHow() {
  const k = a => `<kbd>${keyName(SET.keys[a])}</kbd>`;
  const steps = [
    ['target', 'The goal', 'One shot takes someone out. <b>Last player (or team) standing wins the round.</b> First to 5 rounds wins the match.'],
    ['bolt', 'Move', `${['fwd', 'left', 'back', 'right'].map(k).join('')} to move, ${k('sprint')} to sprint for 3 seconds, ${k('slide')} to slide while running, ${k('jump')} to jump.`],
    ['gem', 'Aim + shoot', `${k('scope')} or <kbd>Right click</kbd> to scope in, <kbd>Click</kbd> to fire. Hold ${k('jump')} while scoped to steady your breath. After each shot you reload — make it count.`],
    ['shield', 'Stay alive', `Use cover and lean with ${k('leanL')} ${k('leanR')}. A <b style="color:#ff6b5b">red glint</b> means someone is scoped in on you. Events like Super Jump shake things up every couple of rounds.`],
    ['coin', 'Get rewards', 'Kills, wins and daily challenges give coins and XP. Spend coins in the Shop and Crates, level up the Battle Pass.'],
    ['user', 'Play with friends', 'Click <b>Friends</b> (top right) to add friends, then invite them. In <b>Change mode</b> pick Teams and type any sizes — like 2 vs 3.']
  ];
  $('howBody').innerHTML = steps.map(([i, t, d], n) => `<div class="howC" style="animation-delay:${n * 60}ms"><div class="howI">${ic(i, 30)}</div><div><h3>${n + 1}. ${t}</h3><div>${d}</div></div></div>`).join('') + `<div class="fine" style="grid-column:1/-1;text-align:center">Change any key in Settings → Controls. Press ${k('help')} in a match to see your controls.</div>`;
  $('howOv').classList.add('on');
}
$('howBtn').onclick = openHow;
function setView(v) {
  if (v === 'settings') { openSettings(); return; }
  UI.view = v; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  if (v === 'locker') renderLocker(); if (v === 'shop') renderShop(); if (v === 'pass') renderPass(); if (v === 'crates') renderCrates(); if (v === 'board') renderBoard(); if (v === 'play') renderPlay();
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setView(b.dataset.v); });
addEventListener('keydown', e => { if (state !== 'menu' || (e.target && e.target.tagName === 'INPUT')) return; if (e.code === 'KeyM' && UI.view === 'play' && !$('modeOv').classList.contains('on')) openModes(); if (e.code === 'Escape') hideAllOverlays(); });
function renderAll() { renderTop(); renderPlay(); if (UI.view !== 'play') setView(UI.view); }
function refreshCoins() { renderTop(); }
function renderTop() {
  $('coinPill').innerHTML = `${ic('coin', 22)} <span>${coinsShown().toLocaleString()}</span>`;
  $('partyPill').innerHTML = `${ic('user', 20)} ${N.ref ? N.order.length : 1}`;
  const nr = Object.keys(FR.reqs).length; $('frBtn').innerHTML = `${ic('gift', 0) && ''}👥 Friends${nr ? ` <b class="badge2">${nr}</b>` : ''}`;
  const L = lvl(statOf('xp')), rk = rankOf(PROF.rk.rp);
  $('profBtn').innerHTML = `<span style="color:${rk.c}">${ic('shield', 18)}</span> ${esc(PROF.name)} <span style="opacity:.7">· LV ${L}</span>`;
}
// ---------- PLAY view ----------
function renderPlay() {
  const xp = statOf('xp'), L = lvl(xp), a = lvlXp(L), b = lvlXp(L + 1), tier = passTier(xp), into = xp % PASS_XP;
  $('lvlCard').innerHTML = `<div class="lvl"><div class="lvb">${L}</div><div style="flex:1"><div style="font-family:var(--hd);font-size:22px">LEVEL ${L}</div><div style="font-size:14px;opacity:.8">${(xp - a).toLocaleString()} / ${(b - a).toLocaleString()} XP</div><div class="xpb"><i style="width:${((xp - a) / (b - a) * 100).toFixed(1)}%"></i></div></div></div>`;
  $('passMini').innerHTML = `<div class="row sb"><b style="font-family:var(--hd);font-size:18px">${PROF.pass.p ? ic('star', 18) + ' PREMIUM PASS' : 'FREE PASS'}</b><span>Tier ${tier}/${PASS_TIERS}</span></div><div class="xpb gold"><i style="width:${tier >= PASS_TIERS ? 100 : (into / PASS_XP * 100).toFixed(1)}%"></i></div>${PROF.pass.p ? '' : `<button style="width:100%;margin-top:8px;min-height:34px" onclick="setView('pass')">${ic('ticket', 18)} Get Premium · 8,000</button>`}`;
  const day = dayIndex(srvNow()), list = dailyFor(day), d = PROF.daily.d === day ? PROF.daily : { p: [0, 0, 0], c: [0, 0, 0] };
  $('dailyBox').innerHTML = `<div class="row sb"><b style="font-family:var(--hd);font-size:18px">DAILY CHALLENGES</b><small style="opacity:.7">${ic('clock', 14)} ${untilReset()}</small></div>` + list.map((c, i) => `<div class="dch ${d.c[i] ? 'done' : ''}"><div class="t">${d.c[i] ? '✓ ' : ''}${c.d.replace('{n}', c.n)}</div><div class="xpb"><i style="width:${Math.min(100, (d.p[i] || 0) / c.n * 100)}%"></i></div><div class="r"><span>${d.p[i] || 0}/${c.n}</span><span>${ic('coin', 14)} ${c.c}</span><span>${ic('star', 14)} ${c.xp} XP</span></div></div>`).join('');
  renderParty(); renderMode();
}
function untilReset() { const ms = (dayIndex(srvNow()) + 1) * 86400000 - srvNow(); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`; }
function renderParty() {
  if (state !== 'menu') return;
  renderTop(); const box = $('partyBox'); $('dailyBox').style.display = N.ref && N.order.length > 1 ? 'none' : ''; $('passMini').style.display = N.ref && N.order.length > 1 ? 'none' : '';
  if (Q.on) { box.innerHTML = `<b style="font-family:var(--hd);font-size:20px">RANKED · searching…</b><div class="sub">Looking for a player near ${rankOf(PROF.rk.rp).n}. Keep this tab open.</div>`; renderMode(); return; }
  const frBlock = `<div class="row sb" style="margin-top:2px"><b style="font-size:14px;letter-spacing:1px;opacity:.8">FRIENDS</b><button class="sm" id="pbAdd">${ic('plus', 14)} Add friends <b class="badge2" id="frBadge" style="display:none"></b></button></div><div id="frList"></div>`;
  if (!N.ref) {
    box.innerHTML = `<b style="font-family:var(--hd);font-size:20px">PARTY</b><div class="sub" style="margin:2px 0">Invite friends to play together — up to 8.</div>${frBlock}`;
    $('pbAdd').onclick = () => openFriends(); renderFriendsUI(); renderMode(); return;
  }
  const tm = teamSizes();
  box.innerHTML = `<div class="row sb"><b style="font-family:var(--hd);font-size:20px">PARTY · ${N.order.length}/8</b><button class="sm" id="pbLeave">Leave party</button></div>
  <div>${N.order.map(id => { const p = N.players[id] || {}; return `<div class="pm"><span>${N.hostId === id ? ic('crown', 15) : ''} ${esc(p.n)}${id === UID ? ' (you)' : ''}</span><span class="row" style="gap:4px">${tm ? `<span class="tb" style="background:${TCOL[p.team]}">${TNAME[p.team]}</span>` : ''}${N.host && tm ? `<button data-swap="${id}">Swap</button>` : (!N.host && id === UID && tm ? `<button data-swapme="1">Swap</button>` : '')}${N.host && id !== UID ? `<button data-kick="${id}">Kick</button>` : ''}</span></div>`; }).join('')}</div>
  ${frBlock}<div id="chatLog"></div><input id="chatIn" maxlength="80" placeholder="Chat with your party (Enter)">`;
  $('pbAdd').onclick = () => openFriends(); renderFriendsUI();
  $('pbLeave').onclick = () => { leaveParty(); UI.sel = 'practice'; };
  box.querySelectorAll('[data-swap]').forEach(b => b.onclick = () => hostSwapTeam(b.dataset.swap)); box.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => hostKick(b.dataset.kick));
  const sm = box.querySelector('[data-swapme]'); if (sm) sm.onclick = () => netSend({ t: 'team' });
  $('chatIn').onkeydown = e => { if (e.key === 'Enter') { const s = $('chatIn').value.trim(); if (s) netSend({ t: 'chat', s }); $('chatIn').value = ''; } };
  renderChat(); renderMode();
}
function renderChat() { const el = $('chatLog'); if (!el) return; el.innerHTML = N.chat.map(c => c.sys ? `<div class="sys">${esc(c.s)}</div>` : `<div><b>${esc(c.n)}:</b> ${esc(c.s)}</div>`).join(''); el.scrollTop = 1e6; }
function renderQueue() { renderParty(); }
function partyCfgFromPrac() { const p = UI.prac; return { mode: 'ffa', ta: 2, tb: 2, first: p.first, ev: p.ev, tags: p.hideTags, map: p.map }; }
function modeTitle() {
  if (Q.on || UI.sel === 'ranked') return ['RANKED', 'Ranked 1v1', `${rankOf(PROF.rk.rp).n} · ${PROF.rk.rp || 0} RP · first to 5, no events`];
  if (N.ref) { const c = N.cfg, tm = teamSizes(); return ['PARTY', tm ? `${tm[0]}v${tm[1]} Teams` : 'Free For All', `${tm ? N.order.length + ' players' : 'Everyone vs everyone'} · first to ${c.first} · events ${c.ev}${c.tags ? ' · no name tags' : ''} · ${c.map === 'rotate' ? 'map rotation' : MAPS[c.map].n}`]; }
  const p = UI.prac; return ['PRACTICE', p.ffa ? `Free For All · ${p.bots} bot${p.bots > 1 ? 's' : ''}` : `${1 + p.allies}v${p.enemies} vs Bots`, `${p.diff} bots · first to ${p.first} · events ${p.ev} · ${p.map === 'rotate' ? 'map rotation' : MAPS[p.map].n}`];
}
function renderMode() {
  const [tag, name, desc] = modeTitle(); $('mcTag').textContent = tag; $('mcName').textContent = name; $('mcDesc').textContent = desc;
  const b = $('playBtn'); b.className = 'playBtn'; let msg = '';
  if (Q.on) { b.textContent = 'CANCEL'; b.classList.add('cancel'); msg = 'Searching for an opponent…'; }
  else if (N.ref && !N.host) { const me = N.players[UID] || {}; b.textContent = me.ready ? 'READY ✓' : 'READY'; if (me.ready) b.classList.add('ready'); msg = 'The party leader starts the match.'; }
  else if (N.ref && N.host) { b.textContent = N.ranked ? 'WAITING' : 'START'; msg = canStart(); }
  else if (UI.sel === 'ranked') { b.textContent = 'FIND MATCH'; }
  else b.textContent = 'PLAY';
  $('playMsg').textContent = msg;
}
$('playBtn').onclick = () => {
  audioInit();
  if (Q.on) { leaveQueue(); return; }
  if (N.ref && !N.host) { const me = N.players[UID] || {}; netSend({ t: 'ready', v: !me.ready }); return; }
  if (N.ref && N.host) { if (N.ranked) return; hostStart(); return; }
  if (UI.sel === 'ranked') { enterQueue(); return; }
  startPractice(UI.prac);
};
$('mcChange').onclick = () => openModes();

// ---------- mode picker ----------
const segH = (name, opts, cur, dis) => `<div class="segs">${opts.map(([v, l]) => `<button data-o="${name}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}" ${dis ? 'disabled' : ''}>${l}</button>`).join('')}</div>`;
function openModes() { renderModes(); $('modeOv').classList.add('on'); }
function renderModes() {
  const p = UI.prac, inP = !!N.ref, host = !inP || N.host, c = inP ? N.cfg : partyCfgFromPrac();
  const sel = inP ? 'party' : UI.sel;
  ['mPractice', 'mParty', 'mRanked'].forEach(id => $(id).classList.toggle('on', ({ mPractice: 'practice', mParty: 'party', mRanked: 'ranked' })[id] === sel));
  const nums = (n, a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, String(a + i)]);
  $('mPracticeBody').innerHTML = `<div class="opt">Type ${segH('p.ffa', [[0, 'Teams'], [1, 'Free for all']], p.ffa ? 1 : 0, inP)}</div>` +
    (p.ffa ? `<div class="opt">Bots <input class="num" type="number" inputmode="numeric" min="1" max="7" data-o="p.bots" value="${p.bots}" ${inP ? 'disabled' : ''}></div>`
      : `<div class="vsBox"><label>Your team<input class="num" type="number" inputmode="numeric" min="1" max="7" data-o="p.ta" value="${1 + p.allies}" ${inP ? 'disabled' : ''}></label><b>VS</b><label>Enemy team<input class="num" type="number" inputmode="numeric" min="1" max="7" data-o="p.tb" value="${p.enemies}" ${inP ? 'disabled' : ''}></label></div><div class="fine">Type any sizes — you plus bots on your team. Max 8 players total.</div>`) +
    `<div class="opt">Difficulty ${segH('p.diff', Object.keys(DIFF).map(d => [d, d]), p.diff, inP)}</div><div class="fine">Practice gives XP + some coins. Kills/wins vs bots don't count on the leaderboard.</div>`;
  const pm = inP ? N.cfg.mode : 'ffa';
  $('mPartyBody').innerHTML = (inP ? `<div class="sub">Party of ${N.order.length}. Invite more friends from the party panel.</div>` : `<div class="sub">Make a party, then invite friends with one click from the Friends list.</div>`) +
    `<div class="opt">Mode ${segH('c.mode', [['ffa', 'Free For All'], ['teams', 'Teams']], pm === 'ffa' ? 'ffa' : 'teams', !(inP && host))}</div>` +
    (inP && pm !== 'ffa' ? (() => { const t = MODES[pm].teams || [N.cfg.ta, N.cfg.tb], tm = teamSizes(); return `<div class="vsBox"><label>Team Blue<input class="num" type="number" inputmode="numeric" min="1" max="${MAX_TEAM}" data-o="c.ta" value="${t[0]}" ${host ? '' : 'disabled'}></label><b>VS</b><label>Team Red<input class="num" type="number" inputmode="numeric" min="1" max="${MAX_TEAM}" data-o="c.tb" value="${t[1]}" ${host ? '' : 'disabled'}></label></div>` + (tm && (tm[0] !== t[0] || tm[1] !== t[1]) ? `<div class="fixNote">${ic('user', 15)} ${N.order.length} in party → playing <b>${tm[0]} v ${tm[1]}</b></div>` : `<div class="fine">Type any sizes like 1v1, 2v3 or 4v4. Too few players? It fixes itself.</div>`); })() : '') +
(inP ? '' : `<button id="mCreate">${ic('plus', 16)} Create party</button>`) + (inP && !host ? '<div class="fine">Only the party leader can change these.</div>' : '');
  const rk = rankOf(PROF.rk.rp);
  $('mRankedBody').innerHTML = `<div style="font-family:var(--hd);font-size:26px;color:${rk.c}">${ic('shield', 26)} ${rk.n}</div><div>${PROF.rk.rp || 0} RP${rk.next ? ` · ${rk.next - (PROF.rk.rp || 0)} to next rank` : ''}</div><div class="fine">Solo queue, 1v1, first to 5, no events. Win +${RANK_WIN} RP, lose −${RANK_LOSS}. Quitting counts as a loss.</div><div class="fine">Record: ${PROF.rk.w || 0}W – ${PROF.rk.l || 0}L</div>`;
  const dis = inP && !host; const cur = inP ? N.cfg : { first: p.first, ev: p.ev, tags: p.hideTags, map: p.map };
  $('mOpts').innerHTML = `<div class="opt">First to ${segH('o.first', [[3, '3'], [5, '5'], [7, '7'], [10, '10']], cur.first, dis)}</div>
    <div class="opt">Events ${segH('o.ev', [['off', 'Off'], ['on', 'On (every 2 rounds, can stack)'], ['chaos', 'Chaos (2 every round)']], cur.ev, dis)}</div>
    <div class="opt">Name tags ${segH('o.tags', [[0, 'Show'], [1, 'Hide enemy tags']], cur.tags ? 1 : 0, dis)}</div>
    <div class="opt">Map <select data-o="o.map" ${dis ? 'disabled' : ''}><option value="rotate" ${cur.map === 'rotate' ? 'selected' : ''}>Rotate every round</option>${MAPKEYS.map(k => `<option value="${k}" ${cur.map === k ? 'selected' : ''}>${MAPS[k].n}${NEW_MAPS.includes(k) ? ' (NEW)' : ''}</option>`).join('')}</select></div>`;
  const mc = $('mCreate'); if (mc) mc.onclick = () => createParty(partyCfgFromPrac()).then(ok => { if (ok) { UI.sel = 'party'; renderModes(); renderAll(); } });
}
$('modeOv').addEventListener('click', e => {
  const b = e.target.closest('[data-o]'); const pk = e.target.closest('[data-pick]');
  if (pk) { const v = pk.dataset.pick; if (v === 'party' && !N.ref) { createParty(partyCfgFromPrac()).then(ok => { if (ok) { UI.sel = 'party'; renderAll(); $('modeOv').classList.remove('on'); } }); return; } if (N.ref && v !== 'party') { toast('Leave your party first to play ' + v + '.'); return; } UI.sel = v; renderMode(); $('modeOv').classList.remove('on'); return; }
  if (!b || b.tagName === 'SELECT') return; applyOpt(b.dataset.o, b.dataset.v);
});
$('modeOv').addEventListener('change', e => { const s = e.target.closest('select[data-o],input[data-o]'); if (s) applyOpt(s.dataset.o, s.value); });
$('modeOv').addEventListener('keydown', e => { const s = e.target.closest('input[data-o]'); if (s && e.key === 'Enter') s.blur(); });
$('modeOv').addEventListener('focusin', e => { const s = e.target.closest('input.num'); if (s) setTimeout(() => s.select(), 0); });
function applyOpt(o, v) {
  const [g, k] = o.split('.'); const num = x => isNaN(+x) ? x : +x;
  if (g === 'p') {
    const p = UI.prac;
    if (k === 'ta' || k === 'tb' || k === 'bots') {
      let a = k === 'ta' ? +v : 1 + p.allies, b = k === 'tb' ? +v : p.enemies, n = k === 'bots' ? +v : p.bots; const typed = +v;
      a = clamp(Math.round(a) || 1, 1, 7); b = clamp(Math.round(b) || 1, 1, 7); n = clamp(Math.round(n) || 1, 1, 7);
      while (a + b > 8) { if (k === 'ta' ? b > 1 : a <= 1) b--; else a--; }
      p.allies = a - 1; p.enemies = b; p.bots = n;
      const got = k === 'ta' ? a : k === 'tb' ? b : n; if (got !== typed) toast(k === 'bots' ? `Bots set to ${n} (1–7)` : `Max 8 players — set to ${a}v${b}`);
    } else p[k] = k === 'ffa' ? !!+v : num(v);
    savePrac(); UI.sel = 'practice';
  }
  else if (g === 'c') {
    if (N.ref && N.host) {
      if (k === 'ta' || k === 'tb') {
        const cur = MODES[N.cfg.mode].teams || [N.cfg.ta, N.cfg.tb]; const t = [cur[0], cur[1]]; t[k === 'ta' ? 0 : 1] = clamp(Math.round(+v) || 1, 1, MAX_TEAM);
        hostSetCfg({ mode: 'teams', ta: t[0], tb: t[1] }); const fit = teamSizes();
        if (fit && (fit[0] !== t[0] || fit[1] !== t[1])) toast(`Only ${N.order.length} in your party — playing ${fit[0]}v${fit[1]}. It grows when friends join.`, 4200);
      } else if (k === 'mode' && v === 'teams' && !MODES[N.cfg.mode].custom) { const t = MODES[N.cfg.mode].teams || [N.cfg.ta || 2, N.cfg.tb || 2]; hostSetCfg({ mode: 'teams', ta: t[0], tb: t[1] }); }
      else hostSetCfg({ [k]: num(v) });
    }
  }
  else if (g === 'o') { const key = k === 'tags' ? 'hideTags' : k; const val = k === 'tags' ? !!+v : num(v); if (N.ref) { if (N.host) hostSetCfg({ [k]: k === 'tags' ? val : val }); } else { UI.prac[key] = val; savePrac(); } }
  renderModes(); renderMode();
}

// ---------- portraits load progressively so menus stay smooth ----------
const pQueue = [];
function pImg(key, w, h) { const ck = key + (w || 200) + 'x' + (h || 256); if (portraitCache[ck]) return `<img alt="" src="${portraitCache[ck]}">`; pQueue.push([key, w, h]); return `<img alt="" data-pk="${ck}" data-key="${key}">`; }
function pumpPortraits() { let n = 0; while (pQueue.length && n < 3) { const [k, w, h] = pQueue.shift(); const ck = k + (w || 200) + 'x' + (h || 256); const url = portrait(k, w, h); document.querySelectorAll(`img[data-pk="${ck}"]`).forEach(im => { im.src = url; im.removeAttribute('data-pk'); }); n++; } }

// ---------- LOCKER ----------
$('lockSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { UI.lockKind = b.dataset.k; renderLocker(); } });
function sourceOf(it) { if (it.free) return 'Default'; if (it.pass) return 'Battle Pass'; if (it.kind === 'g') return 'Crates / Shop'; return 'Item Shop'; }
function renderLocker() {
  document.querySelectorAll('#lockSeg button').forEach(b => b.classList.toggle('on', b.dataset.k === UI.lockKind));
  const k = UI.lockKind, list = k === 'c' ? CHARS : k === 'h' ? HATS : GUNS, own = list.filter(it => PROF.owned[itemKey(it)]);
  $('lockInfo').textContent = `${own.length} / ${list.length} unlocked · click to equip`;
  const sorted = [...own, ...list.filter(it => !PROF.owned[itemKey(it)])];
  $('lockGrid').innerHTML = sorted.map(it => { const key = itemKey(it), have = !!PROF.owned[key], eq = PROF.eq[k] === it.id; return `<button class="it ${k} ${have ? '' : 'lock'} ${eq ? 'eq' : ''}" data-key="${key}"><div class="art r-${it.r}">${it.id === 'none' ? '<span style="font-size:40px;opacity:.6">∅</span>' : pImg(key, k === 'g' ? 160 : 200, k === 'g' ? 90 : 256)}</div><div class="nm">${esc(it.n)}<small style="color:${RAR[it.r]}">${it.r}${have ? '' : ' · ' + sourceOf(it)}</small></div>${eq ? '<span class="badge">EQUIPPED</span>' : ''}</button>`; }).join('');
  $('gunShow').innerHTML = `<img alt="" src="${sniperURL(gunById(PROF.eq.g), 840, 246)}"><div style="text-align:center;font-family:var(--hd);font-size:22px;color:${RAR[gunById(PROF.eq.g).r]};text-shadow:0 2px 4px #000">${esc(gunById(PROF.eq.g).n)}</div>`;
}
$('lockGrid').addEventListener('click', e => { const b = e.target.closest('[data-key]'); if (!b) return; const key = b.dataset.key, it = ITEMS[key]; if (!PROF.owned[key]) { openItem(key); return; } equip(it); });
function equip(it) { PROF.eq[it.kind] = it.id; saveSoon(); if (N.ref) netSend({ t: 'look', look: PROF.eq }); lobbyKey = ''; renderLocker(); sfx('buy'); }

// ---------- ITEM SHOP ----------
function shopCard(key, feat) { const it = ITEMS[key], have = !!PROF.owned[key]; return `<button class="si ${it.kind}" data-key="${key}"><div class="art r-${it.r} anim">${pImg(key, it.kind === 'g' ? 180 : (feat ? 260 : 200), it.kind === 'g' ? 100 : (feat ? 330 : 256))}</div><div class="meta"><b>${esc(it.n)}</b><small style="color:${RAR[it.r]}">${it.r} ${KIND_NAME[it.kind]}</small><div class="price">${have ? '<span class="own">✓ OWNED</span>' : `${ic('coin', 18)} ${priceOf(key).toLocaleString()}`}</div></div></button>`; }
function renderShop() { const s = shopFor(dayIndex(srvNow())); $('shopFeat').innerHTML = s.featured.map(k => shopCard(k, true)).join(''); $('shopDaily').innerHTML = s.daily.map(k => shopCard(k)).join(''); $('shopTimer').innerHTML = `${ic('clock', 20)} New items in ${untilReset()}`; }
document.querySelectorAll('.shopRow').forEach(r => r.addEventListener('click', e => { const b = e.target.closest('[data-key]'); if (b) openItem(b.dataset.key); }));
function openItem(key) {
  const it = ITEMS[key], have = !!PROF.owned[key], inShop = (() => { const s = shopFor(dayIndex(srvNow())); return [...s.featured, ...s.daily].includes(key); })();
  $('itName').innerHTML = `${esc(it.n)} <small style="color:${RAR[it.r]};font-size:16px">${it.r} ${KIND_NAME[it.kind]}</small>`;
  let act = '';
  if (have) act = PROF.eq[it.kind] === it.id ? '<button disabled>Equipped</button>' : `<button class="go big" id="itEquip">Equip</button>`;
  else if (inShop) act = `<button class="go big" id="itBuy">${ic('coin', 22)} Buy · ${priceOf(key).toLocaleString()}</button>`;
  else act = `<div class="sub">Get it from: <b>${sourceOf(it)}</b>${it.pass ? '' : it.kind === 'g' ? ' (or when it shows up in the shop)' : ' — check back, the shop changes every day.'}</div>`;
  $('itBody').innerHTML = `<div class="r-${it.r}" style="border-radius:8px;display:grid;place-items:center;padding:10px;margin:10px 0">${it.kind === 'g' ? `<img alt="" src="${sniperURL(it, 840, 246)}" style="width:100%">` : `<img alt="" src="${portrait(key, 300, 380)}" style="height:340px">`}</div>${it.kind === 'h' ? '<div class="fine">Hats are cosmetic only — they have no hitbox.</div>' : ''}<div class="row c" style="margin-top:10px">${act}</div><div class="err" id="itErr"></div>`;
  const eb = $('itEquip'); if (eb) eb.onclick = () => { equip(it); $('itemOv').classList.remove('on'); };
  const bb = $('itBuy'); if (bb) bb.onclick = async () => { if (!bb.dataset.sure) { bb.dataset.sure = 1; bb.innerHTML = `Tap again to buy · ${priceOf(key).toLocaleString()}`; bb.style.filter = 'hue-rotate(-30deg)'; setTimeout(() => { if (bb.isConnected && bb.dataset.sure) { delete bb.dataset.sure; bb.innerHTML = `${ic('coin', 22)} Buy · ${priceOf(key).toLocaleString()}`; bb.style.filter = ''; } }, 4000); return; } bb.disabled = true; const r = await spendCoins(priceOf(key), { ['owned/' + key]: 1 }); if (r.ok) { PROF.owned[key] = 1; sfx('buy'); toast('Unlocked ' + it.n + '!'); openItem(key); renderShop(); } else { $('itErr').textContent = r.why; bb.disabled = false; } };
  $('itemOv').classList.add('on');
}

// ---------- BATTLE PASS ----------
function passClaim() {
  if (!PROF) return; const tier = passTier(statOf('xp')), synced = passTier(PROF.stats.xp || 0); let changed = false; const upd = {}, got = [];
  // only claim up to the tier the server already knows about, so the database rules accept it
  const cap = OFFLINE ? tier : synced;
  for (let t = (PROF.pass.f || 0) + 1; t <= cap; t++) { const r = PASS.free[t]; if (r) { if (r.coins) giveCoins(r.coins); if (r.item && !PROF.owned[r.item]) { upd['owned/' + r.item] = 1; got.push(r.item); } } PROF.pass.f = t; changed = true; }
  if (PROF.pass.p) for (let t = (PROF.pass.q || 0) + 1; t <= cap; t++) { const r = PASS.prem[t]; if (r.coins) giveCoins(r.coins); if (r.item && !PROF.owned[r.item]) { upd['owned/' + r.item] = 1; got.push(r.item); } PROF.pass.q = t; changed = true; }
  if (!changed) return;
  for (const k of got) { PROF.owned[k] = 1; toast('Battle pass reward: ' + ITEMS[k].n); }
  upd['pass/f'] = PROF.pass.f; upd['pass/q'] = PROF.pass.q; saveFields(upd);
}
setInterval(() => { if (UID || OFFLINE) passClaim(); }, 5000);
let lastLvl = 0;
function onXpChange() { const L = lvl(statOf('xp')); if (lastLvl && L > lastLvl) { sub2('LEVEL UP!  LV ' + L, '#7fd6ff', 2.4); sfx('lvl'); } lastLvl = L; passClaim(); if (state === 'menu') renderAll(); }
function rwCell(r, got, locked) {
  if (!r) return `<div class="rw ${locked ? 'locked' : ''}"></div>`;
  const inner = r.item ? `${pImg(r.item, ITEMS[r.item].kind === 'g' ? 120 : 100, ITEMS[r.item].kind === 'g' ? 60 : 128)}` : `<div class="cn">${ic('coin', 34)}${r.coins}</div>`;
  return `<div class="rw ${r.item ? 'r-' + ITEMS[r.item].r : ''} ${got ? 'got' : ''} ${locked ? 'locked' : ''}" title="${r.item ? esc(ITEMS[r.item].n) : r.coins + ' coins'}">${inner}${locked ? `<span class="lk">${ICON.lock}</span>` : ''}</div>`;
}
function renderPass() {
  const xp = statOf('xp'), tier = passTier(xp);
  $('passSeason').textContent = SEASON; $('passStat').innerHTML = `<div style="font-family:var(--hd);font-size:26px">TIER ${tier} / ${PASS_TIERS}</div><div class="xpb gold" style="height:12px"><i style="width:${tier >= PASS_TIERS ? 100 : ((xp % PASS_XP) / PASS_XP * 100).toFixed(1)}%"></i></div><div class="fine">${tier >= PASS_TIERS ? 'Max tier!' : (PASS_XP - xp % PASS_XP) + ' XP to the next tier'}</div>`;
  const pb = $('passBuy'); if (PROF.pass.p) { pb.innerHTML = `${ic('star', 22)} PREMIUM UNLOCKED`; pb.disabled = true; } else { pb.innerHTML = `${ic('ticket', 24)} Unlock Premium · 8,000`; pb.disabled = false; }
  let h = ''; for (let t = 1; t <= PASS_TIERS; t++) h += `<div class="pt ${t === tier ? 'cur' : ''}"><div class="tn">${t}</div><div class="rowLbl">FREE</div>${rwCell(PASS.free[t], t <= (PROF.pass.f || 0), t > tier)}<div class="rowLbl" style="color:#ffc21a">PREMIUM</div>${rwCell(PASS.prem[t], PROF.pass.p && t <= (PROF.pass.q || 0), !PROF.pass.p || t > tier)}</div>`;
  $('passTrack').innerHTML = h; const cur = $('passTrack').children[tier - 1]; if (cur) $('passTrack').scrollLeft = cur.offsetLeft - 200;
}
$('passBuy').onclick = async () => {
  if (PROF.pass.p) return; if (!confirm(`Unlock the premium battle pass for ${PASS_PRICE.toLocaleString()} coins? You'll instantly get every premium reward up to tier ${passTier(statOf('xp'))}.`)) return;
  const r = await spendCoins(PASS_PRICE, { 'pass/p': 1 }); if (!r.ok) { toast(r.why); return; }
  PROF.pass.p = 1; sfx('reveal', 4); toast('Premium battle pass unlocked!'); passClaim(); renderPass(); renderTop();
};

// ---------- CRATES ----------
let rolling = false;
function renderCrates() {
  const tot = Object.values(CRATE_W).reduce((a, b) => a + b, 0);
  $('odds').innerHTML = RORD.map(r => `<span style="color:${RAR[r]}">${r} ${(CRATE_W[r] / tot * 100).toFixed(1)}%</span>`).join('');
  $('crateBtn').innerHTML = `${ic('chest', 26)} Open crate · ${CRATE_COST}`;
  if (!$('reel').children.length) fillReel(null);
}
const cratePool = () => GUNS.filter(g => !g.pass);
function rollRarity() { const tot = Object.values(CRATE_W).reduce((a, b) => a + b, 0); let x = Math.random() * tot; for (const k in CRATE_W) { if ((x -= CRATE_W[k]) < 0) return k; } return 'Common'; }
function fillReel(win) {
  const pool = cratePool(); const cards = []; for (let i = 0; i < 46; i++) { const r = rollRarity(); const opts = pool.filter(g => g.r === r); cards.push(opts[Math.floor(Math.random() * opts.length)]); }
  if (win) cards[40] = win;
  $('reel').style.transition = 'none'; $('reel').style.transform = 'translateX(0)';
  $('reel').innerHTML = cards.map(g => `<div class="rc r-${g.r}" style="border-color:${RAR[g.r]}"><img alt="" src="${sniperURL(g, 340, 160)}"><span>${esc(g.n)}</span></div>`).join('');
}
$('crateBtn').onclick = async () => {
  if (rolling) return; audioInit();
  const r = rollRarity(), opts = cratePool().filter(g => g.r === r), win = opts[Math.floor(Math.random() * opts.length)], key = 'g_' + win.id, dup = !!PROF.owned[key];
  rolling = true; $('crateBtn').disabled = true; $('reveal').innerHTML = '';
  const res = await spendCoins(CRATE_COST, dup ? {} : { ['owned/' + key]: 1 }); if (!res.ok) { toast(res.why); rolling = false; $('crateBtn').disabled = false; return; }
  if (!dup) PROF.owned[key] = 1;
  fillReel(win); const box = $('v-crates').querySelector('.reelBox'); const cw = 188, target = 40 * cw + 90 - box.clientWidth / 2 + (Math.random() - .5) * 120;
  requestAnimationFrame(() => { $('reel').style.transition = 'transform 5.2s cubic-bezier(.08,.6,.12,1)'; $('reel').style.transform = `translateX(${-target}px)`; });
  let last = -1; const t0 = performance.now(); const tick = () => { const m = new DOMMatrix(getComputedStyle($('reel')).transform); const i = Math.floor((-m.m41 + box.clientWidth / 2) / cw); if (i !== last) { last = i; sfx('tick', i % 8); } if (performance.now() - t0 < 5200) requestAnimationFrame(tick); }; tick();
  setTimeout(() => {
    const ri = RORD.indexOf(win.r); sfx('reveal', ri); if (dup) giveCoins(25);
    $('reveal').innerHTML = `<div class="rv" style="border-color:${RAR[win.r]};box-shadow:0 0 40px ${RAR[win.r]};--bc:${RAR[win.r]}">${ri >= 2 ? '<div class="beams"></div>' : ''}<img alt="" src="${sniperURL(win, 840, 246)}"><h2 style="color:${RAR[win.r]}">${esc(win.n)}</h2><div>${win.r}${dup ? ' — duplicate, +25 coins back' : ' — unlocked!'}</div>${dup ? '' : '<button class="go" id="rvEquip" style="margin-top:8px">Equip now</button>'}</div>`;
    const eb = $('rvEquip'); if (eb) eb.onclick = () => { equip(win); eb.disabled = true; eb.textContent = 'Equipped'; };
    rolling = false; $('crateBtn').disabled = false; renderTop();
  }, 5300);
};

// ---------- LEADERBOARDS ----------
const LBC = { xp: ['Level', r => r.xp, r => 'LV ' + lvl(r.xp)], kills: ['Kills', r => r.kills, r => r.kills.toLocaleString()], wins: ['Wins', r => r.wins, r => r.wins.toLocaleString()], hs: ['Headshots', r => r.hs, r => r.hs.toLocaleString()], kd: ['K/D', r => r.kills >= 20 ? r.kills / Math.max(1, r.deaths) : -1, r => (r.kills / Math.max(1, r.deaths)).toFixed(2)], rp: ['Ranked', r => r.rp, r => `${rankOf(r.rp).n} · ${r.rp} RP`] };
$('lbSeg').innerHTML = Object.keys(LBC).map(k => `<button data-c="${k}">${LBC[k][0]}</button>`).join('');
$('lbSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { UI.lbCat = b.dataset.c; UI.lbAll = false; renderBoard(); } });
$('lbMore').onclick = () => { UI.lbAll = !UI.lbAll; renderBoard(); };
async function renderBoard() {
  document.querySelectorAll('#lbSeg button').forEach(b => b.classList.toggle('on', b.dataset.c === UI.lbCat));
  $('lbNote').textContent = 'Loading…'; let rows;
  try { rows = await fetchBoard(); } catch (e) { $('lbNote').textContent = 'Could not load the leaderboard.'; return; }
  const [, val, fmt] = LBC[UI.lbCat]; const list = rows.filter(r => val(r) >= 0).sort((a, b) => val(b) - val(a));
  const meIdx = list.findIndex(r => r.uid === UID);
  $('lbNote').textContent = `${list.length} players${UI.lbCat === 'kd' ? ' (20+ kills)' : ''} · online matches only for kills / wins / headshots${meIdx >= 0 ? ` · you are #${meIdx + 1}` : ''}`;
  const row = (r, i) => `<div class="lbr ${i < 3 ? 'p' + (i + 1) : ''} ${r.uid === UID ? 'me' : ''}"><div class="pos">${i < 3 ? ['🥇', '🥈', '🥉'][i] : '#' + (i + 1)}</div><div><b style="font-size:18px">${esc(r.name)}</b>${r.uid === UID ? ' <small>(you)</small>' : ''}<div style="font-size:12px;opacity:.65">LV ${lvl(r.xp)} · ${r.kills} kills · ${r.wins} wins · <span style="color:${rankOf(r.rp).c}">${rankOf(r.rp).n}</span></div></div><div class="val">${fmt(r)}</div></div>`;
  $('lbTop').innerHTML = list.slice(0, 5).map(row).join('') || '<div class="sub">No players yet — be the first!</div>';
  $('lbAll').innerHTML = UI.lbAll ? list.slice(5).map((r, i) => row(r, i + 5)).join('') : (meIdx >= 5 ? '<div class="fine">Your spot:</div>' + row(list[meIdx], meIdx) : '');
  $('lbMore').textContent = UI.lbAll ? 'Show top 5' : `Show everyone (${list.length})`; $('lbMore').style.display = list.length > 5 ? '' : 'none';
}

// ---------- SETTINGS ----------
let setTab = 'game', setFrom = 'menu', rebinding = null;
function openSettings(from) { setFrom = from || (state === 'menu' ? 'menu' : 'pause'); renderSettings(); $('setOv').classList.add('on'); }
$('setSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { setTab = b.dataset.t; renderSettings(); } });
$('setClose').onclick = () => { $('setOv').classList.remove('on'); rebinding = null; if (setFrom === 'pause') showPause(); };
const SROWS = {
  game: [['sens', 'Mouse sensitivity', 'range', .2, 3, .05], ['scopeSens', 'Scoped sensitivity', 'range', .1, 1, .05, 'Multiplier while scoped in'], ['fov', 'Field of view', 'range', 60, 100, 1], ['invertY', 'Invert mouse Y', 'check'], ['scopeMode', 'Scope key', 'seg', [['toggle', 'Toggle'], ['hold', 'Hold']]], ['sprintMode', 'Sprint key', 'seg', [['toggle', 'Toggle'], ['hold', 'Hold']]], ['keyLock', 'Fullscreen + block Ctrl shortcuts in matches', 'check', 'Stops Ctrl+W / Ctrl+D from closing or bookmarking the tab mid-match (Chromebooks!)'], ['tags', 'Show name tags', 'check'], ['hitSound', 'Hit sounds', 'check'], ['shake', 'Screen shake', 'check'], ['xcol', 'Crosshair color', 'color'], ['fps', 'Show FPS counter', 'check']],
  video: [['gfx', 'Graphics quality', 'seg', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], 'Low is best for Chromebooks'], ['res', 'Resolution scale', 'range', .5, 1, .05], ['particles', 'Weather + particles', 'check'], ['reduceFlash', 'Reduce flashing', 'check']],
  audio: [['vol', 'Master volume', 'range', 0, 1, .05], ['sfxVol', 'Effects', 'range', 0, 1, .05], ['ambVol', 'Ambience', 'range', 0, 1, .05], ['uiVol', 'Menus', 'range', 0, 1, .05]]
};
function renderSettings() {
  document.querySelectorAll('#setSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === setTab));
  const B = $('setBody');
  if (setTab === 'controls') {
    B.innerHTML = Object.keys(KEY_LABELS).map(a => `<div class="srow"><div>${KEY_LABELS[a]}</div><button class="keyb ${rebinding === a ? 'wait' : ''}" data-bind="${a}">${rebinding === a ? 'Press a key…' : keyName(SET.keys[a])}</button></div>`).join('') +
      `<div class="srow"><div>Fire<div class="h">Fixed</div></div><div>Left click</div></div><div class="srow"><div>Hold to scope<div class="h">Fixed</div></div><div>Right click</div></div><div class="fine">Ctrl, Alt and Search can't be used — on Chromebooks Ctrl+W closes the tab. Esc always pauses.</div><div class="row"><button id="keysReset">Reset to defaults</button></div>`;
    $('keysReset').onclick = () => { SET.keys = Object.assign({}, DEF_KEYS); saveSet(); renderSettings(); };
    return;
  }
  if (setTab === 'account') {
    B.innerHTML = `<div class="srow"><div>Username<div class="h">What other players see</div></div><button id="acName">${esc(PROF.name)} · Change</button></div><div class="srow"><div>Account<div class="h">Your progress is saved to this Google sign-in</div></div><div>Signed in with Google</div></div><div class="srow"><div>Rank</div><div style="color:${rankOf(PROF.rk.rp).c}">${rankOf(PROF.rk.rp).n} · ${PROF.rk.rp || 0} RP</div></div><div class="row"><button id="acOut">Sign out</button></div>`;
    $('acName').onclick = () => askName(true); $('acOut').onclick = signOut; return;
  }
  B.innerHTML = SROWS[setTab].map(([k, l, t, a, b, s, h]) => {
    const help = t === 'seg' ? b : t === 'check' ? a : t === 'range' ? h : '';
    let c = '';
    if (t === 'range') c = `<div class="row" style="flex-wrap:nowrap"><input type="range" data-s="${k}" min="${a}" max="${b}" step="${s}" value="${SET[k]}"><b style="width:48px;text-align:right" id="sv_${k}">${fmtSet(k, SET[k])}</b></div>`;
    if (t === 'check') c = `<input type="checkbox" data-s="${k}" ${SET[k] ? 'checked' : ''}>`;
    if (t === 'seg') c = `<div class="segs" style="margin:0">${a.map(([v, n]) => `<button data-s="${k}" data-v="${v}" class="${SET[k] === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (t === 'color') c = `<input type="color" data-s="${k}" value="${SET[k]}" style="width:80px;padding:2px">`;
    return `<div class="srow"><div>${l}${help ? `<div class="h">${help}</div>` : ''}</div>${c}</div>`;
  }).join('');
}
const fmtSet = (k, v) => k === 'fov' ? Math.round(v) + '°' : ['vol', 'sfxVol', 'ambVol', 'uiVol', 'res'].includes(k) ? Math.round(v * 100) + '%' : (+v).toFixed(2);
$('setBody').addEventListener('input', e => { const el = e.target.closest('[data-s]'); if (!el || el.tagName !== 'INPUT') return; const k = el.dataset.s; SET[k] = el.type === 'checkbox' ? el.checked : el.type === 'color' ? el.value : +el.value; const sv = $('sv_' + k); if (sv) sv.textContent = fmtSet(k, SET[k]); applySettings(); });
$('setBody').addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b) { SET[b.dataset.s] = b.dataset.v; applySettings(); renderSettings(); } const kb = e.target.closest('[data-bind]'); if (kb) { rebinding = kb.dataset.bind; renderSettings(); } });
addEventListener('keydown', e => {
  if (!rebinding) return; e.preventDefault(); e.stopPropagation();
  if (e.code === 'Escape') { rebinding = null; renderSettings(); return; }
  if (BAD_KEYS.includes(e.code) || e.ctrlKey || e.metaKey || e.altKey) { toast("That key can't be used (it can close or bookmark the tab)."); return; }
  const other = Object.keys(SET.keys).find(a => a !== rebinding && SET.keys[a] === e.code); if (other) { SET.keys[other] = SET.keys[rebinding]; toast(`Swapped with "${KEY_LABELS[other]}"`); }
  SET.keys[rebinding] = e.code; rebinding = null; saveSet(); renderSettings();
}, true);
function applySettings() { saveSet(); audioVolumes(); applyGfx(); $('fps').style.display = SET.fps ? '' : 'none'; document.documentElement.style.setProperty('--xcol', SET.xcol); document.querySelectorAll('#xh i,#xh b').forEach(x => x.style.background = SET.xcol); if (MATCH) cam.fov = SET.fov; }

// ---------- profile + username ----------
$('frBtn').onclick = () => openFriends();
$('profBtn').onclick = () => { const rk = rankOf(PROF.rk.rp), st = PROF.stats; $('profBody').innerHTML = `<div style="font-family:var(--hd);font-size:30px">${esc(PROF.name)}</div><div style="color:${rk.c};font-weight:700">${ic('shield', 18)} ${rk.n} · ${PROF.rk.rp || 0} RP</div><div class="sub">LV ${lvl(statOf('xp'))} · ${statOf('kills')} kills · ${statOf('hs')} headshots · ${statOf('wins')} wins · K/D ${(statOf('kills') / Math.max(1, statOf('deaths'))).toFixed(2)}</div><div class="row"><button id="pfName">Change username</button><button id="pfOut">Sign out</button></div>`; $('pfName').onclick = () => { $('profOv').classList.remove('on'); askName(true); }; $('pfOut').onclick = signOut; $('profOv').classList.add('on'); void st; };
function askName(canCancel) {
  return new Promise(res => {
    $('nameOv').style.display = 'flex'; $('nameIn').value = PROF.name; $('nameErr').textContent = ''; $('nameCancel').style.display = canCancel ? '' : 'none'; setTimeout(() => $('nameIn').focus(), 50);
    const done = () => { $('nameOv').style.display = 'none'; res(); };
    $('nameCancel').onclick = done;
    $('nameOk').onclick = () => { const v = $('nameIn').value.trim().replace(/\s+/g, ' '); if (!/^[A-Za-z0-9_ ]{2,14}$/.test(v)) { $('nameErr').textContent = 'Use 2–14 letters, numbers, spaces or _'; return; } PROF.name = v; saveFields({ name: v }); if (N.ref) netSend({ t: 'hello', n: v, look: PROF.eq }); renderTop(); lobbyKey = ''; done(); };
    $('nameIn').onkeydown = e => { if (e.key === 'Enter') $('nameOk').click(); };
  });
}

// ---------- pause + controls help ----------
function showPause() { $('pauseNote').textContent = MATCH && MATCH.online ? 'The match keeps going while you are paused.' : ''; $('pause').style.display = 'flex'; }
$('resume').onclick = () => { $('pause').style.display = 'none'; goFullscreen().then(lock); lock(); };
$('pSet').onclick = () => { $('pause').style.display = 'none'; openSettings('pause'); };
$('quit').onclick = () => { $('pause').style.display = 'none'; const online = MATCH && MATCH.online; if (online) { if (MATCH.ranked) { forfeitRanked(); leaveParty(); } else { leaveParty(); } } endMatchCleanup(); openLobbyUI(); };
$('resBack').onclick = resultsDone;
let ctrlsT = 0;
function ctrlsHTML(brief) {
  const k = a => `<kbd>${keyName(SET.keys[a])}</kbd>`;
  const mv = ['fwd', 'left', 'back', 'right'].map(a => keyName(SET.keys[a])).join('');
  const rows = brief
    ? [[`<kbd>${mv.length === 4 ? mv : 'Move'}</kbd>`, 'Move'], [k('sprint'), 'Sprint'], [k('slide'), 'Slide'], [k('scope') + '<kbd>RMB</kbd>', 'Scope'], ['<kbd>Click</kbd>', 'Fire'], [k('help'), 'Help']]
    : [[`<kbd>${mv.length === 4 ? mv : '—'}</kbd>`, 'Move'], [k('jump'), 'Jump · hold breath scoped'], [k('sprint'), 'Sprint (3s)'], [k('slide'), 'Slide while running'], [k('leanL') + k('leanR'), 'Lean left / right'], [k('scope'), 'Scope ' + (SET.scopeMode === 'hold' ? '(hold)' : '(toggle)')], ['<kbd>Click</kbd>', 'Fire'], ['<kbd>RMB</kbd>', 'Hold to scope'], [k('tags'), 'Name tags'], [k('spec'), 'Spectate 1st/3rd'], [k('help'), 'Show / hide controls'], ['<kbd>Esc</kbd>', 'Pause']];
  return `<div class="ctH">${brief ? 'Controls' : 'Your controls'}<small>Change in Settings → Controls</small></div><div class="ctG">${rows.map(([a, b]) => `<div class="ctK">${a}</div><div class="ctL">${b}</div>`).join('')}</div>`;
}
function showCtrls(ms, brief) { const c = $('ctrls'); c.innerHTML = ctrlsHTML(brief); c.classList.toggle('brief', !!brief); c.classList.add('on'); clearTimeout(ctrlsT); if (ms) ctrlsT = setTimeout(() => c.classList.remove('on'), ms); }
function toggleCtrls() { const c = $('ctrls'); if (c.classList.contains('on') && !c.classList.contains('brief')) { c.classList.remove('on'); return; } showCtrls(0, false); }
