// Boot: loading screen → school check → Google sign-in → lobby, plus the main loop
'use strict';
let ldP = 0;
function ld(p, t) { ldP = Math.max(ldP, p); $('ldI').style.width = (ldP * 100).toFixed(0) + '%'; if (t) $('ldTxt').textContent = t; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
let tipI = Math.floor(Math.random() * TIPS.length); $('ldTip').textContent = 'TIP: ' + TIPS[tipI];
const tipTimer = setInterval(() => { tipI = (tipI + 1) % TIPS.length; $('ldTip').textContent = 'TIP: ' + TIPS[tipI]; }, 3500);

function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); fitScope(); }
addEventListener('resize', resize);
let last = performance.now(), fpsN = 0, fpsT = 0, slowT = 0, slowTold = false;
function loop(now) {
  requestAnimationFrame(loop); if (SF_CLOSED) { last = now; return; }
  let dt = Math.min(.05, (now - last) / 1000); last = now; if (SLOWMO > 0) { SLOWMO -= dt; dt *= .3; } T += dt;
  try {
    if (MATCH && state !== 'menu') {
      gameFrame(dt); updWorldFx(dt, T); updFx(dt); sky.position.copy(cam.position);
      if (subT > 0) { subT -= dt; if (subT <= 0) $('sub2').textContent = ''; }
      R.render(scene, cam);
    } else {
      lobbyFrame(dt); pumpPortraits(); R.render(lobbyScene, lobbyCam);
      if (UI.view === 'shop' || UI.view === 'play') { const tEl = $('shopTimer'); if (UI.view === 'shop' && tEl && Math.floor(T) !== Math.floor(T - dt)) tEl.innerHTML = `${ic('clock', 20)} New items in ${untilReset()}`; }
    }
  } catch (e) { console.error(e); }
  fpsN++; fpsT += dt; if (fpsT >= .5) { const f = Math.round(fpsN / fpsT); $('fps').textContent = f + ' FPS'; fpsN = 0; fpsT = 0;
    // running slow in a match? suggest Low graphics once (Chromebooks)
    if (MATCH && state === 'play' && SET.gfx !== 'low') { slowT = f < 28 ? slowT + .5 : Math.max(0, slowT - 1); if (slowT > 8 && !slowTold) { slowTold = true; toast('Running slow? Settings → Video → Low makes the game much smoother.', 6000); } } }
}

async function boot() {
  ld(.1, 'Starting engine…'); resize(); await nextFrame();
  ld(.25, 'Building maps…'); buildMap(MAPKEYS[Math.floor(Math.random() * MAPKEYS.length)]); await nextFrame();
  ld(.45, 'Suiting up characters…'); syncLobbyPeople(); R.compile(lobbyScene, lobbyCam); await nextFrame();
  ld(.6, 'Painting snipers…'); for (const g of GUNS.slice(0, 6)) sniperCanvas(g, 340, 160); await nextFrame();
  ld(.75, 'Connecting…');
  applySettings(); requestAnimationFrame(loop);
  await sleep(500); ld(1, 'Ready!'); await sleep(450);
  clearInterval(tipTimer); $('loading').style.transition = 'opacity .5s'; $('loading').style.opacity = 0; setTimeout(() => $('loading').remove(), 520);
  $('gate').style.display = 'flex';
}
$('gYes').onclick = () => location.replace('https://www.google.com');
$('gNo').onclick = () => { $('gate').remove(); audioInit(); sfx('ui'); afterGate(); };

let authed = false;
function afterGate() {
  if (!auth || FB_CONFIG.apiKey.startsWith('__') || /[?&]offline/.test(location.search)) { showSignin(true); return; }
  $('signin').style.display = 'flex'; $('gBtn').disabled = true; $('signErr').textContent = 'Checking sign-in…';
  let settled = false;
  auth.onAuthStateChanged(async user => {
    settled = true;
    if (user && !authed) { authed = true; await enterWithUser(user); }
    else if (!user) { $('gBtn').disabled = false; $('signErr').textContent = ''; }
  });
  setTimeout(() => { if (!settled) { $('gBtn').disabled = false; $('signErr').textContent = ''; } }, 6000);
}
function showSignin(offlineOnly) {
  $('signin').style.display = 'flex';
  if (offlineOnly) { $('signErr').innerHTML = 'Online sign-in is not available right now.'; offerOffline(); }
}
function offerOffline() {
  if ($('offBtn')) return; const b = document.createElement('button'); b.id = 'offBtn'; b.textContent = 'Play practice offline (no online, saves on this computer only)'; b.style.marginTop = '12px';
  b.onclick = async () => { const fresh = startOffline(); $('signin').style.display = 'none'; if (fresh) await askName(false); lastLvl = lvl(statOf('xp')); passClaim(); openLobbyUI(); toast('Offline mode — sign in to play with friends, ranked, shop sync and leaderboards.', 5000); };
  $('signin').querySelector('.card').appendChild(b);
}
$('gBtn').onclick = async () => {
  audioInit(); $('signErr').textContent = 'Opening Google…'; $('gBtn').disabled = true;
  try { const r = await signIn(); if (r && r.user && !authed) { authed = true; await enterWithUser(r.user); } }
  catch (e) {
    $('gBtn').disabled = false; const c = e && e.code || '';
    $('signErr').textContent = c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request' ? 'Sign-in was closed — try again.' : c === 'auth/unauthorized-domain' ? 'This website is not allowed to use Google sign-in yet.' : c === 'auth/network-request-failed' ? 'Could not reach Google — your network may be blocking it.' : 'Sign-in failed (' + (c || 'unknown') + ').';
    if (c === 'auth/network-request-failed' || c === 'auth/unauthorized-domain' || c === 'auth/internal-error') offerOffline();
  }
};
async function enterWithUser(user) {
  $('signErr').textContent = 'Loading your profile…';
  let fresh = false;
  try { fresh = await loadProfile(user); }
  catch (e) { console.error(e); authed = false; $('gBtn').disabled = false; $('signErr').textContent = 'Could not load your profile (' + (e && e.code || 'network') + ').'; offerOffline(); return; }
  $('signin').style.display = 'none';
  if (fresh) await askName(false);
  lastLvl = lvl(statOf('xp')); passClaim();
  openLobbyUI(); sfx('join'); startFriends();
  // rejoin a party after a reload / accidental tab close
  try { const last = JSON.parse(sessionStorage.getItem('sf2party') || 'null'); if (last && Date.now() - last.t < 10 * 60000) joinParty(last.code).then(ok => { if (ok) { UI.sel = 'party'; renderAll(); toast('Rejoined party ' + last.code); } }); } catch (e) { }
}
setInterval(() => { try { if (N.ref) sessionStorage.setItem('sf2party', JSON.stringify({ code: N.code, t: Date.now() })); else sessionStorage.removeItem('sf2party'); } catch (e) { } }, 2000);
boot();
