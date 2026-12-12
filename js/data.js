// Sniper Fun v2 — static game data (items, maps, events, pass, ranks)
'use strict';
const VERSION = 'v2.0';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

const RAR = { Common: '#9aa3ad', Rare: '#3d8bff', Epic: '#b04dff', Legendary: '#ffb21a', Mythic: '#ff3d7f' };
const RORD = Object.keys(RAR);
const CRATE_W = { Common: 52, Rare: 28, Epic: 13, Legendary: 5.5, Mythic: 1.5 };
const CRATE_COST = 100;
const PRICE = {
  c: { Common: 400, Rare: 700, Epic: 1500, Legendary: 2800, Mythic: 5000 },
  h: { Common: 300, Rare: 500, Epic: 900, Legendary: 1500, Mythic: 2500 },
  g: { Common: 300, Rare: 500, Epic: 1000, Legendary: 2000, Mythic: 3500 }
};

// ---------- sniper skins (model: bolt | tactical | heavy) ----------
const GUNS = [
  ['field', 'Field Green', 'Common', '#5b6b3a', '#3e4a26', 'solid', 'cross', 'bolt'], ['sand', 'Desert Sand', 'Common', '#c2a36b', '#9c7f4c', 'solid', 'cross', 'bolt'],
  ['urban', 'Urban Grey', 'Common', '#7a7f86', '#55595f', 'solid', 'dot', 'tactical'], ['olive', 'Olive Camo', 'Common', '#6b6b3a', '#3b3b20', 'camo', 'cross', 'bolt'],
  ['night', 'Night Ops', 'Common', '#2b2f36', '#16181c', 'carbon', 'dot', 'tactical'], ['woodland', 'Woodland', 'Rare', '#4f6b3a', '#26301b', 'camo', 'mil', 'bolt'],
  ['arctic', 'Arctic Camo', 'Rare', '#dfe9f0', '#8fa2b3', 'camo', 'mil', 'tactical'], ['cobalt', 'Cobalt', 'Rare', '#2457c5', '#0f2a66', 'carbon', 'circle', 'tactical'],
  ['tiger', 'Tiger Stripe', 'Rare', '#d98a2b', '#2a1a0a', 'tiger', 'cross', 'bolt'], ['digital', 'Digital Desert', 'Rare', '#c9a66b', '#7a5c3a', 'hex', 'mil', 'heavy'],
  ['zebra', 'Zebra', 'Rare', '#f2f2f2', '#141414', 'tiger', 'dot', 'tactical'],
  ['viper', 'Crimson Viper', 'Epic', '#b3122e', '#2a0006', 'hex', 'chevron', 'tactical'], ['toxic', 'Toxic', 'Epic', '#7bdc1c', '#14320a', 'tiger', 'circle', 'heavy'],
  ['ice', 'Glacier', 'Epic', '#8fd8ff', '#1f5f99', 'gradient', 'circle', 'bolt'], ['carbon', 'Carbon Fiber', 'Epic', '#3a3d42', '#0d0e10', 'carbon', 'dot', 'heavy'],
  ['circuit', 'Circuit', 'Epic', '#0d2a24', '#20ffb0', 'circuit', 'circle', 'tactical'],
  ['gold', 'Gold Rush', 'Legendary', '#f0c030', '#8a6410', 'gradient', 'mil', 'heavy'], ['nebula', 'Midnight Nebula', 'Legendary', '#5b2a86', '#e04fd8', 'gradient', 'chevron', 'tactical'],
  ['dragon', 'Dragonfire', 'Legendary', '#ff5a1f', '#3a0800', 'tiger', 'chevron', 'heavy'], ['lava', 'Molten', 'Legendary', '#1a0a06', '#ff6a1a', 'circuit', 'chevron', 'bolt'],
  ['prism', 'Prism', 'Mythic', '#ff4fd8', '#3fd0ff', 'gradient', 'dot', 'tactical'], ['void', 'Void Walker', 'Mythic', '#0a0a12', '#7a3cff', 'hex', 'circle', 'heavy'],
  ['diamond', 'Diamond', 'Mythic', '#e6fbff', '#5fc8ff', 'hex', 'mil', 'bolt'],
  // battle pass exclusives
  ['candy', 'Candy Cane', 'Epic', '#ffffff', '#e0182d', 'stripes', 'dot', 'bolt', 1], ['frostbite', 'Frostbite', 'Legendary', '#bfe8ff', '#2b6cb0', 'hex', 'circle', 'heavy', 1],
  ['northern', 'Northern Lights', 'Mythic', '#06243a', '#3dffb5', 'gradient', 'chevron', 'tactical', 1]
].map(a => ({ id: a[0], n: a[1], r: a[2], c: a[3], c2: a[4], pat: a[5], ret: a[6], model: a[7], pass: !!a[8], kind: 'g' }));

