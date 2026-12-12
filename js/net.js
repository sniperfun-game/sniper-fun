// Firebase: Google sign-in, profile (coins/stats/items), leaderboards
'use strict';
const FB_CONFIG = {
  apiKey: 'AIzaSyA5-5Yvy8IBtXxE82bhJdm-QuHq5_ACHJI',
  appId: '1:124076047382:web:adde9d45ca516394fa0937',
  authDomain: 'sniper-fun.firebaseapp.com',
  databaseURL: 'https://sniper-fun-default-rtdb.firebaseio.com',
  projectId: 'sniper-fun'
};
let db = null, auth = null, UID = null, srvOff = 0, OFFLINE = false;
const TS = () => firebase.database.ServerValue.TIMESTAMP;
const srvNow = () => Date.now() + srvOff;
try {
  firebase.initializeApp(FB_CONFIG); db = firebase.database(); auth = firebase.auth();
  db.ref('.info/serverTimeOffset').on('value', s => { srvOff = s.val() || 0; });
} catch (e) { console.warn('firebase init failed', e); }

// ---------- profile ----------
const newProfile = name => ({
  name: name || 'Player', coins: 300, ct: 0, t: 0,
  owned: { c_ray: 1, c_mia: 1, h_none: 1, h_cap: 1, g_field: 1 },
  eq: { c: 'ray', h: 'none', g: 'field' },
  stats: { kills: 0, deaths: 0, wins: 0, matches: 0, hs: 0, xp: 0, st: 0 },
  rk: { rp: 0, m: '', w: 0, l: 0 },
  pass: { p: 0, f: 0, q: 0 },
  daily: { d: 0, p: [0, 0, 0], c: [0, 0, 0] }
});
let PROF = newProfile('Player');
let pendCoins = 0; const pendStats = { kills: 0, deaths: 0, wins: 0, matches: 0, hs: 0, xp: 0 };
let wq = Promise.resolve(); // serialize writes so the rules always see the latest values
const uref = () => db.ref('users/' + UID);
function qWrite(fn) { wq = wq.then(fn).catch(e => { console.warn('save failed', e && e.code || e); }); return wq; }
function offlineSave() { try { localStorage.setItem('sf2offline', JSON.stringify(PROF)); } catch (e) { } }
function saveFields(obj) {
  if (OFFLINE) { offlineSave(); return Promise.resolve(); }
  if (!UID || !db) return Promise.resolve();
  return qWrite(() => uref().update(Object.assign({}, obj, { t: TS() })));
}
let saveTimer = 0;
function saveSoon(fields) { clearTimeout(saveTimer); saveTimer = setTimeout(() => saveFields(fields || { name: PROF.name, eq: PROF.eq, owned: PROF.owned, pass: PROF.pass, daily: PROF.daily }), 600); }
const coinsShown = () => PROF.coins + pendCoins;
function giveCoins(n) { n = Math.round(n); if (n > 0) { pendCoins += n; refreshCoins(); } }
function addStat(k, n) { if (k in pendStats) pendStats[k] += n; if (k === 'xp') onXpChange(); }
// try to sync pending coin + stat gains (the database rules only allow small, spaced-out gains)
const COIN_GAP = 61000, COIN_MAX = 400, STAT_GAP = 61000;
let flushing = false;
function flush() {
  if (OFFLINE) { if (pendCoins) { PROF.coins += pendCoins; pendCoins = 0; refreshCoins(); } for (const k in pendStats) { PROF.stats[k] = (PROF.stats[k] || 0) + pendStats[k]; pendStats[k] = 0; } offlineSave(); return; }
  if (!UID || !db || flushing) return; const now = srvNow();
  if (pendCoins > 0 && now - (PROF.ct || 0) > COIN_GAP + 1500) {
    const amt = Math.min(COIN_MAX, pendCoins), nc = PROF.coins + amt; flushing = true;
    qWrite(() => uref().update({ coins: nc, ct: TS(), t: TS() }).then(() => { PROF.coins = nc; PROF.ct = srvNow(); pendCoins -= amt; refreshCoins(); })).finally(() => { flushing = false; });
    return;
  }
  // kills / headshots / wins only sync together with a finished match (the database rules require it)
  const ready = pendStats.xp > 0 || pendStats.deaths > 0 || pendStats.matches > 0;
  if (ready && now - (PROF.stats.st || 0) > STAT_GAP + 1500) {
    const ns = Object.assign({}, PROF.stats), take = { xp: Math.min(2500, pendStats.xp), deaths: Math.min(40, pendStats.deaths), matches: 0, kills: 0, hs: 0, wins: 0 };
    if (pendStats.matches > 0) { take.matches = 1; take.kills = Math.min(40, pendStats.kills); take.hs = Math.min(take.kills, pendStats.hs, 40); take.wins = Math.min(1, pendStats.wins); }
    for (const k in take) ns[k] = (ns[k] || 0) + take[k];
    ns.st = TS(); flushing = true;
    qWrite(() => uref().update({ stats: ns, t: TS() }).then(() => { for (const k in take) { PROF.stats[k] = (PROF.stats[k] || 0) + take[k]; pendStats[k] -= take[k]; } PROF.stats.st = srvNow(); })).finally(() => { flushing = false; });
  }
}
setInterval(flush, 3000);
addEventListener('beforeunload', () => flush());
const statOf = k => (PROF.stats[k] || 0) + (pendStats[k] || 0);
async function spendCoins(price, extra) {
  if (OFFLINE) { flush(); if (PROF.coins < price) return { ok: false, why: 'Not enough coins.' }; PROF.coins -= price; for (const k in extra || {}) { const [a, b] = k.split('/'); if (a === 'owned') PROF.owned[b] = 1; if (a === 'pass') PROF.pass[b] = extra[k]; } offlineSave(); refreshCoins(); return { ok: true }; }
  if (PROF.coins < price) { return { ok: false, why: pendCoins > 0 && PROF.coins + pendCoins >= price ? `${pendCoins} coins are still syncing — try again in a few seconds.` : 'Not enough coins.' } }
  const nc = PROF.coins - price; let ok = true, why = '';
  await qWrite(() => uref().update(Object.assign({ coins: nc, t: TS() }, extra || {})).then(() => { PROF.coins = nc; }).catch(e => { ok = false; why = 'Could not reach the server. Try again.'; throw e; }));
  refreshCoins(); return { ok, why };
}

