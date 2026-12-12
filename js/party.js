// Online parties (Firebase Realtime Database). The party leader ("host") runs the rules and checks every hit.
// v2 fixes random kicks: brief Wi-Fi drops no longer delete the party or drop players, and if the
// leader really leaves, the next player automatically becomes leader and everyone stays in the party.
'use strict';
const N = { ref: null, code: '', host: false, hostId: null, players: {}, order: [], cfg: { mode: 'ffa', ta: 2, tb: 2, first: 5, ev: 'on', tags: false, map: 'rotate' }, inMatch: false, subs: [], timers: [], pushed: [], ranked: false, alive: {}, scores: {}, kills: {}, round: 0, mid: '', evs: [], track: {}, lastHb: 0, lastHbAt: 0, chat: [] };
const MAXP = 8;
function sub(ref, ev, fn) { ref.on(ev, fn); N.subs.push([ref, ev, fn]); }
function unsubWhere(pred) { N.subs = N.subs.filter(([r, e, f]) => { if (pred(r, e)) { r.off(e, f); return false; } return true; }); }
const genCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const cleanLook = l => ({ c: l && ITEMS['c_' + l.c] ? l.c : 'ray', h: l && ITEMS['h_' + l.h] ? l.h : 'none', g: l && ITEMS['g_' + l.g] ? l.g : 'field' });
const cleanName = n => String(n || 'Player').replace(/[^A-Za-z0-9_ ]/g, '').slice(0, 14) || 'Player';

function netSend(m) { if (N.host) hostHandle(UID, m); else if (N.ref) N.ref.child('toHost').push({ from: UID, m }).catch(() => { }); }
function broadcast(m) { if (N.ref) { const r = N.ref.child('toAll').push(m); N.pushed.push([r.key, Date.now()]); } clientHandle(m); }
function sendTo(id, m) { if (id === UID) { clientHandle(m); return; } if (N.ref) N.ref.child('toClient/' + id).push(m).catch(() => { }); }
function netPos() { if (!N.ref || !MATCH) return; const sc = ads > .92 ? 8 : 0; N.ref.child('pos/' + UID).set([+P.x.toFixed(2), +P.z.toFixed(2), +P.yaw.toFixed(3), +P.pitch.toFixed(3), +P.y.toFixed(2), (P.slideT > 0 ? 1 : 0) | (P.ground ? 0 : 2) | (P.sprint ? 4 : 0) | sc, +P.lean.toFixed(2)]).catch(() => { }); }

// ---------- presence: survive Wi-Fi blips ----------
function startPresence() {
  const me = N.ref.child('members/' + UID);
  const write = () => me.set({ n: PROF.name, t: TS() }).catch(() => { });
  sub(db.ref('.info/connected'), 'value', s => { if (s.val() === true && N.ref) { write(); me.child('off').onDisconnect().set(TS()); } });
  N.timers.push(setInterval(() => { if (N.ref) me.update({ t: TS(), off: null }).catch(() => { }); }, 5000));
  sub(N.ref.child('pos'), 'value', s => {
    const v = s.val() || {}; for (const id in v) {
      if (id === UID) continue; const a = ACT.get(id), q = v[id]; if (!Array.isArray(q)) continue;
      const x = +q[0] || 0, z = +q[1] || 0, y = +q[4] || 0;
      if (N.host) { const tr = N.track[id] || (N.track[id] = { x, z, t: Date.now(), sus: 0 }); const dt = (Date.now() - tr.t) / 1000; if (dt > .05 && Math.hypot(x - tr.x, z - tr.z) / dt > 14.5 && dt < 2 && Math.hypot(x - tr.x, z - tr.z) < 30) tr.sus = Date.now(); if (Math.hypot(x - tr.x, z - tr.z) >= 30 && dt < 2) tr.sus = Date.now(); Object.assign(tr, { x, z, y, t: Date.now(), yaw: +q[2] || 0, lean: clamp(+q[6] || 0, -1, 1) }); }
      if (!a) continue; a.tx = clamp(x, -HALF, HALF); a.tz = clamp(z, -HALF, HALF); a.tyaw = +q[2] || 0; a.tpitch = clamp(+q[3] || 0, -1.5, 1.5); a.ty = clamp(y, 0, 8); a.flags = (+q[5] || 0) & 15; a.lean = clamp(+q[6] || 0, -1, 1);
    }
  });
}
function stopTimers() { for (const t of N.timers) clearInterval(t); N.timers = []; }