// ---------- character outfits ----------
// top: tee | hoodie | jacket | vest | suit | ghillie | armor | coat | racer ; hair: short | buzz | long | pony | curly | bun | mohawk | afro | bald | side
const SKT = ['#f1c9a5', '#e0ac85', '#c68a5e', '#a06a42', '#7a4a2c', '#4f2f1c'];
const CHARS = [
  ['ray', 'Recruit Ray', 'Common', 2, 'short', '#3a2618', 'jacket', '#56633b', '#3a4527', 'solid', '#4a4436', '#2a2520', '#3a3a32', [], 1],
  ['mia', 'Recruit Mia', 'Common', 1, 'pony', '#1e1410', 'jacket', '#56633b', '#3a4527', 'solid', '#4a4436', '#2a2520', '#3a3a32', [], 1],
  ['sam', 'Weekend Sam', 'Common', 0, 'side', '#c9963a', 'tee', '#d8473a', '#b8352a', 'solid', '#34507a', '#e8e8e8', null, []],
  ['lena', 'Trail Lena', 'Common', 3, 'long', '#2b1a12', 'hoodie', '#4a8f7a', '#336b5a', 'solid', '#3a3d44', '#6b4a2a', null, []],
  ['omar', 'Mechanic Omar', 'Common', 4, 'buzz', '#120c08', 'coat', '#3a5a8a', '#2a4266', 'solid', '#3a5a8a', '#222', '#c8a028', ['stubble']],
  ['jun', 'Courier Jun', 'Common', 1, 'mohawk', '#111', 'hoodie', '#f0c030', '#c89a20', 'solid', '#2a2d33', '#f2f2f2', null, ['earring']],
  ['ranger', 'Desert Ranger', 'Rare', 2, 'short', '#5a3a1a', 'vest', '#c2a36b', '#8a6d42', 'camo', '#a88a5a', '#5a4026', '#7a6040', ['shades', 'scarf']],
  ['scout', 'Arctic Scout', 'Rare', 0, 'bun', '#e8e0c8', 'coat', '#e6edf2', '#9fb0bf', 'camo', '#cdd8e0', '#555b62', '#ffffff', ['goggles']],
  ['tracker', 'Jungle Tracker', 'Rare', 5, 'curly', '#0c0806', 'vest', '#3f5f2a', '#22351a', 'camo', '#3a4a2a', '#2a2018', '#2a2a22', ['facepaint']],
  ['kai', 'Kickflip Kai', 'Rare', 3, 'curly', '#3a2010', 'tee', '#2aa8c8', '#ffffff', 'stripes', '#202228', '#d8d8d8', null, []],
  ['jo', 'Lumberjack Jo', 'Rare', 1, 'long', '#8a3a1a', 'jacket', '#c22a2a', '#1a1a1a', 'plaid', '#2e3e5e', '#5a3a1e', '#6b4a2a', []],
  ['dee', 'Coach Dee', 'Rare', 4, 'afro', '#0e0a08', 'tee', '#7a2ad8', '#f0c030', 'stripes', '#7a2ad8', '#ffffff', null, ['shades']],
  ['stalker', 'Night Stalker', 'Epic', 2, 'buzz', '#111', 'armor', '#22262c', '#0e1014', 'carbon', '#1c1f24', '#0c0c0e', '#111', ['mask']],
  ['noir', 'Agent Noir', 'Epic', 3, 'side', '#0d0d0d', 'suit', '#141418', '#f2f2f2', 'solid', '#141418', '#0a0a0a', '#111', ['shades']],
  ['ghillie', 'Ghillie Ghost', 'Epic', 1, 'short', '#2a1a0e', 'ghillie', '#4a5a2a', '#2a3518', 'ghillie', '#3a4422', '#2a2418', '#2a3018', ['facepaint']],
  ['rae', 'Turbo Rae', 'Epic', 0, 'pony', '#d8b048', 'racer', '#f2f2f2', '#e0182d', 'stripes', '#f2f2f2', '#e0182d', '#e0182d', []],
  ['storm', 'Captain Storm', 'Legendary', 2, 'short', '#c8c8c8', 'coat', '#1f3a6a', '#f0c030', 'solid', '#14243f', '#0c0c0e', '#f0c030', ['beard']],
  ['warden', 'Frost Warden', 'Legendary', 0, 'long', '#e6f4ff', 'armor', '#bfe8ff', '#2b6cb0', 'hex', '#8fb8d8', '#2b6cb0', '#e6f4ff', ['glow']],
  ['blaze', 'Blaze', 'Legendary', 3, 'mohawk', '#ff5a1f', 'jacket', '#1a0a06', '#ff6a1a', 'flame', '#1a0a06', '#ff6a1a', '#1a0a06', ['glow']],
  ['viperops', 'Viper Ops', 'Legendary', 4, 'bun', '#0e0a08', 'armor', '#1f3a1a', '#7bdc1c', 'hex', '#1a2a16', '#0c0c0e', '#7bdc1c', ['goggles']],
  ['commander', 'Gold Commander', 'Mythic', 2, 'side', '#1a1410', 'suit', '#f0c030', '#8a6410', 'gradient', '#3a2a10', '#f0c030', '#f0c030', ['shades', 'glow']],
  ['ronin', 'Cyber Ronin', 'Mythic', 1, 'bun', '#0a0a12', 'armor', '#0a0a12', '#ff3d7f', 'circuit', '#0a0a12', '#ff3d7f', '#0a0a12', ['mask', 'glow']],
  ['aurora', 'Aurora', 'Mythic', 5, 'afro', '#3dffb5', 'coat', '#06243a', '#3dffb5', 'gradient', '#06243a', '#3dffb5', '#3dffb5', ['glow']],
  ['phantom', 'Phantom', 'Mythic', 0, 'buzz', '#f2f2f2', 'suit', '#f2f2f2', '#7a3cff', 'hex', '#e8e8f2', '#7a3cff', '#7a3cff', ['mask', 'glow']],
  // battle pass exclusives
  ['elf', 'Elf Ops', 'Rare', 1, 'short', '#c8862a', 'jacket', '#1f7a3a', '#e0182d', 'stripes', '#e0182d', '#1f7a3a', '#f2f2f2', [], 0, 1],
  ['snowpatrol', 'Snow Patrol', 'Epic', 3, 'pony', '#2a1a12', 'coat', '#ffffff', '#3d8bff', 'camo', '#dfe9f0', '#3d8bff', '#ffffff', ['goggles'], 0, 1],
  ['fox', 'Frostbite Fox', 'Legendary', 0, 'mohawk', '#bfe8ff', 'armor', '#e6f4ff', '#3dd0ff', 'hex', '#bfe8ff', '#3dd0ff', '#3dd0ff', ['glow', 'shades'], 0, 1]
].map(a => ({ id: a[0], n: a[1], r: a[2], sk: SKT[a[3]], hair: a[4], hc: a[5], top: a[6], tc: a[7], tc2: a[8], tp: a[9], pc: a[10], sh: a[11], gl: a[12], ex: a[13], free: !!a[14], pass: !!a[15], kind: 'c' }));

