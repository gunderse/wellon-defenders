// Sound: Eric's recorded effects in sfx/, with sounds made in the browser with Web Audio as the fallback.
// Every sound is a few short tones with a filter, kept soft so 3x speed doesn't become noise.
// Where the browser has no Web Audio (or the tests), every call quietly does nothing.

let ctx = null;
let master = null;
let muted = false;
let fxVol = 0.5; // effects volume, 0 to 1
let musicVol = 0.6; // music volume, 0 to 1
const lastAt = {}; // when each sound last played, so busy waves don't stack the same sound

function ensure() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : fxVol;
    master.connect(ctx.destination);
    setTimeout(loadSfx, 0);
    // A little room: a soft echo under everything, so the sounds don't feel dry and boxed in.
    const send = ctx.createGain(), dl = ctx.createDelay(0.5), fb = ctx.createGain(), damp = ctx.createBiquadFilter();
    send.gain.value = 0.18; dl.delayTime.value = 0.13; fb.gain.value = 0.28; damp.type = 'lowpass'; damp.frequency.value = 1800;
    master.connect(send); send.connect(dl); dl.connect(damp); damp.connect(fb); fb.connect(dl); damp.connect(ctx.destination);
  } catch { ctx = null; }
  return ctx;
}

// Browsers only allow sound after a tap, so the first tap anywhere wakes it.
export function unlock() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
  // Music that the browser held back until a tap: start it now.
  if (track && track.el.paused && !pausedAll) {
    try { const p = track.el.play(); if (p && p.catch) p.catch(() => {}); fade(track.el, 0, musicLevel(), 1200); } catch { /* still not allowed */ }
  }
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : fxVol;
  if (track) track.el.volume = musicLevel();
  if (voiceEl) voiceEl.volume = m ? 0 : VOICE_GAIN;
}
export const isMuted = () => muted;
export function setVolumes(fx, music) {
  if (Number.isFinite(fx)) fxVol = Math.max(0, Math.min(1, fx));
  if (Number.isFinite(music)) musicVol = Math.max(0, Math.min(1, music));
  if (master) master.gain.value = muted ? 0 : fxVol;
  if (track) track.el.volume = musicLevel();
}
export const volumes = () => ({ fx: fxVol, music: musicVol });