// ---------- create / join / leave ----------
async function createParty(cfg) {
  if (!db || !UID) { toast('Sign in to play online.'); return false; }
  await leaveParty(true);
  for (let tries = 0; tries < 6; tries++) {
    const code = genCode(), ref = db.ref('parties/' + code);
    try { const r = await ref.child('host').transaction(v => v ? undefined : UID); if (!r.committed) continue; } catch (e) { toast('Could not reach the game server. Your network may be blocking it.'); return false; }
    Object.assign(N, { ref, code, host: true, hostId: UID, players: {}, order: [], inMatch: false, ranked: false, chat: [] });
    if (cfg) Object.assign(N.cfg, cfg);
    await ref.child('hb').set(TS()).catch(() => { });
    addPlayer(UID, PROF.name, PROF.eq); N.players[UID].ready = true;
    startPresence(); becomeHost(true);
    sub(ref.child('host'), 'value', onHostValue);
    sfx('join'); broadcast(lobbyPayload()); return true;
  }
  toast('Could not create a party. Try again.'); return false;
}
async function joinParty(code, opts) {
  if (!db || !UID) { toast('Sign in to play online.'); return false; }
  code = String(code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(code)) { toast('Enter the 5-letter party code.'); return false; }
  if (N.code === code) return true;
  await leaveParty(true);
  const ref = db.ref('parties/' + code); let host;
  try { host = (await ref.child('host').once('value')).val(); } catch (e) { toast('Could not reach the game server. Your network may be blocking it.'); return false; }
  if (!host) { toast('Party not found — check the code.'); return false; }
  if (host === UID) { Object.assign(N, { ref, code, host: false, hostId: UID, players: {}, order: [], inMatch: false, ranked: false, chat: [] }); startPresence(); becomeHost(false, null); sub(ref.child('host'), 'value', onHostValue); return true; }
  let lastKey = null; try { (await ref.child('toAll').orderByKey().limitToLast(1).once('value')).forEach(c => { lastKey = c.key; }); } catch (e) { }
  Object.assign(N, { ref, code, host: false, hostId: host, players: {}, order: [], inMatch: false, ranked: !!(opts && opts.ranked), chat: [] });
  startPresence();
  N.lastKey = lastKey; subClient();
  sub(ref.child('host'), 'value', onHostValue);
  sub(ref.child('hb'), 'value', s => { N.lastHb = s.val() || 0; N.lastHbAt = Date.now(); });
  N.timers.push(setInterval(hostWatch, 3000));
  netSend({ t: 'hello', n: PROF.name, look: PROF.eq, ranked: N.ranked });
  sfx('join'); return true;
}
function subClient() {
  const ref = N.ref, lk = N.lastKey;
  sub(lk ? ref.child('toAll').orderByKey().startAt(lk) : ref.child('toAll'), 'child_added', s => { if (s.key !== lk && !N.host) clientHandle(s.val()); });
  sub(ref.child('toClient/' + UID), 'child_added', s => { const v = s.val(); s.ref.remove().catch(() => { }); clientHandle(v); });
}
async function leaveParty(silent) {
  if (!N.ref) return; const ref = N.ref, wasHost = N.host;
  if (MATCH && MATCH.online && MATCH.ranked && state !== 'over' && state !== 'menu') forfeitRanked();
  for (const [r, e, f] of N.subs) r.off(e, f); N.subs = []; stopTimers();
  try {
    await ref.child('members/' + UID + '/off').onDisconnect().cancel();
    if (wasHost) {
      const next = N.order.find(id => id !== UID);
      if (next) { await ref.child('host').set(next); await ref.child('members/' + UID).remove(); await ref.child('pos/' + UID).remove(); }
      else await ref.remove();
    } else { await ref.child('members/' + UID).remove(); await ref.child('pos/' + UID).remove(); }
  } catch (e) { }
  Object.assign(N, { ref: null, code: '', host: false, hostId: null, players: {}, order: [], inMatch: false, ranked: false, pushed: [], chat: [] });
  if (!silent) { if (MATCH && MATCH.online) endMatchCleanup(); openLobbyUI(); }
}