const HATS = [
  ['none', 'No Hat', 'Common', 1], ['cap', 'Ball Cap', 'Common', 1], ['beanie', 'Beanie', 'Common'], ['cone', 'Traffic Cone', 'Common'],
  ['cowboy', 'Cowboy Hat', 'Rare'], ['tophat', 'Top Hat', 'Rare'], ['santa', 'Santa Hat', 'Rare'], ['fedora', 'Fedora', 'Rare'],
  ['headphones', 'Headphones', 'Epic'], ['propeller', 'Propeller Cap', 'Epic'], ['party', 'Party Hat', 'Epic'], ['chef', 'Chef Hat', 'Epic'], ['bunny', 'Bunny Ears', 'Epic'],
  ['viking', 'Viking Helmet', 'Legendary'], ['wizard', 'Wizard Hat', 'Legendary'], ['pirate', 'Pirate Hat', 'Legendary'],
  ['crown', 'Royal Crown', 'Mythic'], ['halo', 'Halo', 'Mythic'],
  ['antlers', 'Reindeer Antlers', 'Epic', 0, 1], ['snowcap', 'Snowflake Beanie', 'Rare', 0, 1], ['icecrown', 'Ice Crown', 'Legendary', 0, 1]
].map(a => ({ id: a[0], n: a[1], r: a[2], free: !!a[3], pass: !!a[4], kind: 'h' }));

