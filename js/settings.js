// Per-device settings (sensitivity, graphics, keybinds...)
'use strict';
let SET = JSON.parse(JSON.stringify(DEF_SETTINGS));
try { const s = JSON.parse(localStorage.getItem('sf2settings') || 'null'); if (s) { SET = Object.assign(SET, s); SET.keys = Object.assign({}, DEF_KEYS, s.keys || {}); } } catch (e) { }
// never allow Ctrl / Alt / Search keys as binds (Ctrl+W closes the tab on Chromebooks, Ctrl+D bookmarks)
// v2.2: sprint moved to F, slide to R (spectate view moved to V)
if ((SET.kv | 0) < 2) { const k = SET.keys; if (k.sprint === 'Tab') k.sprint = 'KeyF'; if (k.slide === 'KeyC') k.slide = 'KeyR'; if (k.spec === 'KeyF' || k.spec === k.sprint) k.spec = 'KeyV'; SET.kv = 2; try { localStorage.setItem('sf2settings', JSON.stringify(SET)); } catch (e) { } }
for (const k in SET.keys) if (BAD_KEYS.includes(SET.keys[k])) SET.keys[k] = DEF_KEYS[k];
if (!['low', 'medium', 'high', 'ultra'].includes(SET.gfx)) SET.gfx = 'high';
const saveSet = () => { try { localStorage.setItem('sf2settings', JSON.stringify(SET)); } catch (e) { } };
const KB = a => SET.keys[a];