// ---------- music ----------
// Eric's two tracks (music/dtr in the art kit):
//  - "Still Burning Strong" (music/hearth.mp3): the title, the hamlet, and any time no wave is on.
//  - "It's Only a Game" (music/theme.mp3): from the moment a wave is sent until it's held.
// A place with its own track can be listed in TRACKS later, e.g. TRACKS.boss = 'music/boss.mp3'.
export const CALM = 'music/hearth.mp3';
// "It's Only a Game" begins 37 seconds in with each wave (Eric, 19 Dec): music/theme.mp3 is cut to start
// there, so no seeking is needed (some hosts can't seek within a file).
export const THEME = 'music/theme.mp3';
// Eric's two later wave tracks (19 Dec), free to use on any level's waves: "Survival Not Victory"
// (music/survival.mp3, the silence at each end trimmed so it loops cleanly) and "The Battle of
// Anchorhead" (music/anchorhead.mp3). Which plays where is Claude's draft.
export const SURVIVAL = 'music/survival.mp3';
export const ANCHORHEAD = 'music/anchorhead.mp3';
export const TRACKS = {
  title: CALM, hamlet: CALM, calm: CALM, battle: THEME,
  'battle-s0': THEME, 'battle-s1': SURVIVAL, 'battle-s2': THEME, 'battle-s3': ANCHORHEAD,
  'battle-doves': SURVIVAL, 'battle-bridge': THEME, 'battle-holdfast': SURVIVAL, 'battle-anchorhead': ANCHORHEAD,
  'battle-night': ANCHORHEAD, 'battle-saltmere': SURVIVAL, 'battle-ruins': THEME, 'battle-greyveil': ANCHORHEAD,
  // Eric's character themes (from the storyteller project, 20 Dec). They play in story scenes and on
  // the hero screen, never over a wave: the wave music always wins (Eric's rule).
  'hero-erwin': 'music/hero-erwin.mp3', 'hero-fox': 'music/hero-fox.mp3', 'hero-pike': 'music/hero-pike.mp3',
  // Eric's themes for Gideon ("Gideons Childhood"), Simonus ("Timeless Resonance") and Eryss ("The Princess"), 20 Dec.
  'hero-gideon': 'music/hero-gideon.mp3', 'hero-simonus': 'music/hero-simonus.mp3', 'hero-eryss': 'music/hero-eryss.mp3',
  ouldeon: 'music/ouldeon.mp3', triumph: 'music/triumph.mp3', lush: 'music/lush.mp3',
};
// Wave music for one season or stage, if it has its own: TRACKS['battle-s1'] for Goldturn,
// TRACKS['battle-doves'] for Dove's Landing, and so on. Without one, a wave plays TRACKS.battle.
// The music sits well under the sound effects: the slider's full volume is this much of the
// track's own loudness. While someone speaks (a story scene, a voiced line) it drops lower still.
const MUSIC_GAIN = 0.32;
const DUCK_SCENE = 0.45; // a scene is open: the words are on screen
const DUCK_VOICE = 0.18; // a voiced line is playing
let duck = 1;
const musicLevel = () => (muted ? 0 : musicVol * MUSIC_GAIN * duck * stingDip);
let track = null; // { name, el, src }
const els = {}; // one player per file, so the calm music picks up where it left off
export const hasMusic = () => Object.keys(TRACKS).length > 0;
let pausedAll = false;
// Pause: music, voice and effects all stop, and pick up again on resume.
export function pauseAll(p) {
  pausedAll = !!p;
  if (ctx) { try { if (p) ctx.suspend(); else if (!hiddenNow) ctx.resume(); } catch { /* not allowed */ } }
  for (const el of [track && track.el, voiceEl, stingEl]) {
    if (!el) continue;
    try { if (p) el.pause(); else if (!hiddenNow) { const q = el.play(); if (q && q.catch) q.catch(() => {}); } } catch { /* gone */ }
  }
}
// The tab is out of sight (another tab, a minimised window, a locked screen): every sound stops,
// so a tab left open overnight doesn't play music for hours and keep the browser awake. It picks up
// again when the tab is shown, unless the game was paused meanwhile. Kept apart from pauseAll, so the
// player's own pause isn't undone by switching tabs.
let hiddenNow = false;
export function setHidden(h) {
  h = !!h;
  if (h === hiddenNow) return;
  hiddenNow = h;
  if (ctx) { try { if (h) ctx.suspend(); else if (!pausedAll) ctx.resume(); } catch { /* not allowed */ } }
  for (const el of [track && track.el, voiceEl, stingEl]) {
    if (!el) continue;
    try { if (h) el.pause(); else if (!pausedAll) { const q = el.play(); if (q && q.catch) q.catch(() => {}); } } catch { /* gone */ }
  }
}
export const isHidden = () => hiddenNow;
export function music(place, opts = {}) {
  if (pausedAll || hiddenNow) return;
  const name = TRACKS[place] ? place : null;
  if (track && name && track.src === TRACKS[name]) { track.name = name; return; } // the same music carries on
  if (track && track.name === name) return;
  const old = track;
  track = null;
  if (old) fade(old.el, old.el.volume, 0, 900, () => { if (!track || track.el !== old.el) { try { old.el.pause(); } catch { /* gone */ } } });
  if (!name || typeof Audio === 'undefined') return;
  try {
    const src = TRACKS[name];
    const el = els[src] || (els[src] = new Audio(src));
    el.loop = true;
    el.volume = 0;
    // The battle music starts from its top on a season's first wave and otherwise carries on where it
    // left off, looping; the calm music always carries on.
    if (name.startsWith('battle') && opts.fromStart) { try { el.currentTime = 0; } catch { /* not loaded yet */ } }
    track = { name, el, src };
    const p = el.play();
    if (p && p.catch) p.catch(() => {}); // a browser that wants a tap first: it starts on the next call
    fade(el, 0, musicLevel(), name === 'battle' ? 500 : 1400);
  } catch { track = null; }
}
// A hero's theme for a few seconds over a wave, when that hero turns up as a cameo (Eric, 20 Dec:
// "use it when selecting and during cameo"). The wave music still carries on underneath, only
// lowered, and comes back up as the theme fades: the theme never takes the wave's place.
let stingEl = null, stingDip = 1;
const STING_UNDER = 0.3; // how far the wave music drops under a hero's theme
export function sting(place, ms = 6000) {
  if (pausedAll || hiddenNow || muted || !TRACKS[place] || typeof Audio === 'undefined') return;
  if (track && track.src === TRACKS[place]) return; // that theme is already playing
  try {
    if (stingEl) { try { stingEl.pause(); } catch { /* gone */ } }
    const el = new Audio(TRACKS[place]);
    stingEl = el;
    el.volume = 0;
    const p = el.play();
    if (p && p.catch) p.catch(() => {});
    stingDip = STING_UNDER;
    if (track) fade(track.el, track.el.volume, musicLevel(), 600);
    fade(el, 0, Math.min(1, musicVol * MUSIC_GAIN * 1.1 * duck), 700);
    setTimeout(() => {
      if (stingEl !== el) return;
      fade(el, el.volume, 0, 1500, () => { try { el.pause(); } catch { /* gone */ } if (stingEl === el) stingEl = null; });
      stingDip = 1;
      if (track) fade(track.el, track.el.volume, musicLevel(), 1500);
    }, ms);
  } catch { stingEl = null; stingDip = 1; }
}
export const stinging = () => !!stingEl;