const ITEMS = {};
for (const g of GUNS) ITEMS['g_' + g.id] = g;
for (const c of CHARS) ITEMS['c_' + c.id] = c;
for (const h of HATS) ITEMS['h_' + h.id] = h;
const itemKey = it => it.kind + '_' + it.id;
const gunById = id => GUNS.find(g => g.id === id) || GUNS[0];
const charById = id => CHARS.find(c => c.id === id) || CHARS[0];
const hatById = id => HATS.find(h => h.id === id) || HATS[0];
const KIND_NAME = { g: 'Sniper', c: 'Outfit', h: 'Hat' };

// ---------- maps (arena is 50% bigger than v1: half-size 63) ----------
const HALF = 63;
const MAPS = {
  desert: { n: 'Desert Outpost', top: '#3d78c2', bot: '#f3dcae', fog: '#e9d0a0', gr: ['#c9a66b', '#a8854f', '#e2c48e'], cliff: '#a7805a', cov: '#8a6a45', stone: '#b8a07a', bag: '#bfa475', sun: '#fff0d0', si: 2.2, hemi: ['#fff3dc', '#8a6d48'], hi: .75, sd: [.5, .55, .3], deco: 'cactus', fx: 'dust', props: ['wall', 'sandbag', 'crate', 'ruin', 'barrel'], amb: 'wind' },
  snow: { n: 'Frozen Ridge', top: '#557fb3', bot: '#eaf0f7', fog: '#dbe4ee', gr: ['#eef3f8', '#d3dce6', '#ffffff'], cliff: '#7f8a96', cov: '#6e5640', stone: '#8f99a5', bag: '#8b8f7a', sun: '#eef4ff', si: 1.8, hemi: ['#eaf2ff', '#a3aebb'], hi: .8, sd: [-.4, .45, .5], deco: 'pine', fx: 'snow', cap: true, props: ['cabin', 'crate', 'rock', 'wall', 'sandbag'], amb: 'wind' },
  dusk: { n: 'Dusk Ruins', top: '#231b46', bot: '#ff8d55', fog: '#8e5446', gr: ['#6b6a4a', '#4f4e36', '#807e5a'], cliff: '#5a4a40', cov: '#5c4632', stone: '#8a7b6a', bag: '#7a6a4f', sun: '#ffb27a', si: 2.3, hemi: ['#ffcfa8', '#4a3a4a'], hi: .85, sd: [-.7, .18, -.3], deco: 'dead', fx: 'embers', props: ['ruin', 'pillar', 'wall', 'rock'], amb: 'wind' },
  jungle: { n: 'Jungle Temple', top: '#4f93c9', bot: '#cfe6d2', fog: '#a9c9a8', gr: ['#4d7a35', '#3b602a', '#6b9445'], cliff: '#5f6b4a', cov: '#6a5232', stone: '#8a8f72', bag: '#7d7650', sun: '#fff6dc', si: 2.0, hemi: ['#eaffdd', '#4a5a3a'], hi: .85, sd: [.3, .6, -.45], deco: 'palm', fx: 'fireflies', props: ['pillar', 'ruin', 'rock', 'crate'], amb: 'jungle' },
  night: { n: 'Midnight Yard', top: '#070b1c', bot: '#2b3a63', fog: '#1e2a48', gr: ['#4a505e', '#3c4250', '#5a606e'], cliff: '#3e4452', cov: '#5a4c40', stone: '#6d7482', bag: '#69664f', sun: '#bcd2ff', si: 1.4, hemi: ['#a9bcf0', '#2a2e3a'], hi: .9, sd: [.45, .5, .55], deco: 'dead', fx: 'rain', props: ['container', 'crate', 'wall', 'barrel'], lamps: true, amb: 'rain' },
  docks: { n: 'Shipyard Docks', top: '#5d7d99', bot: '#c9d3da', fog: '#b4c0c9', gr: ['#7d8287', '#6a6f74', '#8e9398'], cliff: '#5a6066', cov: '#6a5a46', stone: '#8a8f94', bag: '#7a7660', sun: '#f2f4f8', si: 1.7, hemi: ['#e8eef5', '#5a6066'], hi: .85, sd: [.6, .5, -.2], deco: 'crane', fx: 'dust', props: ['container', 'container', 'crate', 'barrel', 'wall'], amb: 'sea' },
  neon: { n: 'Neon District', top: '#0a0420', bot: '#3a1458', fog: '#221034', gr: ['#2a2a32', '#22222a', '#34343e'], cliff: '#2a2a34', cov: '#3a3440', stone: '#4a4656', bag: '#3e3a44', sun: '#c8a0ff', si: 1.2, hemi: ['#b48cff', '#1a1024'], hi: .95, sd: [-.3, .6, .4], deco: 'tower', fx: 'rain', props: ['building', 'crate', 'container', 'wall'], lamps: true, neon: true, amb: 'city' },
  canyon: { n: 'Red Canyon', top: '#3a7ac8', bot: '#f6c99a', fog: '#e8b88c', gr: ['#b8643a', '#9a5230', '#c8784a'], cliff: '#9a4a2a', cov: '#7a5232', stone: '#b86a42', bag: '#b08a5a', sun: '#fff0d8', si: 2.3, hemi: ['#ffe8d0', '#8a4a2a'], hi: .75, sd: [-.5, .6, .2], deco: 'mesa', fx: 'dust', props: ['rock', 'rock', 'mesa', 'crate', 'sandbag'], amb: 'wind' },
  volcano: { n: 'Ashfall Forge', top: '#1a0c0c', bot: '#7a2a14', fog: '#3a1a12', gr: ['#2a2422', '#1e1a18', '#3a302c'], cliff: '#2a2220', cov: '#3a2e28', stone: '#4a3e38', bag: '#4a3c30', sun: '#ff8a4a', si: 1.6, hemi: ['#ff9a6a', '#1a0a08'], hi: .9, sd: [.2, .35, -.6], deco: 'spire', fx: 'embers', props: ['rock', 'pillar', 'ruin', 'wall'], lava: true, amb: 'lava' },
  sakura: { n: 'Sakura Shrine', top: '#7ab0e8', bot: '#ffe0ec', fog: '#f4d6e2', gr: ['#7aa860', '#6a9452', '#8ab870'], cliff: '#8a7a6a', cov: '#7a3a2a', stone: '#a89a8a', bag: '#9a8a6a', sun: '#fff4f0', si: 2.0, hemi: ['#fff0f6', '#6a7a5a'], hi: .85, sd: [.4, .55, .4], deco: 'sakura', fx: 'petals', props: ['shrine', 'wall', 'rock', 'pillar', 'crate'], amb: 'birds' }
};
const MAPKEYS = Object.keys(MAPS);
const NEW_MAPS = ['docks', 'neon', 'canyon', 'volcano', 'sakura'];
const FXCOL = { snow: '#ffffff', embers: '#ffa040', dust: '#f0dcb0', fireflies: '#d8ff6a', rain: '#a9c4ff', petals: '#ffb0cc' };

