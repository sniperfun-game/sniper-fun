// Opening hours: the game only runs Monday–Friday, 7:30 AM – 2:40 PM Eastern.
// Uses the server's clock (Firebase / the website's own Date header), so changing the computer clock doesn't help.
'use strict';
const HOURS = { tz: 'America/New_York', days: [1, 2, 3, 4, 5], open: 7 * 60 + 30, close: 14 * 60 + 40, label: 'Monday – Friday · 7:30 AM – 2:40 PM (Eastern)' };
let hdrOff = null, fbTimeOk = false, SF_CLOSED = false, closeWarned = 0, OWNER = false;
// the owner (Jib Theory Google account) can always play, so the game can be tested after hours
const OWNER_EMAILS = ['jibtheory@gmail.com'];
function isOwner(u) { return !!u && u.emailVerified !== false && OWNER_EMAILS.includes(String(u.email || '').toLowerCase()); }
function setOwner(on) {
  OWNER = on; $('ownerTag').style.display = on ? '' : 'none';
  if (on && SF_CLOSED) { SF_CLOSED = false; $('closed').style.display = 'none'; if (typeof toast === 'function') toast('Owner test mode — the game is closed for everyone else right now.', 5000); }
}
try { if (auth) auth.onAuthStateChanged(u => setOwner(isOwner(u))); } catch (e) { }
$('ownerBtn').onclick = async () => {
  $('ownerMsg').textContent = 'Opening Google…';
  try { const r = await signIn(); const u = (r && r.user) || auth.currentUser; if (isOwner(u)) { $('ownerMsg').textContent = ''; setOwner(true); } else { $('ownerMsg').textContent = 'Only the owner can play outside open hours.'; try { await auth.signOut(); } catch (e) { } } }
  catch (e) { $('ownerMsg').textContent = 'Sign-in was closed — try again.'; }
};
const etFmt = new Intl.DateTimeFormat('en-US', { timeZone: HOURS.tz, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function etNow(ms) { const o = {}; for (const p of etFmt.formatToParts(new Date(ms))) o[p.type] = p.value; return { d: WD[o.weekday], m: (+o.hour % 24) * 60 + +o.minute }; }
function isOpenAt(ms) { const t = etNow(ms); return HOURS.days.includes(t.d) && t.m >= HOURS.open && t.m < HOURS.close; }
function trueNow() { return Date.now() + (fbTimeOk ? srvOff : hdrOff !== null ? hdrOff : 0); }
// minutes until the open/closed state flips
function nextFlip(ms) { const now = isOpenAt(ms); let t = Math.floor(ms / 60000) * 60000; for (let i = 0; i < 60 * 24 * 8; i++) { t += 60000; if (isOpenAt(t) !== now) return t; } return ms + 864e5; }
function fmtLeft(ms) { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return d ? `${d}d ${h}h ${m}m` : h ? `${h}h ${m}m ${String(ss).padStart(2, '0')}s` : `${m}m ${String(ss).padStart(2, '0')}s`; }

// server time from the page's own Date header (works even if Firebase is slow)
fetch(location.href.split('#')[0], { method: 'HEAD', cache: 'no-store' }).then(r => { const d = r.headers.get('date'); if (d) hdrOff = new Date(d).getTime() - Date.now(); }).catch(() => { });
try { if (db) db.ref('.info/serverTimeOffset').on('value', s => { if (typeof s.val() === 'number') fbTimeOk = true; }); } catch (e) { }

let flipAt = 0, lastOpen = null;
function closeGame() {
  SF_CLOSED = true; const c = $('closed'); c.style.display = 'flex';
  try { document.exitPointerLock(); } catch (e) { } try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { }
  try { if (typeof MATCH !== 'undefined' && MATCH) endMatchCleanup(); } catch (e) { }
  try { if (typeof N !== 'undefined' && N.ref) leaveParty(); } catch (e) { }
  try { if (typeof ambience === 'function') ambience(null); } catch (e) { }
}
function hoursTick() {
  const now = trueNow(), open = isOpenAt(now);
  if (open !== lastOpen || now >= flipAt) { flipAt = nextFlip(now); }
  if (!open && OWNER) { $('ownerTag').textContent = 'OWNER TEST MODE · closed for players'; }
  else if (!open) { if (!SF_CLOSED) closeGame(); $('clLeft').textContent = fmtLeft(flipAt - now); }
  else {
    if (SF_CLOSED) { location.reload(); return; }
    if (OWNER) $('ownerTag').textContent = 'OWNER';
    const left = flipAt - now; // warn before closing time
    if (left < 5 * 60000 && closeWarned < 1) { closeWarned = 1; if (typeof toast === 'function') toast('Sniper Fun closes in 5 minutes!', 5000); }
    if (left < 60000 && closeWarned < 2) { closeWarned = 2; if (typeof toast === 'function') toast('Closing in 1 minute — finish up!', 5000); }
  }
  lastOpen = open;
}
// wait a moment for the server clock, then check every second
setTimeout(() => { hoursTick(); setInterval(hoursTick, 1000); }, 1500);