// Lower the music while someone speaks: 'scene' (words on screen), 'voice' (a line is heard), or
// null to bring it back.
let duckKind = null;
export function setDuck(kind) {
  duckKind = kind || null;
  const k = kind === 'voice' ? DUCK_VOICE : kind === 'scene' ? DUCK_SCENE : 1;
  if (k === duck) return;
  duck = k;
  if (track) fade(track.el, track.el.volume, musicLevel(), kind ? 350 : 900);
}
export const duckLevel = () => duck;
let fades = new WeakMap();
function fade(el, from, to, ms, done) {
  const t0 = Date.now();
  const id = {};
  fades.set(el, id);
  const step = () => {
    if (fades.get(el) !== id) return; // a newer fade took over
    const k = Math.min(1, (Date.now() - t0) / ms);
    try { el.volume = Math.max(0, Math.min(1, from + (to - from) * k)); } catch { /* gone */ }
    if (k < 1) setTimeout(step, 50); else if (done) done();
  };
  step();
}

// ---------- voices ----------
// Voiced lines are files in voice/, made with Eric's voice-gen tool (see VOICE.md in the art kit).
// A line with no file plays nothing: the words still show on screen.
const VOICE_GAIN = 1;
let voiceEl = null;
let voiceBack = null;
export function voice(src, onEnd) {
  stopVoice();
  if (!src || typeof Audio === 'undefined') { if (onEnd) onEnd(false); return; }
  try {
    const el = new Audio(src);
    voiceEl = el;
    el.volume = muted ? 0 : VOICE_GAIN;
    const back = duckKind === 'voice' ? voiceBack : duckKind; // what the music goes back to after the line
    voiceBack = back;
    const end = (ok) => { if (voiceEl !== el) return; voiceEl = null; setDuck(back); if (onEnd) onEnd(ok); };
    el.addEventListener('ended', () => end(true));
    el.addEventListener('error', () => end(false));
    setDuck('voice');
    const p = el.play();
    if (p && p.catch) p.catch(() => end(false));
  } catch { voiceEl = null; if (onEnd) onEnd(false); }
}
export function stopVoice() {
  if (!voiceEl) return;
  const el = voiceEl;
  voiceEl = null;
  try { el.pause(); } catch { /* gone */ }
  if (duckKind === 'voice') setDuck(voiceBack);
}
export const speaking = () => !!voiceEl;

// One tone: a wave shape, a pitch that can slide, a quick rise and a fall.
function tone({ type = 'triangle', f = 440, to = null, at = 0, len = 0.15, vol = 0.3, cut = 3000, q = 0.7 }) {
  const t0 = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + len);
  lp.type = 'lowpass';
  lp.frequency.value = cut;
  lp.Q.value = q;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
  o.connect(lp); lp.connect(g); g.connect(master);
  o.start(t0);
  o.stop(t0 + len + 0.02);
}

// A short burst of noise, for thuds and fire.
function noise({ at = 0, len = 0.12, vol = 0.2, cut = 900 }) {
  const t0 = ctx.currentTime + at;
  const n = Math.floor(ctx.sampleRate * len);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource();
  const lp = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = buf;
  lp.type = 'lowpass';
  lp.frequency.value = cut;
  g.gain.value = vol;
  src.connect(lp); lp.connect(g); g.connect(master);
  src.start(t0);
}