// ---------- events (up to 2 stack) ----------
const EVENTS = {
  lowgrav: { n: 'LOW GRAVITY', d: 'Jump way higher', ic: '🪐' },
  double: { n: 'DOUBLE SHOT', d: 'Two quick shots per bolt', ic: '✌' },
  hs: { n: 'HEADSHOTS ONLY', d: 'Body shots do nothing', ic: '◎' },
  speed: { n: 'SPEED DEMON', d: 'Everyone moves faster', ic: '⚡' },
  bighead: { n: 'BIG HEADS', d: 'Giant heads, easy headshots', ic: '🎈' },
  tiny: { n: 'TINY TROOPS', d: 'Everyone is shrunk — harder to hit', ic: '🐜' },
  noscope: { n: 'NO SCOPES', d: 'Scopes off, hip fire is laser accurate', ic: '✕' },
  rapid: { n: 'RAPID FIRE', d: 'Bolt cycles 4x faster', ic: '🔥' },
  explosive: { n: 'EXPLOSIVE ROUNDS', d: 'Near misses still kill', ic: '💥' },
  fog: { n: 'THICK FOG', d: 'You can barely see', ic: '🌫' },
  invert: { n: 'INVERTED', d: 'All the colors are flipped', ic: '◐' },
  night: { n: 'LIGHTS OUT', d: 'It is suddenly night', ic: '🌙' },
  disco: { n: 'DISCO', d: 'The sky will not stop partying', ic: '🪩' },
  retro: { n: 'RETRO', d: 'Everything is pixelated', ic: '👾' },
  bouncy: { n: 'SUPER JUMP', d: 'Triple jump height', ic: '🦘' },
  stamina: { n: 'ENDLESS SPRINT', d: 'Sprint never runs out', ic: '🏃' }
};
const EV_CLASH = [['bighead', 'tiny'], ['lowgrav', 'bouncy'], ['invert', 'night'], ['fog', 'night'], ['double', 'rapid'], ['noscope', 'hs'], ['retro', 'fog']];
function rollEvents(prev, chaos) {
  const keys = Object.keys(EVENTS).filter(k => !(prev || []).includes(k));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const a = pick(keys); const out = [a];
  if (chaos || Math.random() < .45) {
    const ok = keys.filter(k => k !== a && !EV_CLASH.some(c => c.includes(a) && c.includes(k)));
    if (ok.length) out.push(pick(ok));
  }
  return out;
}

