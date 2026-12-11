// 2D art: skin patterns, sniper pictures, icons
'use strict';
function hexP(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); x.fill(); }
function paintPattern(x, s, w, h, c, c2, seed) {
  const R = mulberry(seed);
  x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = c2; x.strokeStyle = c2;
  if (s === 'camo') for (let i = 0; i < w * h / 350; i++) { x.globalAlpha = .85; x.beginPath(); x.ellipse(R() * w, R() * h, 5 + R() * 16, 3 + R() * 9, R() * 3, 0, 7); x.fill(); }
  if (s === 'tiger') { x.lineWidth = h / 14; for (let i = 0; i < 10; i++) { const y = R() * h; x.beginPath(); x.moveTo(-5, y); x.bezierCurveTo(w * .3, y + R() * 30 - 15, w * .6, y + R() * 30 - 15, w + 5, y + R() * 20 - 10); x.stroke(); } }
  if (s === 'hex') { const r = Math.max(6, w / 14); let row = 0; for (let yy = 0; yy < h + r; yy += r * 1.5, row++) for (let xx = 0; xx < w + r; xx += r * 1.73) { x.globalAlpha = R() < .5 ? .9 : .3; hexP(x, xx + (row % 2 ? r * .87 : 0), yy, r * .85); } }
  if (s === 'carbon') for (let yy = 0; yy < h; yy += 6) for (let xx = 0; xx < w; xx += 6) { x.globalAlpha = ((xx + yy) / 6) % 2 ? .85 : .35; x.fillRect(xx, yy, 6, 6); }
  if (s === 'gradient') { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, c); g.addColorStop(1, c2); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < w * h / 200; i++) { x.globalAlpha = R() * .3; x.fillRect(R() * w, R() * h, 1.5, 1.5); } }
  if (s === 'stripes') { x.lineWidth = Math.max(4, w / 18); for (let i = -h; i < w + h; i += x.lineWidth * 2.2) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); } }
  if (s === 'circuit') { x.lineWidth = 2; x.globalAlpha = .9; for (let i = 0; i < w * h / 500; i++) { let px = R() * w, py = R() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 3; k++) { if (R() < .5) px += (R() - .5) * 40; else py += (R() - .5) * 40; x.lineTo(px, py); } x.stroke(); x.beginPath(); x.arc(px, py, 2.5, 0, 7); x.fill(); } }
  if (s === 'plaid') { x.globalAlpha = .55; const st = Math.max(10, w / 10); for (let i = 0; i < w; i += st) x.fillRect(i, 0, st * .4, h); for (let i = 0; i < h; i += st) x.fillRect(0, i, w, st * .4); }
  if (s === 'flame') { for (let i = 0; i < 14; i++) { const bx = R() * w; x.globalAlpha = .8; x.beginPath(); x.moveTo(bx - 14, h); x.quadraticCurveTo(bx - 8, h * (.4 + R() * .3), bx + (R() - .5) * 10, h * (.1 + R() * .4)); x.quadraticCurveTo(bx + 8, h * .6, bx + 14, h); x.fill(); } }
  if (s === 'ghillie') { x.lineWidth = 1.5; for (let i = 0; i < w * h / 25; i++) { x.globalAlpha = .7; x.strokeStyle = R() < .5 ? c2 : shadeHex(c, R() * .3 - .1); const px = R() * w, py = R() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - .5) * 6, py + 4 + R() * 6); x.stroke(); } }
  x.globalAlpha = 1;
}
function shadeHex(h, a) { const c = new THREE.Color(h); if (a < 0) c.multiplyScalar(1 + a); else c.lerp(new THREE.Color('#fff'), a); return '#' + c.getHexString(); }
function patCanvas(s, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; paintPattern(c.getContext('2d'), s.pat, w, c.height, s.c, s.c2, s.id.charCodeAt(0) * 131 + s.id.length); return c; }

