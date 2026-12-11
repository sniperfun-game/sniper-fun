// Friends: search players, friend requests, online status, one-click party invites (no codes)
'use strict';
const FR = { list: {}, pres: {}, reqs: {}, subs: [], started: false, invites: [], seenInv: new Set() };
function frSub(ref, ev, fn) { ref.on(ev, fn); FR.subs.push([ref, ev, fn]); }
function startFriends() {
  if (FR.started || !db || !UID) return; FR.started = true;
  // presence (who's online + which party they're in)
  const me = db.ref('presence/' + UID);
  const putPres = () => me.set({ n: PROF.name, on: 1, t: TS(), p: N.ref ? N.code : '', m: MATCH && MATCH.online ? 1 : 0 }).catch(() => { });
  frSub(db.ref('.info/connected'), 'value', s => { if (s.val() === true) { putPres(); me.onDisconnect().update({ on: 0, t: TS() }); } });
  let lastP = ''; setInterval(() => { const k = (N.ref ? N.code : '') + (MATCH && MATCH.online ? 'm' : ''); if (k !== lastP) { lastP = k; putPres(); } }, 2000);
  setInterval(putPres, 60000);
  frSub(db.ref('friends/' + UID), 'value', s => {
    const v = s.val() || {}; const old = FR.list; FR.list = v;
    for (const id in v) if (!old[id]) frSub(db.ref('presence/' + id), 'value', p => { FR.pres[id] = p.val() || {}; renderFriendsUI(); });
    renderFriendsUI();
  });
  frSub(db.ref('reqs/' + UID), 'value', s => { const v = s.val() || {}; const n = Object.keys(v).filter(k => !FR.reqs[k]); FR.reqs = v; if (n.length && FR.ready) { sfx('join'); toast((v[n[0]].n || 'Someone') + ' sent you a friend request!'); } renderFriendsUI(); if (state === 'menu') renderTop(); });
  frSub(db.ref('invites/' + UID), 'child_added', s => {
    const v = s.val() || {}; const from = s.key; s.ref.remove().catch(() => { });
    if (!v.c || srvNow() - (v.t || 0) > 120000 || FR.seenInv.has(from + v.c)) return; FR.seenInv.add(from + v.c);
    showInvite(from, v);
  });
  setTimeout(() => { FR.ready = true; }, 2500);
}
const isOnline = id => { const p = FR.pres[id]; return !!(p && p.on && srvNow() - (p.t || 0) < 150000); };
async function sendFriendReq(uid, name) {
  if (!db || !UID) { toast('Sign in to add friends.'); return; }
  if (uid === UID || FR.list[uid]) return;
  if (FR.reqs[uid]) { acceptReq(uid); return; } // they already asked you
  try { await db.ref('reqs/' + uid + '/' + UID).set({ n: PROF.name, t: TS() }); toast('Friend request sent to ' + name + '!'); sfx('buy'); }
  catch (e) { toast('Request already sent.'); }
}
async function acceptReq(uid) {
  const n = (FR.reqs[uid] || {}).n || 'Friend';
  try { await db.ref().update({ ['friends/' + UID + '/' + uid]: { n, t: TS() }, ['friends/' + uid + '/' + UID]: { n: PROF.name, t: TS() }, ['reqs/' + UID + '/' + uid]: null }); toast('You and ' + n + ' are now friends!'); sfx('lvl'); }
  catch (e) { toast('Could not accept — try again.'); }
}
function declineReq(uid) { db.ref('reqs/' + UID + '/' + uid).remove().catch(() => { }); }
function removeFriend(uid) { db.ref().update({ ['friends/' + UID + '/' + uid]: null, ['friends/' + uid + '/' + UID]: null }).catch(() => { }); }
async function inviteFriend(uid) {
  if (!N.ref) { const ok = await createParty(partyCfgFromPrac()); if (!ok) return; UI.sel = 'party'; renderAll(); }
  if (N.order.includes(uid)) { toast('They are already in your party.'); return; }
  try { await db.ref('invites/' + uid + '/' + UID).set({ n: PROF.name, c: N.code, t: TS() }); toast('Invite sent to ' + ((FR.list[uid] || {}).n || 'your friend') + '!'); sfx('ui'); }
  catch (e) { toast('Could not send the invite.'); }
}
function showInvite(from, v) {
  const box = document.createElement('div'); box.className = 'invite';
  box.innerHTML = `<div class="ivT">${ic('user', 20)} <b>${esc(cleanName(v.n))}</b> invited you to their party</div><div class="row"><button class="go" data-a="1">Join</button><button data-a="0">Decline</button></div><i class="ivBar"></i>`;
  $('invites').appendChild(box); sfx('join');
  const close = () => box.remove(); const tm = setTimeout(close, 30000);
  box.querySelector('[data-a="1"]').onclick = async () => {
    clearTimeout(tm); close();
    if (MATCH && MATCH.online && state !== 'menu') { toast('Finish your match first.'); return; }
    if (MATCH && state !== 'menu') endMatchCleanup();
    const ok = await joinParty(v.c); if (ok) { UI.sel = 'party'; openLobbyUI(); toast('Joined ' + cleanName(v.n) + "'s party!"); } else toast('That party is gone.');
  };
  box.querySelector('[data-a="0"]').onclick = () => { clearTimeout(tm); close(); };
}