// ---------- bots ----------
const DIFF = {
  Easy: { react: 1.6, settle: 2.4, acc: .32, cd: 2.6, spd: .8, hsr: .1, peek: 3.5 },
  Normal: { react: 1.0, settle: 1.6, acc: .55, cd: 2.0, spd: .9, hsr: .2, peek: 2.6 },
  Hard: { react: .62, settle: 1.1, acc: .74, cd: 1.6, spd: 1, hsr: .35, peek: 2 },
  Insane: { react: .4, settle: .7, acc: .88, cd: 1.35, spd: 1.05, hsr: .55, peek: 1.5 }
};
const BOT_NAMES = ['Viper', 'Hawk', 'Ghost', 'Ace', 'Rook', 'Blitz', 'Echo', 'Maverick', 'Nova', 'Raven', 'Dash', 'Onyx', 'Bandit', 'Frost', 'Jinx', 'Talon'];

// ---------- modes ----------
const MODES = {
  ffa: { n: 'Free For All', d: 'Everyone vs everyone', min: 2, max: 8 },
  teams: { n: 'Teams', d: 'Type any team sizes (like 1v1, 2v3, 4v4)', custom: true },
  // old saved configs still work
  '1v1': { n: '1v1', teams: [1, 1], hidden: true }, '2v2': { n: '2v2', teams: [2, 2], hidden: true }, '3v3': { n: '3v3', teams: [3, 3], hidden: true }, custom: { n: 'Teams', custom: true, hidden: true }
};
const MAX_TEAM = 7;
// shrinks / grows the typed team sizes so they always fit the number of players in the party
function fitTeams(a, b, n) {
  a = Math.max(1, Math.min(MAX_TEAM, a | 0 || 1)); b = Math.max(1, Math.min(MAX_TEAM, b | 0 || 1));
  if (!n || n < 2) return [a, b];
  while (a + b > n) { if (a > b) a--; else b--; }
  while (a + b < n) { if (a < b) a++; else b++; }
  return [a, b];
}