// A bell-like strike: a few partials that ring out, for the anvil and the hearth.
function bell(f, at = 0, vol = 0.1, len = 0.9) {
  [[1, 1], [2.76, 0.45], [5.4, 0.2]].forEach(([m, v]) => tone({ type: 'sine', f: f * m, len: len / m ** 0.3, vol: vol * v, at, cut: 6000 }));
}
const SOUNDS = {
  arrow: { gap: 0.09, play: () => { tone({ type: 'triangle', f: 1300, to: 700, len: 0.06, vol: 0.06, cut: 2600 }); noise({ len: 0.05, vol: 0.05, cut: 4000 }); } },
  bolt: { gap: 0.12, play: () => { noise({ len: 0.08, vol: 0.16, cut: 1400 }); tone({ type: 'sawtooth', f: 180, to: 90, len: 0.12, vol: 0.1, cut: 700 }); } },
  burst: { gap: 0.15, play: () => { tone({ type: 'square', f: 330, len: 0.18, vol: 0.06, cut: 1200 }); tone({ type: 'square', f: 495, len: 0.18, vol: 0.05, cut: 1200, at: 0.02 }); } },
  ember: { gap: 0.12, play: () => noise({ len: 0.18, vol: 0.12, cut: 2200 }) },
  kill: { gap: 0.06, play: () => { tone({ type: 'sine', f: 520, to: 220, len: 0.11, vol: 0.08 }); noise({ len: 0.07, vol: 0.06, cut: 700 }); } },
  leak: { gap: 0.25, play: () => { tone({ type: 'sine', f: 196, to: 110, len: 0.4, vol: 0.28, cut: 800 }); noise({ len: 0.25, vol: 0.1, cut: 500 }); } },
  build: { gap: 0.05, play: () => { noise({ len: 0.1, vol: 0.25, cut: 600 }); tone({ type: 'triangle', f: 220, to: 160, len: 0.14, vol: 0.2, cut: 900 }); } },
  upgrade: { gap: 0.05, play: () => [523, 659, 784].forEach((f, i) => tone({ type: 'triangle', f, len: 0.22, vol: 0.14, at: i * 0.07 })) },
  pulldown: { gap: 0.05, play: () => { noise({ len: 0.2, vol: 0.22, cut: 500 }); tone({ type: 'triangle', f: 200, to: 90, len: 0.25, vol: 0.15, cut: 700 }); } },
  coin: { gap: 0.05, play: () => { tone({ type: 'sine', f: 1568, len: 0.1, vol: 0.09 }); tone({ type: 'sine', f: 2093, len: 0.16, vol: 0.08, at: 0.06 }); } },
  wavestart: { gap: 0.5, play: () => { tone({ type: 'sawtooth', f: 196, len: 0.5, vol: 0.12, cut: 900 }); tone({ type: 'sawtooth', f: 294, len: 0.65, vol: 0.1, cut: 900, at: 0.25 }); } },
  held: { gap: 0.5, play: () => [392, 494, 587, 784].forEach((f, i) => tone({ type: 'triangle', f, len: 0.35, vol: 0.12, at: i * 0.09 })) },
  boss: { gap: 1, play: () => [0, 0.35, 0.7].forEach((at) => { tone({ type: 'sine', f: 70, to: 45, len: 0.45, vol: 0.45, at, cut: 400 }); noise({ at, len: 0.15, vol: 0.18, cut: 300 }); }) },
  bossoff: { gap: 1, play: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f, len: 0.4, vol: 0.12, at: i * 0.08 })) },
  call: { gap: 1, play: () => tone({ type: 'sawtooth', f: 140, to: 420, len: 0.35, vol: 0.08, cut: 1500 }) },
  lost: { gap: 2, play: () => [294, 262, 220, 196].forEach((f, i) => tone({ type: 'triangle', f, len: 0.6, vol: 0.15, at: i * 0.28, cut: 1200 })) },
  won: { gap: 2, play: () => [392, 494, 587, 784, 587, 784].forEach((f, i) => tone({ type: 'triangle', f, len: 0.5, vol: 0.13, at: i * 0.13 })) },
  tap: { gap: 0.03, play: () => tone({ type: 'sine', f: 880, len: 0.04, vol: 0.06 }) },
  // Eric's village set (27 Dec): a book's leather cover, and each hamlet building's own sound when picked
  book: { gap: 0.3, play: () => tone({ type: 'sine', f: 660, len: 0.05, vol: 0.05 }) },
  'ham-counting': { gap: 0.25, play: () => tone({ type: 'sine', f: 880, len: 0.04, vol: 0.06 }) },
  'ham-smithy': { gap: 0.25, play: () => tone({ type: 'sine', f: 880, len: 0.04, vol: 0.06 }) },
  'ham-keepers': { gap: 0.25, play: () => tone({ type: 'sine', f: 880, len: 0.04, vol: 0.06 }) },
  'ham-forgeyard': { gap: 0.25, play: () => tone({ type: 'sine', f: 880, len: 0.04, vol: 0.06 }) },
  'ham-lamphall': { gap: 0.25, play: () => tone({ type: 'sine', f: 880, len: 0.04, vol: 0.06 }) },
  'ham-cross': { gap: 0.25, play: () => tone({ type: 'sine', f: 880, len: 0.04, vol: 0.06 }) },
  emberfall: { gap: 0.3, play: () => { noise({ len: 0.5, vol: 0.2, cut: 1600 }); tone({ type: 'sine', f: 110, to: 50, len: 0.5, vol: 0.3, cut: 500, at: 0.15 }); } },
  watch: { gap: 0.3, play: () => { tone({ type: 'sawtooth', f: 220, len: 0.45, vol: 0.08, cut: 1100 }); tone({ type: 'sawtooth', f: 330, len: 0.5, vol: 0.07, cut: 1100, at: 0.18 }); } },
  anvil: { gap: 0.2, play: () => bell(1040, 0, 0.09, 0.7) },
  heroskill: { gap: 0.5, play: () => { noise({ len: 0.6, vol: 0.18, cut: 2400 }); tone({ type: 'sine', f: 90, to: 40, len: 0.6, vol: 0.35, cut: 400 }); bell(780, 0.05, 0.08); } },
  herodown: { gap: 1, play: () => { tone({ type: 'triangle', f: 330, to: 165, len: 0.6, vol: 0.14, cut: 1000 }); noise({ len: 0.3, vol: 0.12, cut: 400 }); } },
  heroback: { gap: 1, play: () => { bell(880, 0, 0.08); bell(1320, 0.12, 0.06); } },
  ward: { gap: 0.5, play: () => { bell(660, 0, 0.12, 1.2); bell(990, 0.08, 0.07, 1); } },
  levelup: { gap: 1, play: () => { [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f, len: 0.5, vol: 0.12, at: i * 0.1 })); bell(1047, 0.42, 0.1, 1.4); } },
  ability: { gap: 0.3, play: () => { bell(660, 0, 0.1, 0.8); noise({ len: 0.3, vol: 0.12, cut: 2200, at: 0.04 }); tone({ type: 'triangle', f: 330, to: 660, len: 0.25, vol: 0.1, at: 0.02 }); } },
  mend: { gap: 0.8, play: () => { tone({ type: 'sine', f: 520, to: 780, len: 0.3, vol: 0.04 }); tone({ type: 'sine', f: 660, to: 990, len: 0.3, vol: 0.03, at: 0.05 }); } },
  mandown: { gap: 0.4, play: () => tone({ type: 'triangle', f: 260, to: 150, len: 0.25, vol: 0.08, cut: 900 }) },
};