// ---------- leader changes ----------
function onHostValue(s) {
  const h = s.val(); if (!N.ref) return;
  if (!h) { const r = N.ref; leaveParty(true).then(() => { if (MATCH && MATCH.online) endMatchCleanup(); openLobbyUI(); toast('The party was closed.'); void r; }); return; }
  if (h === N.hostId) return; const old = N.hostId; N.hostId = h;
  if (h === UID && !N.host) { becomeHost(false, old); toast('You are now the party leader.'); }
  else if (h !== UID) { if (N.host) { const c = N.code; N.host = false; leaveParty(true).then(() => joinParty(c)); return; } toast(((N.players[h] || {}).n || 'Someone') + ' is now the party leader.'); }
  renderParty();
}
function hostWatch() {
  if (N.host || !N.ref || !N.lastHbAt) return;
  const stale = Date.now() - N.lastHbAt > 17000; if (!stale) return;
  const others = N.order.filter(id => id !== N.hostId); const idx = Math.max(0, others.indexOf(UID));
  if (Date.now() - N.lastHbAt < 17000 + idx * 2500) return;
  const oldHost = N.hostId;
  N.ref.child('host').transaction(cur => cur === oldHost ? UID : undefined).catch(() => { });
}
function becomeHost(fresh, oldHost) {
  N.host = true; N.hostId = UID;
  unsubWhere((r, e) => e === 'child_added' && r.toString().includes('/toAll'));
  stopTimers(); N.timers.push(setInterval(() => { if (N.ref) { N.ref.child('hb').set(TS()).catch(() => { }); N.ref.child('members/' + UID).update({ t: TS(), off: null }).catch(() => { }); } }, 4000));
  N.ref.child('hb').set(TS()).catch(() => { });
  N.timers.push(setInterval(hostSweep, 3000));
  sub(N.ref.child('toHost'), 'child_added', s => { const v = s.val(); s.ref.remove().catch(() => { }); if (v && typeof v.from === 'string') hostHandle(v.from, v.m); });
  sub(N.ref.child('members'), 'value', s => { N.members = s.val() || {}; });
  if (!fresh) {
    if (oldHost) { delete N.players[oldHost]; N.order = N.order.filter(x => x !== oldHost); N.ref.child('members/' + oldHost).remove().catch(() => { }); N.ref.child('pos/' + oldHost).remove().catch(() => { }); }
    if (!N.players[UID]) addPlayer(UID, PROF.name, PROF.eq);
    N.ref.child('members').once('value').then(s => { const v = s.val() || {}; let add = false; for (const id in v) if (id !== oldHost && !N.players[id] && v[id] && v[id].n) { addPlayer(id, v[id].n, null); add = true; } if (add) broadcast(lobbyPayload()); }).catch(() => { });
    for (const id of N.order) N.players[id].ready = id === UID;
    if (N.inMatch || (MATCH && MATCH.online)) { N.inMatch = false; broadcast({ t: 'abort', why: 'The party leader disconnected — back to the party.' }); }
    broadcast(lobbyPayload()); broadcast({ t: 'rehello' });
  }
}
function hostSweep() {
  if (!N.host || !N.ref) return; const mem = N.members || {}, now = srvNow();
  for (const id of N.order.slice()) {
    if (id === UID) continue; const m = mem[id];
    const gone = !m || (m.off && now - m.off > 20000) || (m.t && now - m.t > 35000);
    if (gone && N.players[id] && Date.now() - (N.players[id].joined || 0) > 8000) dropPlayer(id, 'left');
  }
  const cut = Date.now() - 20000; while (N.pushed.length && N.pushed[0][1] < cut) { const [k] = N.pushed.shift(); N.ref.child('toAll/' + k).remove().catch(() => { }); }
}