// ---------- UI ----------
function friendRows(max) {
  const ids = Object.keys(FR.list).sort((a, b) => (isOnline(b) - isOnline(a)) || String(FR.list[a].n).localeCompare(FR.list[b].n));
  if (!UID) return '<div class="fine" style="margin:4px 0">Sign in with Google to add friends and play together.</div>';
  if (!ids.length) return '<div class="fine" style="margin:4px 0">No friends yet — tap <b>Add friends</b>.</div>';
  return ids.slice(0, max || 99).map(id => {
    const on = isOnline(id), p = FR.pres[id] || {}, inMine = N.ref && N.order.includes(id);
    const st = !on ? 'Offline' : p.m ? 'In a match' : p.p ? 'In a party' : 'Online';
    return `<div class="fr"><span class="dot ${on ? 'on' : ''}"></span><span class="fn">${esc(cleanName(FR.list[id].n))}<small>${st}</small></span>${inMine ? '<small class="fine" style="margin:0">In party</small>' : on ? `<button class="go sm" data-inv="${id}">Invite</button>` : ''}</div>`;
  }).join('');
}
function renderFriendsUI() {
  const el = $('frList'); if (el) el.innerHTML = friendRows(6);
  const n = Object.keys(FR.reqs).length; const b = $('frBadge'); if (b) { b.textContent = n; b.style.display = n ? '' : 'none'; }
  if ($('friendOv').classList.contains('on')) renderFriendOv();
}
let frTab = 'friends';
function openFriends(tab) { frTab = tab || (Object.keys(FR.reqs).length ? 'requests' : 'friends'); renderFriendOv(); $('friendOv').classList.add('on'); }
function renderFriendOv() {
  document.querySelectorAll('#frSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === frTab));
  const n = Object.keys(FR.reqs).length; $('frSeg').querySelector('[data-t="requests"]').textContent = 'Requests' + (n ? ` (${n})` : '');
  const B = $('frBody');
  if (!UID) { B.innerHTML = '<div class="sub">Sign in with Google to add friends.</div>'; return; }
  if (frTab === 'friends') { B.innerHTML = `<div class="frBig">${friendRows()}</div>`; B.querySelectorAll('.fr').forEach((r, i) => { const id = Object.keys(FR.list).sort((a, b) => (isOnline(b) - isOnline(a)) || String(FR.list[a].n).localeCompare(FR.list[b].n))[i]; if (id) { const x = document.createElement('button'); x.className = 'sm'; x.textContent = 'Remove'; x.onclick = () => { if (confirm('Remove ' + cleanName(FR.list[id].n) + ' from friends?')) removeFriend(id); }; r.appendChild(x); } }); return; }
  if (frTab === 'requests') { const ids = Object.keys(FR.reqs); B.innerHTML = ids.length ? ids.map(id => `<div class="fr"><span class="fn">${esc(cleanName(FR.reqs[id].n))}<small>wants to be friends</small></span><button class="go sm" data-acc="${id}">Accept</button><button class="sm" data-dec="${id}">Decline</button></div>`).join('') : '<div class="sub">No friend requests right now.</div>'; return; }
  B.innerHTML = `<input id="frSearch" maxlength="14" placeholder="Type a username…"><div id="frResults" class="frBig"></div><div class="fine">Search for your friends by their Sniper Fun username, then send a request. Once they accept, you can invite them to your party with one click.</div>`;
  const run = async () => {
    const q = $('frSearch').value.trim().toLowerCase(); const R = $('frResults'); if (q.length < 2) { R.innerHTML = ''; return; }
    R.innerHTML = '<div class="fine">Searching…</div>'; let rows = []; try { rows = await fetchBoard(); } catch (e) { R.innerHTML = '<div class="err">Could not search right now.</div>'; return; }
    const hits = rows.filter(r => r.uid !== UID && r.name.toLowerCase().includes(q)).sort((a, b) => (a.name.toLowerCase() === q ? -1 : 0) - (b.name.toLowerCase() === q ? -1 : 0) || b.xp - a.xp).slice(0, 25);
    R.innerHTML = hits.length ? hits.map(r => `<div class="fr"><span class="fn">${esc(r.name)}<small>LV ${lvl(r.xp)} · ${r.kills} kills · <span style="color:${rankOf(r.rp).c}">${rankOf(r.rp).n}</span></small></span>${FR.list[r.uid] ? '<small class="fine" style="margin:0">Friends</small>' : `<button class="go sm" data-add="${r.uid}" data-n="${esc(r.name)}">Add</button>`}</div>`).join('') : '<div class="fine">No players found with that name.</div>';
  };
  let tmr = 0; $('frSearch').oninput = () => { clearTimeout(tmr); tmr = setTimeout(run, 300); }; $('frSearch').focus();
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-inv],[data-acc],[data-dec],[data-add]'); if (!t) return;
  if (t.dataset.inv) { t.disabled = true; inviteFriend(t.dataset.inv).finally(() => setTimeout(() => { t.disabled = false; }, 3000)); }
  if (t.dataset.acc) acceptReq(t.dataset.acc); if (t.dataset.dec) declineReq(t.dataset.dec);
  if (t.dataset.add) { t.disabled = true; t.textContent = 'Sent'; sendFriendReq(t.dataset.add, t.dataset.n); }
});
$('frSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { frTab = b.dataset.t; renderFriendOv(); } });