// ---------- ranks ----------
const RANKS = [
  { n: 'Bronze', rp: 0, c: '#c07a45' }, { n: 'Silver', rp: 300, c: '#c8d0d8' }, { n: 'Gold', rp: 600, c: '#ffd24a' },
  { n: 'Platinum', rp: 900, c: '#5fe0d0' }, { n: 'Diamond', rp: 1200, c: '#6fb4ff' }, { n: 'Champion', rp: 1500, c: '#ff5a8a' }, { n: 'Legend', rp: 1800, c: '#ffb21a' }
];
function rankOf(rp) {
  rp = rp || 0; let i = 0; for (let k = 0; k < RANKS.length; k++) if (rp >= RANKS[k].rp) i = k;
  const R = RANKS[i], nx = RANKS[i + 1]; const div = nx ? 3 - Math.min(2, Math.floor((rp - R.rp) / ((nx.rp - R.rp) / 3))) : 0;
  return { i, n: R.n + (nx ? ' ' + ['', 'I', 'II', 'III'][div] : ''), c: R.c, next: nx ? nx.rp : null, base: R.rp };
}
const RANK_WIN = 30, RANK_LOSS = 15;

// ---------- levels & battle pass ----------
const lvl = x => Math.floor(Math.sqrt((x || 0) / 150)) + 1, lvlXp = l => 150 * (l - 1) * (l - 1);
const PASS_XP = 800, PASS_TIERS = 50, PASS_PRICE = 8000, SEASON = 'Season 1 · Frostbite';
const passTier = xp => Math.min(PASS_TIERS, Math.floor((xp || 0) / PASS_XP) + 1);
const PASS = (() => {
  const free = {}, prem = {};
  const fItems = { 4: 'h_beanie', 12: 'g_zebra', 20: 'h_snowcap', 28: 'c_kai', 36: 'g_circuit', 44: 'h_party', 50: 'c_elf' };
  const pItems = { 1: 'c_elf', 3: 'h_santa', 5: 'g_candy', 8: 'h_cowboy', 10: 'h_snowcap', 13: 'g_cobalt', 15: 'h_antlers', 18: 'c_jo', 20: 'g_viper', 22: 'h_headphones', 25: 'c_snowpatrol', 28: 'h_propeller', 30: 'g_frostbite', 33: 'c_noir', 35: 'h_viking', 38: 'g_nebula', 40: 'c_storm', 42: 'h_icecrown', 45: 'g_northern', 48: 'h_wizard', 50: 'c_fox' };
  for (let t = 1; t <= PASS_TIERS; t++) {
    if (fItems[t]) free[t] = { item: fItems[t] }; else if (t % 3 === 0) free[t] = { coins: t % 2 ? 100 : 150 };
    prem[t] = pItems[t] ? { item: pItems[t] } : { coins: t % 5 === 4 ? 250 : 100 };
  }
  return { free, prem };
})();

// ---------- daily shop (same for everyone, resets 00:00 UTC) ----------
const dayIndex = (ms) => Math.floor((ms || Date.now()) / 86400000);
function shopFor(day) {
  const R = mulberry(day * 7919 + 13);
  const pick = (pool, n, taken) => { const out = []; let guard = 0; while (out.length < n && guard++ < 400) { const it = pool[Math.floor(R() * pool.length)]; const k = itemKey(it); if (!taken.has(k)) { taken.add(k); out.push(k); } } return out; };
  const taken = new Set();
  const buyable = a => a.filter(x => !x.free && !x.pass);
  const featured = pick(buyable(CHARS).filter(c => c.r === 'Legendary' || c.r === 'Mythic'), 2, taken);
  const daily = [
    ...pick(buyable(CHARS).filter(c => c.r === 'Rare' || c.r === 'Epic'), 2, taken),
    ...pick(buyable(CHARS).filter(c => c.r === 'Common' || c.r === 'Rare'), 1, taken),
    ...pick(buyable(HATS), 2, taken),
    ...pick(buyable(GUNS).filter(g => g.r !== 'Common'), 1, taken)
  ];
  return { featured, daily };
}
const priceOf = k => { const it = ITEMS[k]; return it ? PRICE[it.kind][it.r] : 0; };