// ---------- sniper side-view picture ----------
function sniperPaths(model) {
  const P = s => new Path2D(s);
  if (model === 'tactical') return {
    body: [P('M18 58 L70 52 L82 52 L82 46 L250 46 L250 64 L120 66 L112 70 L96 70 L92 64 L70 64 L60 78 L18 78 Z M30 62 L52 62 L56 72 L30 72 Z')],
    metal: [P('M250 49 L372 49 L372 59 L250 59 Z'), P('M372 46 L396 46 L396 62 L372 62 Z'), P('M140 66 L170 66 L176 98 L148 98 Z'), P('M100 66 L116 66 L112 96 L96 96 Z'), P('M82 40 L250 40 L250 46 L82 46 Z')],
    scope: P('M120 24 L250 24 L262 18 L270 18 L270 36 L262 36 L250 30 L120 30 L110 34 L100 34 L100 20 L110 20 Z'), rings: [[140, 30, 12, 12], [218, 30, 12, 12]], bolt: [192, 54]
  };
  if (model === 'heavy') return {
    body: [P('M10 54 L80 48 L270 46 L270 70 L130 72 L120 76 L100 76 L96 70 L70 70 L56 82 L10 82 Z M24 60 L48 60 L50 74 L24 74 Z')],
    metal: [P('M270 50 L362 50 L362 64 L270 64 Z'), P('M362 44 L398 44 L398 70 L362 70 Z M370 48 L376 48 L376 66 L370 66 Z M384 48 L390 48 L390 66 L384 66 Z'), P('M140 72 L184 72 L188 104 L144 104 Z'), P('M102 72 L120 72 L116 100 L98 100 Z'), P('M250 64 L256 64 L282 108 L276 110 Z M262 64 L268 64 L252 110 L246 108 Z'), P('M80 40 L270 40 L270 46 L80 46 Z')],
    scope: P('M112 20 L256 20 L268 12 L280 12 L280 36 L268 36 L256 28 L112 28 L100 32 L88 32 L88 16 L100 16 Z'), rings: [[134, 28, 14, 12], [224, 28, 14, 12]], bolt: [196, 58]
  };
  return {
    body: [P('M14 60 C40 54 60 50 84 52 L250 52 C262 52 268 56 268 62 L268 64 L130 66 C120 66 116 70 112 76 L98 76 C96 70 92 66 84 66 L70 66 C60 72 50 80 40 84 L14 84 Z')],
    metal: [P('M266 55 L384 55 L384 61 L266 61 Z'), P('M384 53 L398 53 L398 63 L384 63 Z'), P('M118 66 L140 66 L140 82 C136 88 124 88 118 82 Z'), P('M150 64 L170 64 L170 76 L150 76 Z')],
    scope: P('M118 26 L248 26 L260 20 L270 20 L270 40 L260 40 L248 34 L118 34 L108 38 L96 38 L96 22 L108 22 Z'), rings: [[140, 34, 10, 18], [214, 34, 10, 18]], bolt: [182, 58]
  };
}
const sniperCache = {};
function drawGunBase(g, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const k = Math.min(w / 430, h / 130); x.translate((w - 410 * k) / 2, (h - 120 * k) / 2); x.scale(k, k);
  const P = sniperPaths(g.model); const pat = patCanvas(g, 410, 120);
  const metalG = x.createLinearGradient(0, 40, 0, 110); metalG.addColorStop(0, '#4a4e55'); metalG.addColorStop(.5, '#22252a'); metalG.addColorStop(1, '#121417');
  x.fillStyle = metalG; for (const m of P.metal) x.fill(m);
  x.save(); for (const b of P.body) x.clip(b); x.drawImage(pat, 0, 0);
  const sh = x.createLinearGradient(0, 40, 0, 90); sh.addColorStop(0, 'rgba(255,255,255,.3)'); sh.addColorStop(.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = sh; x.fillRect(0, 0, 410, 120); x.restore();
  x.lineWidth = 1.4; x.strokeStyle = 'rgba(0,0,0,.6)'; for (const b of P.body) x.stroke(b);
  x.fillStyle = '#1a1c20'; for (const r of P.rings) x.fillRect(r[0], r[1], r[2], r[3]);
  const sg = x.createLinearGradient(0, 14, 0, 40); sg.addColorStop(0, '#5a5f68'); sg.addColorStop(.4, '#2a2d33'); sg.addColorStop(1, '#101216'); x.fillStyle = sg; x.fill(P.scope); x.stroke(P.scope);
  x.fillStyle = g.c2; x.globalAlpha = .7; x.fillRect(P.rings[0][0] + 30, P.rings[0][1] - 6, 26, 4); x.globalAlpha = 1;
  const lg = x.createRadialGradient(266, 29, 1, 266, 29, 9); lg.addColorStop(0, '#fff'); lg.addColorStop(.35, shadeHex(g.c2, .2)); lg.addColorStop(1, shadeHex(g.c2, -.4)); x.fillStyle = lg; x.beginPath(); x.ellipse(266, 29, 3.5, 8, 0, 0, 7); x.fill();
  x.strokeStyle = '#2a2d33'; x.lineWidth = 4; x.beginPath(); x.moveTo(P.bolt[0], P.bolt[1]); x.lineTo(P.bolt[0] + 8, P.bolt[1] + 14); x.stroke(); x.fillStyle = '#3a3e45'; x.beginPath(); x.arc(P.bolt[0] + 9, P.bolt[1] + 16, 5, 0, 7); x.fill();
  const ri = RORD.indexOf(g.r);
  if (ri >= 2) { // glowing energy seams on rare guns
    x.save(); for (const b of P.body) x.clip(b); x.globalCompositeOperation = 'lighter'; x.strokeStyle = g.r === 'Mythic' ? '#ffffff' : RAR[g.r]; x.lineWidth = 1.6; x.shadowColor = x.strokeStyle; x.shadowBlur = 8;
    x.beginPath(); x.moveTo(90, 60); x.lineTo(250, 58); x.moveTo(30, 70); x.lineTo(80, 64); x.stroke(); x.restore();
  }
  return c;
}
function star4(x, cx, cy, r, col) { x.save(); x.translate(cx, cy); x.fillStyle = col; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .22 : r; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.fill(); x.restore(); }
function sniperCanvas(g, w, h) {
  const key = g.id + w + 'x' + h; if (sniperCache[key]) return sniperCache[key];
  const base = drawGunBase(g, w, h), ri = RORD.indexOf(g.r);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const R = mulberry(hashStr(g.id)); const col = RAR[g.r], c2 = g.c2;
  if (ri >= 2) {
    // aura behind the rifle
    const ag = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * .5); ag.addColorStop(0, col + (ri >= 3 ? '88' : '55')); ag.addColorStop(1, col + '00'); x.fillStyle = ag; x.fillRect(0, 0, w, h);
    // glow silhouette (tinted + blurred copy)
    const t = document.createElement('canvas'); t.width = w; t.height = h; const tx = t.getContext('2d'); tx.drawImage(base, 0, 0); tx.globalCompositeOperation = 'source-in';
    if (g.r === 'Mythic') { const rg = tx.createLinearGradient(0, 0, w, 0); ['#ff3d7f', '#ffb21a', '#ffe14a', '#3dffb5', '#3dd0ff', '#b04dff'].forEach((cc, i) => rg.addColorStop(i / 5, cc)); tx.fillStyle = rg; } else tx.fillStyle = ri >= 3 ? c2 === '#3a0800' ? g.c : (g.r === 'Legendary' ? col : c2) : col;
    tx.fillRect(0, 0, w, h);
    x.filter = `blur(${Math.max(3, w / 70)}px)`; x.drawImage(t, 0, 0); if (ri >= 3) x.drawImage(t, 0, 0); x.filter = 'none';
    // speed streaks
    if (ri >= 3) { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const y = h * (.25 + R() * .5), l = w * (.15 + R() * .3), sx = R() * w; const sg = x.createLinearGradient(sx, 0, sx + l, 0); sg.addColorStop(0, col + '00'); sg.addColorStop(.5, col + 'aa'); sg.addColorStop(1, col + '00'); x.fillStyle = sg; x.fillRect(sx, y, l, Math.max(1, h / 90)); } x.globalCompositeOperation = 'source-over'; }
  }
  x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 8; x.shadowOffsetY = 4; x.drawImage(base, 0, 0); x.shadowColor = 'transparent';
  if (ri >= 1) { // sparkles
    x.globalCompositeOperation = 'lighter'; const n = [0, 8, 16, 26, 40][ri];
    for (let i = 0; i < n; i++) { const sc = g.r === 'Mythic' ? ['#ff3d7f', '#ffe14a', '#3dffb5', '#3dd0ff', '#ffffff'][i % 5] : (i % 3 ? col : '#ffffff'); const r = (R() * .012 + .004) * w * (R() < .2 ? 2.2 : 1); x.globalAlpha = .5 + R() * .5; star4(x, R() * w, h * .12 + R() * h * .76, r, sc); }
    if (g.r === 'Legendary' && ['dragon', 'lava', 'gold'].includes(g.id)) for (let i = 0; i < 30; i++) { x.globalAlpha = R(); x.fillStyle = R() < .5 ? '#ff8a1a' : '#ffd24a'; x.beginPath(); x.arc(R() * w, h * .3 + R() * h * .6, R() * w * .004 + 1, 0, 7); x.fill(); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  }
  if (ri >= 3) { // lens flare on the scope
    const k = Math.min(w / 430, h / 130), fx = (w - 410 * k) / 2 + 266 * k, fy = (h - 120 * k) / 2 + 29 * k; x.globalCompositeOperation = 'lighter';
    const fg = x.createRadialGradient(fx, fy, 0, fx, fy, w * .08); fg.addColorStop(0, '#ffffffcc'); fg.addColorStop(.2, col + '88'); fg.addColorStop(1, col + '00'); x.fillStyle = fg; x.fillRect(fx - w * .1, fy - w * .1, w * .2, w * .2); star4(x, fx, fy, w * .06, '#ffffffaa'); x.globalCompositeOperation = 'source-over';
  }
  return sniperCache[key] = c;
}
const sniperURL = (g, w, h) => { const k = 'u' + g.id + w + 'x' + h; return sniperCache[k] || (sniperCache[k] = sniperCanvas(g, w, h).toDataURL()); };