// ---------- sign-in ----------
let authResolve = null;
function signIn() {
  const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  return auth.signInWithPopup(p).catch(e => {
    if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) return auth.signInWithRedirect(p);
    throw e;
  });
}
function signOut() { try { auth.signOut(); } catch (e) { } location.reload(); }
async function loadProfile(user) {
  UID = user.uid; const ref = uref(); let snap;
  snap = await ref.once('value');
  let v = snap.val();
  if (!v) {
    // first time: start fresh, carry over coins + sniper skins from the old v1 save on this device
    let old = null; try { old = JSON.parse(localStorage.getItem('sniperFun') || 'null'); } catch (e) { }
    const clean = n => { n = String(n || '').replace(/[^A-Za-z0-9_ ]/g, '').trim().slice(0, 14).trim(); return n.length >= 2 ? n : ''; };
    const first = clean((user.displayName || '').split(' ')[0]) || clean(user.displayName) || clean((user.email || '').split('@')[0]);
    v = newProfile(clean(old && old.name) || first || 'Player');
    if (old) { v.coins = Math.min(1500, Math.max(300, old.coins | 0)); for (const id of (old.owned || [])) if (ITEMS['g_' + id]) v.owned['g_' + id] = 1; if (old.eq && ITEMS['g_' + old.eq]) v.eq.g = old.eq; }
    const w = Object.assign({}, v, { t: TS(), ct: 0 }); w.stats = Object.assign({}, v.stats, { st: 0 });
    try { await ref.set(w); }
    catch (e) { // old save data didn't pass the server checks: start completely fresh instead
      console.warn('profile create failed, retrying clean', e); v = newProfile(first || 'Player');
      const w2 = Object.assign({}, v, { t: TS(), ct: 0 }); w2.stats = Object.assign({}, v.stats, { st: 0 }); await ref.set(w2);
    }
    v.isNew = true;
  }
  PROF = Object.assign(newProfile(v.name), v); PROF.stats = Object.assign(newProfile().stats, v.stats || {}); PROF.rk = Object.assign(newProfile().rk, v.rk || {});
  PROF.pass = Object.assign(newProfile().pass, v.pass || {}); PROF.daily = Object.assign(newProfile().daily, v.daily || {}); PROF.owned = Object.assign({ c_ray: 1, c_mia: 1, h_none: 1, h_cap: 1, g_field: 1 }, v.owned || {}); for (const k in PROF.owned) if (!ITEMS[k]) delete PROF.owned[k];
  PROF.eq = Object.assign({ c: 'ray', h: 'none', g: 'field' }, v.eq || {});
  for (const s of ['c', 'h', 'g']) if (!PROF.owned[s + '_' + PROF.eq[s]]) PROF.eq[s] = { c: 'ray', h: 'none', g: 'field' }[s];
  return v.isNew;
}