// Eric's recorded sound effects (27 Dec, the art kit's export/sfx): each made-in-the-browser sound above has a
// recorded one here, [file, volume]. They load once sound starts; until one is ready, the old sound plays.
export const SAMPLES = {
  arrow: ['combat/bow-shot', 0.35],
  bolt: ['combat/crossbow', 0.5],
  burst: ['combat/explode', 0.45],
  ember: ['magic/ignite', 0.4],
  kill: ['combat/defeat-foe', 0.3],
  leak: ['foes/gate-hit', 0.9],
  build: ['build/hammer', 1],
  upgrade: ['build/upgrade', 1],
  pulldown: ['build/demolish', 1],
  coin: ['coins/coin', 0.7],
  wavestart: ['stings/wave', 1],
  held: ['stings/held', 1],
  boss: ['foes/boss', 1],
  bossoff: ['foes/boss-down', 1],
  call: ['foes/raid-horn', 0.6],
  lost: ['stings/defeat', 1],
  won: ['stings/victory', 1],
  tap: ['ui/tap', 0.7],
  emberfall: ['magic/emberfall', 1],
  watch: ['combat/war-horn', 0.8],
  anvil: ['build/anvil', 0.5],
  heroskill: ['combat/slam', 0.9],
  herodown: ['combat/fall', 1],
  heroback: ['stings/respawn', 1],
  ward: ['magic/ward', 1],
  levelup: ['stings/level-up', 1],
  ability: ['magic/learn', 0.8],
  mend: ['magic/heal', 0.7],
  mandown: ['combat/hurt', 0.5],
  book: ['books/leather-open', 0.7],
  'ham-counting': ['coins/coins', 0.6],
  'ham-smithy': ['buildings/blacksmith', 0.6, 1.5],
  'ham-keepers': ['buildings/chapel', 0.55, 1.8],
  'ham-forgeyard': ['build/anvil', 0.5],
  'ham-lamphall': ['doors/wood-oak-open', 0.6, 1.4],
  'ham-cross': ['buildings/market-stall', 0.6, 1.4],
};
// A quiet bed under the music while the hamlet's picture is open: Eric's farmyard.
const BEDS = ['ambience/farmyard'];
export const SFX_FILES = [...new Set([...Object.values(SAMPLES).map((x) => x[0]), ...BEDS])].map((n) => `sfx/${n}.mp3`);
const bufs = new Map(); let sfxLoading = false;
function loadSfx() {
  if (sfxLoading || !ctx || typeof fetch !== 'function') return; sfxLoading = true;
  const names = [...new Set([...Object.values(SAMPLES).map((x) => x[0]), ...BEDS])];
  let i = 0;
  const next = () => { const n = names[i++]; if (!n) return; fetch(`sfx/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((ab) => ab && new Promise((ok) => ctx.decodeAudioData(ab, ok, () => ok(null)))).then((b) => { if (b) bufs.set(n, b); }).catch(() => {}).then(next); };
  for (let k = 0; k < 4; k++) next();
}
function playSample(name) {
  const m = SAMPLES[name], b = m && bufs.get(m[0]);
  if (!b) return false;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  const t = ctx.currentTime; src.buffer = b; g.gain.value = m[1]; src.connect(g); g.connect(master); src.start(t);
  if (m[2] && b.duration > m[2]) { g.gain.setValueAtTime(m[1], t + m[2] - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + m[2]); src.stop(t + m[2] + 0.05); }
  return true;
}
let bedNow = null;
export function bed(name) {
  if (bedNow) { const o = bedNow; bedNow = null; try { o.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => { try { o.src.stop(); } catch { /* gone */ } }, 2000); } catch { /* gone */ } }
  if (!name || muted || !ensure()) return;
  const b = bufs.get(name); if (!b) return;
  const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = b; src.loop = true;
  g.gain.value = 0; g.gain.setTargetAtTime(0.5, ctx.currentTime, 0.8); src.connect(g); g.connect(master); src.start(ctx.currentTime, Math.random() * b.duration);
  bedNow = { src, g };
}

export function play(name) {
  if (muted || pausedAll || hiddenNow) return;
  const s = SOUNDS[name];
  if (!s || !ensure() || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (lastAt[name] && now - lastAt[name] < s.gap) return;
  lastAt[name] = now;
  try { if (!playSample(name)) s.play(); } catch { /* a browser without some node type: stay quiet */ }
}

// The game's events, turned into sounds. Called once a frame with that frame's events.
const FROM_EVENT = {
  arrow: 'arrow', bolt: 'bolt', burst: 'burst', ember: 'ember', kill: 'kill', leak: 'leak',
  build: 'build', upgrade: 'upgrade', pulldown: 'pulldown', picked: 'coin', tile: 'tap',
  wavestart: 'wavestart', market: 'held', seasonend: 'held', bossenter: 'boss', bossoff: 'bossoff',
  call: 'call', lost: 'lost', won: 'won', spell: 'burst', heromove: 'anvil', heroskill: 'heroskill', herodown: 'herodown',
  heroback: 'heroback', ward: 'ward', levelup: 'levelup', manDown: 'mandown', ability: 'ability', mend: 'mend',
  bossmove: 'call', answered: 'levelup', find: 'tap', found: 'coin', warcry: 'boss', emerge: 'call', chip: 'tap',
};
export function fromEvents(events) {
  for (const e of events) {
    if (e.type === 'spell' && SOUNDS[e.spell]) play(e.spell);
    else if (FROM_EVENT[e.type]) play(FROM_EVENT[e.type]);
  }
}