// ---------- icons (original cartoon style, inline SVG) ----------
const ICON = {
  coin: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#f5a623" stroke="#1a1208" stroke-width="2"/><circle cx="16" cy="16" r="10" fill="#ffd24a"/><path d="M11 15l3-4 2 3 2-3 3 4-2 5h-6z" fill="#f5a623"/></svg>',
  star: '<svg viewBox="0 0 32 32"><path d="M16 2l4.2 8.9 9.8 1.2-7.2 6.7 1.9 9.7L16 23.6 7.3 28.5l1.9-9.7L2 12.1l9.8-1.2z" fill="#ffcc33" stroke="#1a1208" stroke-width="2" stroke-linejoin="round"/></svg>',
  crown: '<svg viewBox="0 0 32 32"><path d="M3 10l6 6 7-10 7 10 6-6-3 16H6z" fill="#ffc21a" stroke="#1a1208" stroke-width="2" stroke-linejoin="round"/><rect x="6" y="24" width="20" height="4" fill="#e0901a" stroke="#1a1208" stroke-width="2"/></svg>',
  trophy: '<svg viewBox="0 0 32 32"><path d="M9 4h14v8a7 7 0 01-14 0z" fill="#ffc21a" stroke="#1a1208" stroke-width="2"/><path d="M9 7H4c0 5 3 7 6 7M23 7h5c0 5-3 7-6 7" fill="none" stroke="#1a1208" stroke-width="2"/><path d="M14 19h4v5h-4z" fill="#e0901a" stroke="#1a1208" stroke-width="2"/><rect x="9" y="24" width="14" height="5" rx="1" fill="#ffc21a" stroke="#1a1208" stroke-width="2"/></svg>',
  bolt: '<svg viewBox="0 0 32 32"><path d="M19 2L6 18h8l-3 12 15-18h-9z" fill="#29c5ff" stroke="#0a1a2a" stroke-width="2" stroke-linejoin="round"/></svg>',
  gift: '<svg viewBox="0 0 32 32"><rect x="4" y="12" width="24" height="16" rx="2" fill="#e0233a" stroke="#1a1208" stroke-width="2"/><rect x="3" y="9" width="26" height="6" rx="1" fill="#ff3d52" stroke="#1a1208" stroke-width="2"/><rect x="14" y="9" width="4" height="19" fill="#ffc21a" stroke="#1a1208" stroke-width="1.5"/><path d="M16 9c-3-6-9-5-7-1 1 2 5 1 7 1 2 0 6 1 7-1 2-4-4-5-7 1z" fill="#ffc21a" stroke="#1a1208" stroke-width="1.5"/></svg>',
  chest: '<svg viewBox="0 0 32 32"><path d="M4 13a12 8 0 0124 0v4H4z" fill="#c97a2a" stroke="#1a1208" stroke-width="2"/><rect x="4" y="16" width="24" height="12" rx="2" fill="#a85e1e" stroke="#1a1208" stroke-width="2"/><rect x="4" y="15" width="24" height="3" fill="#ffc21a" stroke="#1a1208" stroke-width="1.5"/><rect x="13" y="13" width="6" height="8" rx="1" fill="#ffc21a" stroke="#1a1208" stroke-width="1.5"/></svg>',
  gem: '<svg viewBox="0 0 32 32"><path d="M8 5h16l6 8-14 16L2 13z" fill="#4fe0ff" stroke="#0a1a2a" stroke-width="2" stroke-linejoin="round"/><path d="M2 13h28M12 5l-2 8 6 16 6-16-2-8" fill="none" stroke="#bff6ff" stroke-width="1.5"/></svg>',
  ticket: '<svg viewBox="0 0 32 32"><path d="M3 9h26v5a3 3 0 000 5v5H3v-5a3 3 0 000-5z" fill="#ffd24a" stroke="#1a1208" stroke-width="2" stroke-linejoin="round"/><path d="M11 13l3 3 5-5" fill="none" stroke="#e0901a" stroke-width="2.5"/></svg>',
  shield: '<svg viewBox="0 0 32 32"><path d="M16 2l12 4v9c0 7-5 12-12 15C9 27 4 22 4 15V6z" fill="#7a4cff" stroke="#1a1208" stroke-width="2"/><path d="M10 13l3 3 3-5 3 5 3-3-1 7H11z" fill="#ffd24a"/></svg>',
  clock: '<svg viewBox="0 0 32 32"><circle cx="16" cy="17" r="12" fill="#ffc21a" stroke="#1a1208" stroke-width="2"/><circle cx="16" cy="17" r="8.5" fill="#fff"/><path d="M16 11v6l4 3" stroke="#e0233a" stroke-width="2.5" fill="none" stroke-linecap="round"/><rect x="13" y="2" width="6" height="4" rx="1" fill="#ffc21a" stroke="#1a1208" stroke-width="1.5"/></svg>',
  skull: '<svg viewBox="0 0 32 32"><path d="M16 3C9 3 5 8 5 14c0 4 2 6 4 7v5h14v-5c2-1 4-3 4-7 0-6-4-11-11-11z" fill="#f2ece0" stroke="#1a1208" stroke-width="2"/><circle cx="11.5" cy="15" r="3" fill="#1a1208"/><circle cx="20.5" cy="15" r="3" fill="#1a1208"/><path d="M13 26v-3M16 26v-3M19 26v-3" stroke="#1a1208" stroke-width="1.5"/></svg>',
  target: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="#e0233a" stroke="#1a1208" stroke-width="2"/><circle cx="16" cy="16" r="9" fill="#fff"/><circle cx="16" cy="16" r="5" fill="#e0233a"/><path d="M16 1v8M16 23v8M1 16h8M23 16h8" stroke="#1a1208" stroke-width="2"/></svg>',
  user: '<svg viewBox="0 0 32 32"><circle cx="16" cy="11" r="6" fill="#ffd24a" stroke="#1a1208" stroke-width="2"/><path d="M5 29c0-7 5-11 11-11s11 4 11 11z" fill="#3d8bff" stroke="#1a1208" stroke-width="2"/></svg>',
  plus: '<svg viewBox="0 0 32 32"><path d="M16 6v20M6 16h20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  gear: '<svg viewBox="0 0 32 32"><path d="M13 2h6l1 4 3 2 4-1 3 5-3 3v3l3 3-3 5-4-1-3 2-1 4h-6l-1-4-3-2-4 1-3-5 3-3v-3L2 12l3-5 4 1 3-2z" fill="#9aa3ad" stroke="#1a1208" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="16" r="5" fill="#2a2f37" stroke="#1a1208" stroke-width="2"/></svg>',
  lock: '<svg viewBox="0 0 32 32"><path d="M10 14v-4a6 6 0 0112 0v4" fill="none" stroke="#1a1208" stroke-width="3"/><rect x="6" y="14" width="20" height="15" rx="2" fill="#9aa3ad" stroke="#1a1208" stroke-width="2"/></svg>'
};
const ic = (n, s) => `<i class="ic" style="width:${s || 20}px;height:${s || 20}px">${ICON[n]}</i>`;