// ---------- host: lobby ----------
function addPlayer(id, n, look) { N.players[id] = Object.assign(N.players[id] || {}, { n: cleanName(n), look: cleanLook(look), ready: false, team: 0, joined: Date.now() }); if (!N.order.includes(id)) N.order.push(id); if (!N.inMatch) autoTeams(); }
function autoTeams() { const tm = teamSizes(); if (!tm) { N.order.forEach((id, i) => { N.players[id].team = i; }); return; } const cnt = [0, 0]; for (const id of N.order) { const p = N.players[id]; if (p.team !== 0 && p.team !== 1) p.team = 0; cnt[p.team]++; } for (const id of N.order.slice().reverse()) { const p = N.players[id]; if (cnt[p.team] > tm[p.team] && cnt[1 - p.team] < tm[1 - p.team]) { cnt[p.team]--; p.team = 1 - p.team; cnt[p.team]++; } } }
function teamSizes(cfg) { cfg = cfg || N.cfg; const m = MODES[cfg.mode]; if (!m || cfg.mode === 'ffa') return null; const t = m.teams || [cfg.ta, cfg.tb]; return fitTeams(t[0], t[1], N.order.length); }
// move a player to the other team; if that team is already full, the last player there swaps back
function moveTeam(id) { const tm = teamSizes(), p = N.players[id]; if (!tm || !p) return; p.team = 1 - p.team; const on = N.order.filter(i => N.players[i].team === p.team); if (on.length > tm[p.team]) { const back = on.filter(i => i !== id).pop(); if (back) N.players[back].team = 1 - p.team; } }
function lobbyPayload() { return { t: 'lobby', host: UID, cfg: N.cfg, order: N.order, players: Object.fromEntries(N.order.map(id => [id, { n: N.players[id].n, look: N.players[id].look, ready: !!N.players[id].ready, team: N.players[id].team }])), inMatch: N.inMatch }; }
function canStart() {
  const n = N.order.length, tm = teamSizes(); if (n < 2) return 'Need at least 2 players.';
  if (tm) { const c = [0, 0]; for (const id of N.order) c[N.players[id].team]++; if (c[0] !== tm[0] || c[1] !== tm[1]) return `Teams must be ${tm[0]} vs ${tm[1]} (now ${c[0]} vs ${c[1]}).`; }
  const notReady = N.order.filter(id => id !== UID && !N.players[id].ready).map(id => N.players[id].n);
  if (notReady.length) return 'Waiting for ' + notReady.join(', ') + ' to ready up.';
  return '';
}
function hostSetCfg(patch) { if (!N.host) return; Object.assign(N.cfg, patch); N.cfg.ta = clamp(N.cfg.ta | 0, 1, MAX_TEAM); N.cfg.tb = clamp(N.cfg.tb | 0, 1, MAX_TEAM); N.cfg.first = clamp(N.cfg.first | 0, 1, 10); autoTeams(); broadcast(lobbyPayload()); }
function hostSwapTeam(id) { if (!N.host || !N.players[id] || !teamSizes()) return; moveTeam(id); broadcast(lobbyPayload()); }
function hostKick(id) { if (!N.host || id === UID || !N.players[id]) return; sendTo(id, { t: 'kick', why: 'You were removed from the party by the leader.' }); dropPlayer(id, 'kicked'); N.ref.child('members/' + id).remove().catch(() => { }); }
function dropPlayer(id, why) {
  if (!N.players[id]) return; delete N.players[id]; N.order = N.order.filter(x => x !== id); delete N.alive[id]; N.ref.child('pos/' + id).remove().catch(() => { });
  if (N.inMatch) { broadcast({ t: 'left', id }); const tm = teamSizes(); const teamsLeft = new Set(N.order.map(i => tm ? N.players[i].team : i)); if (N.order.length < 2 || teamsLeft.size < 2) { N.inMatch = false; broadcast({ t: 'end', scores: N.scores, kills: N.kills, why: 'Not enough players left.', w: N.order.length ? scoreKeyId(N.order[0]) : null }); broadcast(lobbyPayload()); } else hostCheckRound(); }
  else { autoTeams(); broadcast(lobbyPayload()); }
  void why;
}
function hostStart() {
  if (!N.host) return; const why = canStart(); if (why) { toast(why); return; }
  const tm = teamSizes(); N.teamMode = !!tm; N.inMatch = true; N.scores = {}; N.kills = {}; N.round = 0; N.evs = []; N.mid = N.code + '_' + Date.now().toString(36);
  if (tm) { N.scores.T0 = 0; N.scores.T1 = 0; } else N.order.forEach((id, i) => { N.players[id].team = i; N.scores[id] = 0; });
  N.map = N.cfg.map !== 'rotate' && MAPS[N.cfg.map] ? N.cfg.map : MAPKEYS[Math.floor(Math.random() * MAPKEYS.length)];
  hostRound(true);
}
const scoreKeyId = id => N.teamMode ? 'T' + N.players[id].team : id;
function hostRound(first) {
  N.round++; if (!first && N.cfg.map === 'rotate') N.map = MAPKEYS.filter(k => k !== N.map)[Math.floor(Math.random() * (MAPKEYS.length - 1))];
  buildMap(N.map);
  let newEv = false; if (N.cfg.ev !== 'off' && (N.cfg.ev === 'chaos' || N.round % 2 === 1)) { N.evs = rollEvents(N.evs, N.cfg.ev === 'chaos'); newEv = true; } if (N.cfg.ev === 'off' || N.ranked) N.evs = [];
  N.alive = {}; for (const id of N.order) N.alive[id] = true; N.shots = {}; N.roundOver = false; N.roundStart = Date.now();
  const spawns = makeSpawns(N.order.map(id => ({ id, team: N.players[id].team })), N.teamMode);
  clearTimeout(N.rTimer); const rn = N.round; N.rTimer = setTimeout(() => { if (N.inMatch && N.round === rn) hostEndRound(null); }, (ROUND_T + 3.2) * 1000);
  broadcast({ t: 'round', mid: N.mid, n: N.round, first: !!first, newEv, map: N.map, evs: N.evs, spawns, scores: N.scores, kills: N.kills, cfg: { teamMode: N.teamMode, first: N.cfg.first, hideTags: !!N.cfg.tags, ranked: N.ranked, mode: N.cfg.mode }, players: Object.fromEntries(N.order.map((id, i) => [id, { n: N.players[id].n, team: N.players[id].team, look: N.players[id].look, col: PCOL[i % 8] }])) });
}
function hostCheckRound() {
  if (!N.inMatch || N.roundOver) return;
  const alive = new Set(N.order.filter(id => N.alive[id]).map(scoreKeyId)); if (alive.size > 1) return;
  hostEndRound([...alive][0]);
}
function hostEndRound(w) {
  if (N.roundOver) return; N.roundOver = true; clearTimeout(N.rTimer); if (w) N.scores[w]++;
  broadcast({ t: 'rend', w: w || null, scores: N.scores, draw: !w });
  setTimeout(() => {
    N.roundOver = false; if (!N.inMatch) return;
    const top = Object.keys(N.scores).find(k => N.scores[k] >= N.cfg.first);
    if (top) { N.inMatch = false; for (const id of N.order) N.players[id].ready = id === UID; broadcast({ t: 'end', w: top, scores: N.scores, kills: N.kills, mid: N.mid }); broadcast(lobbyPayload()); }
    else hostRound(false);
  }, 3000);
}
// ---------- host: anti-cheat checks for every hit ----------
function hostValidHit(from, m) {
  const p = N.players[from], v = N.players[m.v]; if (!N.inMatch || N.roundOver || !p || !v || from === m.v) return false;
  if (!N.alive[from] || !N.alive[m.v]) return false;
  if (Date.now() - N.roundStart < 2800) return false; // no shots during the countdown
  if (N.teamMode && p.team === v.team) return false;
  if (N.evs.includes('hs') && !m.hs) return false;
  const sh = (N.shots || {})[from]; if (!sh || sh.used || Date.now() - sh.t > 1500) return false; // every hit must follow a real shot
  const tr = N.track[from], tv = N.track[m.v]; if (from === UID || m.v === UID) { /* host's own position comes from P */ }
  const A = from === UID ? { x: P.x, z: P.z, y: P.y, yaw: P.yaw, lean: P.lean, sus: 0 } : tr; const V = m.v === UID ? { x: P.x, z: P.z, y: P.y, yaw: P.yaw, lean: P.lean } : tv;
  if (!A || !V) return false; if (A.sus && Date.now() - A.sus < 1500) return false; // teleport / speed hack
  const s = N.evs.includes('tiny') ? .62 : 1;
  // the shot's end point must be near the victim (or explosion radius)
  const b = sh.b; const dB = Math.hypot(b[0] - V.x, b[2] - V.z); if (dB > (N.evs.includes('explosive') ? 3.4 : 2.6)) return false;
  const head = N.evs.includes('bighead') ? 1.3 : 1.45; // a headshot must actually land at head height
  if (!N.evs.includes('explosive') && (b[1] < (V.y || 0) - .3 || b[1] > (V.y || 0) + 2.6 * s)) return false;
  if (m.hs && b[1] < (V.y || 0) + head * s) m.hs = false;
  if (N.evs.includes('explosive')) { sh.used = true; return true; }
  // line of sight from the shooter (with lean) to some part of the victim, using the same cover boxes everyone has
  const eyes = [0, -1, 1].map(l => ({ x: A.x + Math.cos(A.yaw) * l * .5, y: (A.y || 0) + 1.62 * s, z: A.z - Math.sin(A.yaw) * l * .5 }));
  const pts = [1.7, 1.25, .6].map(h => ({ x: V.x + Math.cos(V.yaw || 0) * (V.lean || 0) * .45, y: (V.y || 0) + h * s, z: V.z - Math.sin(V.yaw || 0) * (V.lean || 0) * .45 }));
  for (const e of eyes) for (const q of pts) if (segHit(e.x, e.y, e.z, q.x, q.y, q.z, .25) > 1) { sh.used = true; return true; }
  return false;
}
function hostHandle(from, m) {
  if (!m || typeof m !== 'object') return; const p = N.players[from];
  if (m.t === 'hello') {
    if (p) { p.n = cleanName(m.n); p.look = cleanLook(m.look); p.joined = Date.now(); verifyLook(from); if (N.inMatch && N.lastRound) sendTo(from, Object.assign({}, N.lastRound, { late: true, alive: N.alive })); broadcast(lobbyPayload()); return; }
    if (N.order.length >= MAXP) { sendTo(from, { t: 'kick', why: 'Party is full (8 max).' }); return; }
    if (N.ranked && N.order.length >= 2) { sendTo(from, { t: 'kick', why: 'That ranked match is full.' }); return; }
    addPlayer(from, m.n, m.look); verifyLook(from); if (N.ranked) N.players[from].ready = true;
    if (N.inMatch) { if (N.teamMode) { const c = [0, 0]; for (const id of N.order) if (id !== from) c[N.players[id].team]++; N.players[from].team = c[0] <= c[1] ? 0 : 1; } else N.players[from].team = N.order.length; N.alive[from] = false; if (!N.teamMode) N.scores[from] = 0; if (N.lastRound) sendTo(from, Object.assign({}, N.lastRound, { late: true, alive: N.alive })); }
    broadcast(lobbyPayload()); broadcast({ t: 'chat', from: '', s: N.players[from].n + ' joined the party.' });
    if (N.ranked && N.order.length === 2 && !N.inMatch) setTimeout(() => { if (N.host && !N.inMatch && N.order.length === 2) hostStart(); }, 1500);
    return;
  }
  if (!p) return;
  if (m.t === 'hello' || m.t === 'look') verifyLook(from);
  if (m.t === 'ready') { p.ready = !!m.v; broadcast(lobbyPayload()); return; }
  if (m.t === 'look') { p.look = cleanLook(m.look); broadcast(lobbyPayload()); return; }
  if (m.t === 'team') { if (!N.inMatch && teamSizes()) { moveTeam(from); broadcast(lobbyPayload()); } return; }
  if (m.t === 'chat') { const s = String(m.s || '').slice(0, 80).trim(); if (!s) return; const now = Date.now(); if (now - (p.lastChat || 0) < 700) return; p.lastChat = now; broadcast({ t: 'chat', from, n: p.n, s }); return; }
  if (m.t === 'shot' && Array.isArray(m.a) && Array.isArray(m.b) && m.a.length === 3 && m.b.length === 3) {
    if (!N.inMatch || !N.alive[from]) return; N.shots = N.shots || {}; const prev = N.shots[from]; const minGap = N.evs.includes('double') || N.evs.includes('rapid') ? 180 : 1000;
    if (prev && Date.now() - prev.t < minGap) return; // fire-rate check
    N.shots[from] = { t: Date.now(), b: m.b.map(Number), used: false };
    broadcast({ t: 'shot', a: m.a.map(Number), b: m.b.map(Number), k: typeof m.k === 'string' && ITEMS['g_' + m.k] ? m.k : 'field', from }); return;
  }
  if (m.t === 'hit') {
    if (!hostValidHit(from, m)) return;
    N.alive[m.v] = false; N.kills[from] = (N.kills[from] || 0) + 1;
    broadcast({ t: 'kill', k: from, v: m.v, hs: !!m.hs, f: m.f ? 1 : 0 }); hostCheckRound(); return;
  }
}