// ---------- daily challenges ----------
const CHALL = [
  { id: 'kills', d: 'Get {n} eliminations', n: [5, 8, 12], c: 60, xp: 400 },
  { id: 'hs', d: 'Land {n} headshots', n: [2, 3, 5], c: 70, xp: 450 },
  { id: 'wins', d: 'Win {n} matches', n: [1, 2, 3], c: 90, xp: 600 },
  { id: 'matches', d: 'Play {n} matches', n: [2, 3, 4], c: 50, xp: 350 },
  { id: 'slidek', d: 'Get {n} kills while sliding or in the air', n: [1, 2, 3], c: 80, xp: 500 },
  { id: 'longk', d: 'Get {n} kills from 60m+ away', n: [2, 3, 4], c: 70, xp: 450 },
  { id: 'rounds', d: 'Win {n} rounds', n: [5, 8, 12], c: 60, xp: 400 }
];
function dailyFor(day) { const R = mulberry(day * 31 + 7); const pool = CHALL.slice(); const out = []; while (out.length < 3) { const i = Math.floor(R() * pool.length); const c = pool.splice(i, 1)[0]; out.push({ id: c.id, n: c.n[Math.floor(R() * 3)], c: c.c, xp: c.xp, d: c.d }); } return out; }

// ---------- default settings & keybinds ----------
const DEF_KEYS = { fwd: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space', sprint: 'KeyF', slide: 'KeyR', leanL: 'KeyQ', leanR: 'KeyE', scope: 'ShiftLeft', tags: 'KeyN', help: 'KeyH', spec: 'KeyV' };
const KEY_LABELS = { fwd: 'Move forward', back: 'Move back', left: 'Move left', right: 'Move right', jump: 'Jump / hold breath (scoped)', sprint: 'Sprint (3s stamina)', slide: 'Slide (while running)', leanL: 'Lean left', leanR: 'Lean right', scope: 'Scope toggle', tags: 'Toggle name tags', help: 'Show controls', spec: 'Spectate: 1st / 3rd person' };
const BAD_KEYS = ['ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'OSLeft', 'OSRight', 'Escape', 'ContextMenu', 'CapsLock', 'F5', 'F11', 'F12', 'Fn'];
const DEF_SETTINGS = {
  sens: 1, scopeSens: .35, fov: 78, invertY: false, vol: .7, sfxVol: 1, ambVol: .6, uiVol: .8, gfx: 'medium', res: 1, particles: true, shake: true,
  fps: true, tags: true, xhair: 'cross', xcol: '#ffffff', hitSound: true, sprintMode: 'toggle', scopeMode: 'toggle', reduceFlash: false, keyLock: true, keys: Object.assign({}, DEF_KEYS)
};
const keyName = c => !c ? '—' : c.replace(/^Key/, '').replace(/^Digit/, '').replace('ShiftLeft', 'L-Shift').replace('ShiftRight', 'R-Shift').replace('Space', 'Space').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ArrowLeft', '←').replace('ArrowRight', '→');

const TIPS_RAW = ['{sprint} sprints for about 3 seconds — save it for crossing open ground.', 'Run and press {slide} to slide behind cover.', 'Hold {jump} while scoped to steady your breath.', '{leanL} and {leanR} let you lean out from cover without showing your whole body.', 'A red glint means someone is scoped in on you.', 'Events can stack — two at once every couple of rounds.', 'The item shop resets every day at 7 PM Eastern.', 'Hats are just for style — they never block or take shots.', 'Win ranked matches to climb from Bronze to Legend.', 'Daily challenges give coins and battle pass XP.', 'Press {help} in a match to see your controls.'];
// fills {action} with the player's own key binds
const keyText = s => s.replace(/\{(\w+)\}/g, (m, a) => (typeof SET !== 'undefined' && SET.keys && SET.keys[a]) ? keyName(SET.keys[a]) : keyName(DEF_KEYS[a] || ''));
const TIPS = { get length() { return TIPS_RAW.length; } }; for (let i = 0; i < TIPS_RAW.length; i++) Object.defineProperty(TIPS, i, { get: () => keyText(TIPS_RAW[i]) });
