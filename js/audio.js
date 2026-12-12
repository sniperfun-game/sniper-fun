// Synthesized sound — no audio files needed
'use strict';
let AC = null, MG = null, SG = null, AG = null, UG = null, NB = null, ambNodes = [];
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    MG = AC.createGain(); MG.connect(AC.destination);
    SG = AC.createGain(); SG.connect(MG); AG = AC.createGain(); AG.connect(MG); UG = AC.createGain(); UG.connect(MG);
    NB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    audioVolumes();
  } catch (e) { AC = null; }
}
function audioVolumes() { if (!AC) return; const s = SET; MG.gain.value = s.vol; SG.gain.value = s.sfxVol; AG.gain.value = s.ambVol; UG.gain.value = s.uiVol; }
function env(g, t, a, p, d) { p = Math.max(p, .0003); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function noise(t, dur, type, freq, q, p, dec, dest) { const s = AC.createBufferSource(); s.buffer = NB; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q; const g = AC.createGain(); env(g, t, .002, p, dec); s.connect(f).connect(g).connect(dest || SG); s.start(t, Math.random() * 1.2); s.stop(t + dur); return f; }
function tone(t, type, f0, f1, p, dec, dest) { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dec); const g = AC.createGain(); env(g, t, .004, p, dec); o.connect(g).connect(dest || SG); o.start(t); o.stop(t + dec + .05); }
function sfx(n, a) {
  if (!AC) return; const t = AC.currentTime + .005; a = a === undefined ? 1 : a; const snowy = typeof MAPK !== 'undefined' && MAPK === 'snow';
  try {
    switch (n) {
      case 'shot': {
        noise(t, .4, 'lowpass', 7000, 0, .9 * a, .16); noise(t, .9, 'lowpass', 420, 0, .9 * a, .55); tone(t, 'sine', 130, 38, .9 * a, .4);
        const dl = AC.createDelay(); dl.delayTime.value = .28 + Math.random() * .08; const fb = AC.createGain(); fb.gain.value = .3; const eg = AC.createGain(); eg.gain.value = .38; dl.connect(fb).connect(dl); dl.connect(eg).connect(SG); noise(t, .6, 'lowpass', 800, 0, .45 * a, .45, dl); setTimeout(() => { try { fb.disconnect(); eg.disconnect(); } catch (e) { } }, 2500); break;
      }
      case 'bolt': noise(t + .3, .05, 'bandpass', 2600, 5, .4, .04); noise(t + .45, .07, 'bandpass', 1500, 4, .45, .06); noise(t + .7, .06, 'bandpass', 1800, 4, .45, .05); noise(t + .85, .05, 'bandpass', 3200, 5, .4, .04); break;
      case 'zoom': tone(t, 'sine', 300, 900, .05, .14); noise(t, .15, 'bandpass', 1400, 1, .07, .12); break;
      case 'unzoom': tone(t, 'sine', 800, 300, .04, .12); break;
      case 'step': noise(t, .08, snowy ? 'highpass' : 'lowpass', snowy ? 2200 + Math.random() * 800 : 500 + Math.random() * 500, 0, .22 * a, .06); noise(t + .02, .05, 'bandpass', 180, 2, .12 * a, .05); break;
      case 'slide': noise(t, .9, 'bandpass', snowy ? 2600 : 900, 1.2, .35, .8); noise(t, .5, 'lowpass', 300, 0, .25, .4); break;
      case 'jump': noise(t, .1, 'lowpass', 500, 0, .18, .08); break;
      case 'land': noise(t, .15, 'lowpass', 300, 0, .4 * a, .12); tone(t, 'sine', 90, 45, .3 * a, .12); break;
      case 'breath': noise(t, .7, 'bandpass', 900, .8, .05 * a, .6); break;
      case 'tired': noise(t, .5, 'bandpass', 700, .8, .09, .4); noise(t + .55, .5, 'bandpass', 600, .8, .07, .4); break;
      case 'hit': if (SET.hitSound) tone(t, 'triangle', 1900, 1700, .25, .05); break;
      case 'hs': if (SET.hitSound) { tone(t, 'sine', 1250, 0, .3, .55); tone(t + .04, 'sine', 1880, 0, .2, .6); } break;
      case 'kill': tone(t, 'sine', 85, 40, .6, .4); tone(t + .06, 'square', 440, 880, .05, .2); tone(t + .05, 'triangle', 1320, 1320, .14, .16); tone(t + .13, 'triangle', a > 1 ? 2093 : 1760, 0, .14, .35); noise(t, .25, 'highpass', 5000, 0, .05, .22); break;
      case 'death': tone(t, 'sawtooth', 220, 50, .14, .8); noise(t, .5, 'lowpass', 400, 0, .4, .4); break;
      case 'whiz': { const f = noise(t, .35, 'bandpass', 3200, 6, .35, .3); f.frequency.exponentialRampToValueAtTime(600, t + .3); break; }
      case 'impact': noise(t, .12, 'bandpass', 900 + Math.random() * 600, 2, .25 * a, .1); break;
      case 'ui': tone(t, 'triangle', 900, 1300, .07, .05, UG); break;
      case 'hover': tone(t, 'sine', 1400, 0, .02, .03, UG); break;
      case 'buy': [660, 990, 1320].forEach((f, i) => tone(t + i * .06, 'triangle', f, 0, .12, .25, UG)); noise(t, .3, 'highpass', 6000, 0, .06, .25, UG); break;
      case 'tick': tone(t, 'square', 500 + a * 50, 0, .05, .03, UG); break;
      case 'reveal': { const ns = [523, 659, 784, 1046, 1318, 1568, 2093]; for (let i = 0; i <= a + 1; i++) tone(t + i * .09, 'triangle', ns[i], 0, .16, .4, UG); if (a >= 3) noise(t + .3, 1, 'highpass', 5000, 0, .12, .8, UG); break; }
      case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(t + i * .12, 'triangle', f, 0, .18, .6, UG)); break;
      case 'lose': [392, 330, 262].forEach((f, i) => tone(t + i * .17, 'sawtooth', f, 0, .07, .5, UG)); break;
      case 'beep': tone(t, 'square', a > 1 ? 1200 : 700, 0, .09, a > 1 ? .4 : .15, UG); break;
      case 'streak': [660, 880, 1320].forEach((f, i) => tone(t + i * .07, 'square', f, 0, .07, .2, UG)); break;
      case 'lvl': [523, 784, 1046, 1568].forEach((f, i) => tone(t + i * .1, 'triangle', f, 0, .15, .5, UG)); break;
      case 'event': [392, 523, 784].forEach((f, i) => tone(t + i * .1, 'sawtooth', f, f * 1.01, .06, .3, UG)); break;
      case 'join': tone(t, 'triangle', 600, 900, .1, .15, UG); tone(t + .1, 'triangle', 900, 1200, .1, .2, UG); break;
      case 'boom': noise(t, .8, 'lowpass', 500, 0, .9, .7); tone(t, 'sine', 90, 30, .7, .6); break;
    }
  } catch (e) { }
}
function ambience(kind) {
  if (!AC) return; for (const n of ambNodes) { try { n.stop(); } catch (e) { } } ambNodes = [];
  if (!kind) return;
  try {
    const s = AC.createBufferSource(); s.buffer = NB; s.loop = true; const f = AC.createBiquadFilter(); const g = AC.createGain();
    const cfg = { wind: ['lowpass', 380, .05], rain: ['highpass', 1800, .05], sea: ['lowpass', 260, .07], city: ['bandpass', 220, .05], lava: ['lowpass', 140, .09], jungle: ['bandpass', 2600, .012], birds: ['lowpass', 500, .025] }[kind] || ['lowpass', 380, .04];
    f.type = cfg[0]; f.frequency.value = cfg[1]; g.gain.value = cfg[2]; s.connect(f).connect(g).connect(AG); s.start(); ambNodes.push(s);
    const l = AC.createOscillator(); l.frequency.value = .11; const lg = AC.createGain(); lg.gain.value = cfg[1] * .5; l.connect(lg).connect(f.frequency); l.start(); ambNodes.push(l);
    if (kind === 'birds' || kind === 'jungle') {
      const chirp = () => { if (!ambNodes.includes(s)) return; const t = AC.currentTime; const b = 2000 + Math.random() * 2000; for (let i = 0; i < 3; i++) tone(t + i * .09, 'sine', b, b * 1.3, .015, .07, AG); setTimeout(chirp, 1500 + Math.random() * 4000); };
      setTimeout(chirp, 1200);
    }
  } catch (e) { }
}