// skins/name come from the player's saved profile (the database rules make sure they own them), not from what their client claims
function verifyLook(id) {
  if (!db || id === UID) return;
  db.ref('users/' + id).once('value').then(sn => { const v = sn.val(); const p = N.players[id]; if (!v || !p || !N.host) return; const L = cleanLook(v.eq), n = cleanName(v.name); if (JSON.stringify(L) !== JSON.stringify(p.look) || n !== p.n) { p.look = L; p.n = n; broadcast(lobbyPayload()); } }).catch(() => { });
}
// ---------- everyone: messages from the leader ----------
function clientHandle(m) {
  if (!m || typeof m !== 'object') return;
  switch (m.t) {
    case 'kick': leaveParty(true).then(() => { if (MATCH && MATCH.online) endMatchCleanup(); openLobbyUI(); toast(m.why || 'Removed from party.'); }); return;
    case 'lobby': {
      N.cfg = Object.assign(N.cfg, m.cfg || {}); N.hostId = m.host || N.hostId;
      if (!N.host) { N.order = Array.isArray(m.order) ? m.order.slice(0, MAXP) : []; const pl = {}; for (const id of N.order) { const q = (m.players || {})[id] || {}; pl[id] = { n: cleanName(q.n), look: cleanLook(q.look), ready: !!q.ready, team: q.team | 0 }; } N.players = pl; }
      if (!m.inMatch && MATCH && MATCH.online && state !== 'over') { endMatchCleanup(); openLobbyUI(); }
      renderParty(); return;
    }
    case 'rehello': if (!N.host) netSend({ t: 'hello', n: PROF.name, look: PROF.eq }); return;
    case 'abort': if (MATCH && MATCH.online) { endMatchCleanup(); openLobbyUI(); toast(m.why || 'Match ended.'); } return;
    case 'chat': N.chat.push({ n: m.n || '', s: String(m.s || '').slice(0, 80), sys: !m.from }); if (N.chat.length > 30) N.chat.shift(); renderChat(); return;
    case 'round': onRound(m); return;
    case 'shot': if (m.from !== UID && Array.isArray(m.a) && Array.isArray(m.b) && MATCH) showShot(m.a, m.b, m.k, m.from); return;
    case 'kill': if (!MATCH) return; { const k = ACT.get(m.k), v = ACT.get(m.v); const dist = k && v ? Math.hypot(k.x - v.x, k.z - v.z) : 0; onKillShown(m.k, m.v, m.hs, { slide: !!m.f, dist }); } return;
    case 'rend': if (!MATCH) return; MATCH.scores = Object.assign({}, m.scores); state = 'between'; aimHeld = false; renderHud();
      { const me = meAct(); const mine = m.w && me && m.w === scoreKey(me); if (mine) { reward('round'); challenge('rounds', 1); sfx('streak'); } banner(m.w ? (mine ? 'ROUND WON' : scoreLabel(m.w).toUpperCase() + ' TAKES THE ROUND') : m.draw ? "TIME'S UP — NO WINNER" : 'NOBODY SURVIVED', mine ? '#7fe08a' : '#ff6b5b'); }
      return;
    case 'left': { const a = ACT.get(m.id); if (a) { if (a.mesh) removePerson(a.mesh); ACT.delete(m.id); } renderHud(); return; }
    case 'end': onEnd(m); return;
  }
}
function onRound(m) {
  if (!m.players || !m.players[UID] && !m.late) return;
  N.lastRound = N.host ? Object.assign({}, m) : N.lastRound;
  const fresh = !MATCH || !MATCH.online || m.first || m.late && !MATCH;
  if (fresh) {
    clearActors(); MYID = UID;
    for (const id in m.players) { const q = m.players[id]; addActor({ id, name: cleanName(q.n), team: q.team | 0, look: cleanLook(q.look), col: q.col, remote: id !== UID }); }
    if (m.map && MAPS[m.map]) buildMap(m.map);
    beginMatch({ online: true, teamMode: !!m.cfg.teamMode, scores: Object.assign({}, m.scores), kills: Object.assign({}, m.kills), first: m.cfg.first, hideTags: !!m.cfg.hideTags, ranked: !!m.cfg.ranked, mid: m.mid, mode: m.cfg.mode });
    refreshTags();
    if (m.cfg.ranked && m.first) armForfeit(m.mid, Object.keys(m.players).find(id => id !== UID));
  } else {
    for (const id in m.players) if (!ACT.has(id)) { const q = m.players[id]; addActor({ id, name: cleanName(q.n), team: q.team | 0, look: cleanLook(q.look), col: q.col, remote: id !== UID }); }
    for (const id of [...ACT.keys()]) if (!m.players[id]) { const a = ACT.get(id); if (a.mesh) removePerson(a.mesh); ACT.delete(id); }
    const prev = MAPK; if (m.map && MAPS[m.map]) buildMap(m.map); if (prev !== MAPK) ambience(MP.amb);
    MATCH.scores = Object.assign({}, m.scores); MATCH.kills = Object.assign({}, m.kills); refreshTags();
  }
  MATCH.round = m.n; applyEvents(m.evs || []);
  placeAll(m.spawns || {});
  if (m.late) { P.alive = false; for (const a of ACT.values()) if (a.id !== UID && m.alive && m.alive[a.id] === false) { a.alive = false; if (a.mesh) setDead(a.mesh, true); } }
  startCount(); roundIntro(!m.first, !!m.newEv); renderHud(); teamHint();
}
function onEnd(m) {
  if (!MATCH) return; MATCH.scores = Object.assign({}, m.scores || MATCH.scores); MATCH.kills = Object.assign({}, m.kills || MATCH.kills);
  const me = meAct(), won = !!(me && m.w && m.w === scoreKey(me));
  reward(won ? 'win' : 'loss'); challenge('matches', 1); if (won) challenge('wins', 1);
  let extra = m.why ? `<div class="sub">${esc(m.why)}</div>` : '';
  if (MATCH.ranked && m.mid) {
    disarmForfeit(m.mid);
    if (won) { extra += `<div class="rkchg" id="rkchg">Claiming ranked points…</div>`; claimLater(m.mid); }
    else { const opp = [...ACT.keys()].find(id => id !== UID); writeResult(m.mid, opp).then(() => applyRankLoss(m.mid)).then(() => { const el = $('rkchg'); if (el) el.textContent = `−${RANK_LOSS} RP · ${rankOf(PROF.rk.rp).n}`; }); extra += `<div class="rkchg" id="rkchg">−${RANK_LOSS} RP</div>`; }
  }
  showResults(won, extra);
}
async function claimLater(mid) { for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 1500)); try { if (await claimRankWin(mid)) { const el = $('rkchg'); if (el) el.textContent = `+${RANK_WIN} RP · ${rankOf(PROF.rk.rp).n}`; return; } } catch (e) { } } const el = $('rkchg'); if (el) el.textContent = 'Your opponent never confirmed the result, so no RP changed.'; }
// if a ranked player closes the tab mid-match, the server records it as their loss
function armForfeit(mid, opp) { if (!db || !UID || !opp) return; try { db.ref('results/' + mid).onDisconnect().set({ w: opp, l: UID, t: TS() }); } catch (e) { } }
function disarmForfeit(mid) { try { db.ref('results/' + mid).onDisconnect().cancel(); } catch (e) { } }
function forfeitRanked() { const mid = MATCH && MATCH.mid, opp = [...ACT.keys()].find(id => id !== UID); if (mid && opp) { disarmForfeit(mid); writeResult(mid, opp).then(() => applyRankLoss(mid)); } }