// ---------- leaderboards (everyone, sorted client-side) ----------
let lbCache = null, lbTime = 0;
async function fetchBoard() {
  if (lbCache && Date.now() - lbTime < 45000) return lbCache;
  const s = await db.ref('users').orderByChild('stats/xp').limitToLast(2000).once('value');
  const rows = []; s.forEach(c => { const v = c.val() || {}; const st = v.stats || {}; rows.push({ uid: c.key, name: String(v.name || '?').slice(0, 14), kills: st.kills | 0, deaths: st.deaths | 0, wins: st.wins | 0, hs: st.hs | 0, xp: st.xp | 0, matches: st.matches | 0, rp: (v.rk && v.rk.rp) | 0, look: v.eq || {} }); });
  lbCache = rows; lbTime = Date.now(); return rows;
}

// ---------- ranked results (the LOSER writes the result; the winner can then claim RP) ----------
function writeResult(mid, winner) { if (!db || !UID) return Promise.resolve(); return db.ref('results/' + mid).set({ w: winner, l: UID, t: TS() }).catch(() => { }); }
async function claimRankWin(mid) {
  if (!db || !UID) return; const s = await db.ref('results/' + mid).once('value'); const v = s.val();
  if (!v || v.w !== UID || PROF.rk.m === mid) return false;
  const rk = { rp: (PROF.rk.rp || 0) + RANK_WIN, m: mid, w: (PROF.rk.w || 0) + 1, l: PROF.rk.l || 0, rt: TS() };
  let ok = false; await qWrite(() => uref().update({ rk, t: TS() }).then(() => { PROF.rk = Object.assign({}, rk); ok = true; return uref().child('rk/rt').once('value').then(sn => { PROF.rk.rt = sn.val(); }); })); return ok;
}
async function applyRankLoss(mid) { const rk = { rp: Math.max(0, (PROF.rk.rp || 0) - RANK_LOSS), m: mid, w: PROF.rk.w || 0, l: (PROF.rk.l || 0) + 1 }; if (PROF.rk.rt) rk.rt = PROF.rk.rt; await qWrite(() => uref().update({ rk, t: TS() }).then(() => { PROF.rk = rk; })); }

function startOffline() {
  OFFLINE = true; UID = null; let v = null; try { v = JSON.parse(localStorage.getItem('sf2offline') || 'null'); } catch (e) { }
  PROF = newProfile('Player'); if (v) { Object.assign(PROF, v); PROF.stats = Object.assign(newProfile().stats, v.stats || {}); PROF.owned = Object.assign(newProfile().owned, v.owned || {}); PROF.eq = Object.assign(newProfile().eq, v.eq || {}); PROF.pass = Object.assign(newProfile().pass, v.pass || {}); PROF.daily = Object.assign(newProfile().daily, v.daily || {}); }
  return !v;
}