// ---------- ranked matchmaking ----------
const Q = { on: false, t0: 0, subs: [] };
async function enterQueue() {
  if (!db || !UID) { toast('Sign in to play ranked.'); return; }
  await leaveParty(true); Q.on = true; Q.t0 = Date.now();
  const me = db.ref('queue/' + UID); await me.set({ n: PROF.name, rp: PROF.rk.rp || 0, t: TS() }).catch(() => { }); me.onDisconnect().remove();
  const onMatch = s => { const code = s.val(); if (code && Q.on) { leaveQueue(true); joinParty(code, { ranked: true }).then(ok => { if (ok) { netSend({ t: 'ready', v: true }); renderParty(); } }); } };
  me.child('match').on('value', onMatch); Q.subs.push([me.child('match'), 'value', onMatch]);
  const onQ = async s => {
    if (!Q.on) return; const v = s.val() || {}; const now = srvNow();
    const others = Object.keys(v).filter(id => id !== UID && !v[id].match && now - (v[id].t || 0) < 180000);
    if (!others.length) return;
    // pair with the closest rank; the player with the smaller id creates the match so only one party is made
    const myRp = PROF.rk.rp || 0; others.sort((a, b) => Math.abs((v[a].rp || 0) - myRp) - Math.abs((v[b].rp || 0) - myRp));
    const opp = others[0]; if (UID > opp) return;
    Q.on = false; leaveQueue(true);
    const ok = await createParty({ mode: 'teams', ta: 1, tb: 1, first: 5, ev: 'off', tags: false, map: 'rotate' }); if (!ok) return; N.ranked = true;
    db.ref('queue/' + opp + '/match').set(N.code).catch(() => { });
    renderParty();
  };
  db.ref('queue').on('value', onQ); Q.subs.push([db.ref('queue'), 'value', onQ]);
  renderQueue();
}
function leaveQueue(silent) { Q.on = false; for (const [r, e, f] of Q.subs) r.off(e, f); Q.subs = []; if (db && UID) db.ref('queue/' + UID).remove().catch(() => { }); if (!silent) renderQueue(); else renderQueue(); }
