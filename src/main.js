// Defend the Realm: drawing, input and screens.
import { SHEETS, ABILITY_NAMES } from './sheets.js';
import {
  VERSION, W, H, COLS, ROWS, CELL, TOP, GATE, HEARTH, ROAD, TOWERS, ENEMIES, SEASONS, seasonOf, nextSeason, OFFERS,
  newGame, newReplay, REPLAY_CROWNS, build, startWave, update, towerAt, canBuild, canUpgrade, upgrade, nextUpgrade, nextUpgrades, masterOf, stats, towerCost, AIMS, AIMED, aimOf, setAim, canCallEarly, callEarly, earlyBonus, MASTER_FROM, PASSIVE, POSTED, postOf, pointAt, setRally, KEEP_TOWERS, COMBO_TIERS, comboTier, CAPSTONES, capNeed,
  cellAt, cellCenter, key, isHearth, nextCells, layTile, undoTile, clearRoad, tilesLeft,
  pickOffer, totalEnemies, isSpot, EXTRA_SPOTS,
  snapshot, restore, SEASON_SPOTS, pullDown, pullDownRefund, SPELLS, castSpell, spellReady, spellLeft, canGoOn, goOn, nightSeason, DIFFS, diffOf, setDiff,
  ABILITIES, hasAbility, abilityReady, abilityLeft, useAbility, CAMEO,
  MASTER_COST, BOSS_MOVES, moveOn, tapBoss, roadsAhead, roadName, SIDE_REWARD, changeDiff, tapFind, combosOf, combosAt, COMBOS,
  HEROES, HERO_ORDER, MASTERY, MASTERY_FROM, STAGES, STAGE_ORDER, CHALLENGES, newStage, heroStats, heroLevel, makeHero, moveHero, heroUp, heroSkill, heroSkillReady, heroSkillLeft,
  HERO_RANKS, heroRankOf, setHeroRanks, RANK_SEASON_XP, unseen,
} from './game.js';
import * as sound from './sound.js';
import { SCENES, SPEAKERS, SEASON_SCENES, TALE_ORDER, voiceKey, BARKS, barkKey, CAMEOS, cameoKey, HELD_LINES, heldKey, CAMEO_REPLIES, replyKey, BOSS_LINES, bossLineKey, HERO_MID, midKey, HERO_PICK, pickKey } from './story.js';
import { VOICED } from './voices.js';
import { BUILDINGS, newHamlet, cleanHamlet, perks, nextLevel, canBuy, buy, bankRun, keptHome, markBanked, records, DEEDS, levelOf, pointsOf, canLearn, learn, unlearnAll, TALENTS, BRANCHES, MAX_LEVEL, forkOf } from './hamlet.js';

// Road-laying is parked for a later bonus mode. Add ?mode=road to the address to play it.
const MODE = (() => { try { return new URLSearchParams(location.search || '').get('mode') === 'road' ? 'road' : 'season'; } catch { return 'season'; } })();
const waves = () => seasonOf(S).waves.length;

const canvas = document.getElementById('game');
let ctx = canvas.getContext('2d'); // swapped for a moment to draw a foe's portrait
const hud = {
  crowns: document.getElementById('crowns'),
  embers: document.getElementById('embers'),
  wave: document.getElementById('wave'),
};
const sheet = document.getElementById('sheet');
const pop = document.getElementById('pop');
const overlay = document.getElementById('overlay');

// ---------- saves ----------
// Both live in this browser's storage: the hamlet, and the run in progress (saved between waves).
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage is off: play without saves */ } },
};
const HAMLET_KEY = 'dtr-hamlet', RUN_KEY = 'dtr-run', SOUND_KEY = 'dtr-sound', TIPS_KEY = 'dtr-tips', DIFF_KEY = 'dtr-diff', BUZZ_KEY = 'dtr-buzz';
let HAM = cleanHamlet(store.get(HAMLET_KEY));
let buzzOn = store.get(BUZZ_KEY) !== false;
// Foes' life bars (Eric, 26 Dec): hidden unless the pointer is over a foe or it's been tapped, with a
// Settings switch to show them all.
const BARS_KEY = 'dtr-bars';
let barsAll = store.get(BARS_KEY) === true;
let hoverFoe = null, inspectFoe = null;
let rallyTower = null; // a garrison whose men are being moved
const barFor = (e) => barsAll || e === hoverFoe || e === inspectFoe;
const buzz = (ms) => { if (buzzOn && typeof navigator !== 'undefined' && navigator.vibrate) { try { navigator.vibrate(ms); } catch { /* not allowed */ } } };
let lastSave = '';
function persist() {
  if (S.mode !== 'season') return;
  const snap = snapshot(S);
  if (!snap) return; // mid-wave: keep the save from before the wave
  const json = JSON.stringify(snap);
  if (json !== lastSave) { lastSave = json; store.set(RUN_KEY, snap); }
}

// The hero for the next run, chosen on the hero screen: Erwin Teluron or Gideon Castell.
const HERO_KEY = 'dtr-hero';
let HERO = HERO_ORDER.includes(store.get(HERO_KEY)) ? store.get(HERO_KEY) : 'erwin';
const heroFirst = (k = S.hero ? S.hero.kind : HERO) => (HEROES[k].name.startsWith('The ') ? HEROES[k].name : HEROES[k].name.split(' ')[0]); // always "The Fox" (Eric, 19 Dec)
const cap1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// The first two heroes stand with you from the start; the others join once a season is held (drafts).
const HERO_JOINS = { simonus: 0, pike: 1, fox: 2, eryss: 3 };
// Playtest (Eric, 20 Dec): a switch in Settings opens every hero, tower, map place and tale at once,
// without touching saved progress.
const PLAYTEST_KEY = 'dtr-playtest';
let PLAYTEST = store.get(PLAYTEST_KEY) === true;
const unlockAll = () => ({ ballista: true, forge: true, cairn: true, lamp: true, garrison: true });
function perksNow() {
  const p = perks(HAM);
  if (PLAYTEST) Object.assign(p, unlockAll());
  return p;
}
// Every hero is open from the start (Eric, 22 Dec); ranks are what grows with play.
const heroOpen = (k) => !!HEROES[k];
const heroXp = (k) => ((HAM.heroXp || {})[k]) || 0;
const heroRank = (k) => (PLAYTEST ? HERO_RANKS.length : heroRankOf(heroXp(k)));
const syncRanks = () => setHeroRanks(Object.fromEntries(HERO_ORDER.map((k) => [k, heroRank(k)])));
syncRanks();
if (!heroOpen(HERO)) HERO = 'erwin';
const chosenDiff = () => (DIFFS[store.get(DIFF_KEY)] ? store.get(DIFF_KEY) : 'steady');
let S = newGame({ mode: MODE, perks: perksNow(), diff: chosenDiff(), hero: HERO });
let selected = null; // { cell: [c, r] } for an empty square, { tower } for a built one
let painting = false; // finger held down while laying road
let paused = false;
let speed = 1; // steps of the rules per frame
let aiming = null; // a spell waiting for a tap on the road
const SPEEDS = [1, 2, 3, 5, 10];
const pauseBtn = document.getElementById('pause');
const speedBtn = document.getElementById('speed');
const soundBtn = document.getElementById('sound');
const guideBtn = document.getElementById('guidebtn');
const guide = document.getElementById('guide');
guide.hidden = true;

// The pause card: a parchment plaque over the field with where the year stands and how the
// road is going, and one big button back to the fight. The field stays live for building.
const pauseCard = document.getElementById('pausecard');
const LIBRARY_URL = 'https://gunderse.github.io/wellon-library/';
function toLibrary() {
  try { if (inRun) persist(); } catch { /* nothing to save */ }
  sound.stopVoice();
  location.href = LIBRARY_URL;
}
function renderPauseCard() {
  if (!pauseCard) return;
  const show = paused && !!overlay.hidden && !S.over && S.phase !== 'won' && S.phase !== 'lost';
  pauseCard.hidden = !show;
  if (!show || !pauseCard.replaceChildren) return;
  const sn = seasonOf(S);
  const fight = S.towers.filter((x) => !PASSIVE[x.kind]).sort((a, b) => (b.kills || 0) - (a.kills || 0) || (b.dealt || 0) - (a.dealt || 0))[0];
  const stat = (n, label) => el('div', { class: 'pstat' }, [el('b', { text: String(n) }), el('span', { text: label })]);
  pauseCard.replaceChildren(
    el('p', { class: 'kicker', text: `${sn.name} · wave ${S.wave + 1} of ${waves()}` }),
    el('h2', { text: 'Paused' }),
    el('div', { class: 'prule' }),
    el('div', { class: 'pstats' }, [
      stat(S.killed || 0, 'turned back'),
      stat(S.embers, S.embers === 1 ? 'ember left' : 'embers left'),
      stat(S.towers.length, S.towers.length === 1 ? 'tower' : 'towers'),
      stat(S.crowns, 'crowns'),
    ]),
    ...(fight && fight.kills ? [el('p', { class: 'pbest', text: `Best tower: ${fight.level > 2 ? masterOf(fight).name : TOWERS[fight.kind].name}, ${fight.kills} turned back` })] : []),
    ...(S.hero && S.hero.kills ? [el('p', { class: 'pbest', text: `${HEROES[S.hero.kind].name.startsWith('The ') ? HEROES[S.hero.kind].name : HEROES[S.hero.kind].name.split(' ')[0]}: ${S.hero.kills} turned back` })] : []),
    el('p', { class: 'pnote', text: 'You can still build and upgrade while the road waits.' }),
    ...(S.mode === 'season' && inRun && S.replay === undefined ? [el('div', { class: 'pdiff' }, [
      el('span', { class: 'pdk', text: 'Difficulty' }),
      el('div', { class: 'pdrow' }, Object.keys(DIFFS).map((d) => el('button', { class: 'pd' + (S.diff === d ? ' on' : ''), text: DIFFS[d].name, on: () => { if (changeDiff(S, d)) { store.set(DIFF_KEY, d); persist(); } renderPauseCard(); } }))),
      el('span', { class: 'pdnote', text: 'A change counts for foes from the next wave on.' }),
    ])] : []),
    // Hamlet and map in a season; back to the Wellon library from any battle (Eric, 23 Dec), the
    // year saved first so the title screen offers Carry on when he comes back.
    el('div', { class: 'pgo' }, [
      ...(S.mode === 'season' && inRun ? [
        el('button', { class: 'tround' + (pointsOf(HAM) > 0 ? ' glowcall' : ''), 'aria-label': 'The hamlet', ...(pointsOf(HAM) > 0 ? { 'data-badge': String(pointsOf(HAM)) } : {}), on: () => { showMap.kept = false; showHamlet(); } }, [el('span', { class: 'trpic' }, [el('img', { src: 'art/ui-md-hamlet.webp', alt: '' })]), el('span', { class: 'trname', text: 'Hamlet' })]),
        el('button', { class: 'tround', 'aria-label': 'The map', on: () => { showMap.kept = false; showMap(backToField); } }, [el('span', { class: 'trpic' }, [el('img', { src: 'art/ui-md-map.webp', alt: '' })]), el('span', { class: 'trname', text: 'Map' })]),
      ] : []),
      el('button', { class: 'tround', 'aria-label': 'Save and go to the Wellon library', on: toLibrary }, [el('span', { class: 'trpic' }, [el('img', { src: 'art/ui-md-ledger.webp', alt: '' })]), el('span', { class: 'trname', text: 'Library' })]),
    ]),
    el('button', { class: 'btn gold presume', text: 'Back to the fight', on: () => setPaused(false) }),
  );
}
// Two kinds of pause: the player's own (the pause button, Space, or leaving the app) stops the
// music and the sound too; a dialog that holds the game still (settings, a master path, a new
// foe's card) stops only the game, and the music plays on, as Eric asked.
let playerPaused = false;
function setPaused(p, byPlayer = false) {
  paused = p;
  if (byPlayer) playerPaused = p;
  if (!p) playerPaused = false;
  sound.pauseAll(p && playerPaused);
  renderPauseCard();
  pauseBtn.textContent = p ? '▶' : '❚❚';
  pauseBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
  pauseBtn.classList.toggle('on', p);
}
pauseBtn.addEventListener('click', () => setPaused(!paused, true));
// Faster and slower are separate, so going back to normal speed never passes through 10x
// (Eric, 20 Dec). A tap on the speed itself goes straight back to 1x.
const slowerBtn = document.getElementById('slower'), fasterBtn = document.getElementById('faster');
function setSpeed(v) {
  speed = SPEEDS.includes(v) ? v : 1;
  speedBtn.textContent = speed + 'x';
  speedBtn.classList.toggle('on', speed > 1);
  if (slowerBtn) slowerBtn.disabled = speed === SPEEDS[0];
  if (fasterBtn) fasterBtn.disabled = speed === SPEEDS[SPEEDS.length - 1];
}
const stepSpeed = (d) => setSpeed(SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, SPEEDS.indexOf(speed) + d))]);
speedBtn.addEventListener('click', () => setSpeed(speed > 1 ? 1 : 2));
if (slowerBtn) slowerBtn.addEventListener('click', () => stepSpeed(-1));
if (fasterBtn) fasterBtn.addEventListener('click', () => stepSpeed(1));
setSpeed(speed);
// Sound starts on the first tap (browsers ask for that); the choice to mute is kept.
function setSound(on) {
  sound.setMuted(!on);
  soundBtn.setAttribute('aria-label', on ? 'Mute sound' : 'Turn sound on');
  soundBtn.classList.toggle('off', !on);
  store.set(SOUND_KEY, on);
}
soundBtn.addEventListener('click', () => { sound.unlock(); setSound(sound.isMuted()); });
window.addEventListener('pointerdown', () => sound.unlock(), { capture: true });
// No zooming the page by a double tap or a pinch: Safari ignores the viewport's "no zoom", and a
// zoomed page could only be put back with a reload (Eric's phone, 20 Dec).
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
// The double tap itself is stopped by touch-action: manipulation in style.css, which keeps fast taps working.
window.addEventListener('keydown', () => sound.unlock(), { capture: true });
setSound(store.get(SOUND_KEY) !== false);
const VOL_KEY = 'dtr-vol';
{ const v = store.get(VOL_KEY); if (v && typeof v === 'object') sound.setVolumes(v.fx, v.music); }
// First-game tips: each shows once, at the moment it helps, and can all be turned off.
const tipBox = document.getElementById('tip');
tipBox.hidden = true;
let TIPS = store.get(TIPS_KEY);
if (!TIPS || typeof TIPS !== 'object') TIPS = { seen: {}, off: false };
TIPS.seen = TIPS.seen || {};
let tipNow = null;
const TIP_TEXT = {
  build: 'Tap a ring beside the road to see a tower and its reach. Tap the tower again to build it.',
  send: 'When you are ready, tap Send the wave. The buttons at the top pause the game and speed it up.',
  upgrade: 'A gold arrow over a tower means you can afford to upgrade it. Tap the tower to see how.',
  early: 'The whole wave is out on the road. You can call the next one now for extra crowns.',
  guide: 'If you forget what a tower does, tap the guidebook at the top: it lists them all.',
  hero: 'Your hero holds the road beside the towers. Tap the hero, then the road, to move them. Their skill is the button under their face.',
  power: 'A tower at its third level has a power of its own, and it waits for you. When a gold spark shows on the tower, tap the tower, then the power on the left of its ring. It needs a while before it can be used again.',
  night: 'The Long Night has no end. Each night is harder, and each closes with a boss come back stronger. Hold as long as you can.',
};
function wantTip() {
  if (TIPS.off || !overlay.hidden || S.mode !== 'season' || coachOn()) return null;
  if (!wide && S.phase === 'wave') return null; // on a phone, tips wait for the break between waves
  const want = (k) => (!TIPS.seen[k] ? k : null);
  if (S.night && S.phase === 'prep') return want('night');
  if (S.phase === 'wave' && S.towers.some((t) => abilityReady(S, t))) { const k = want('power'); if (k) return k; }
  if (S.phase === 'prep' && !S.towers.length) return want('build');
  if (S.phase === 'prep' && S.wave === 0 && S.season === 0 && S.towers.length) return want('send');
  if (S.hero && S.phase === 'prep' && S.wave === 1 && S.season === 0) return want('hero');
  if (S.phase === 'prep' && S.wave >= 1) {
    const up = S.towers.some((t) => { const u = nextUpgrade(S, t); return u && S.crowns >= u.cost; });
    if (up) return want('upgrade');
    if (S.wave >= 2) return want('guide');
  }
  if (canCallEarly(S)) return want('early');
  return null;
}
let tipTimer = 0;
function hideTip() { tipNow = null; tipBox.hidden = true; }
// A tip never sits over the panel at the bottom (the next wave, Send the wave): if they'd meet, the
// tip moves up to sit just above it (Eric, 20 Dec: a tip hid the wave's foes and their NEW mark).
function placeTip() {
  if (tipBox.hidden || !tipBox.getBoundingClientRect || !sheet.getBoundingClientRect) return;
  tipBox.style.bottom = '';
  // Clear of the powers column, whichever side it stands on.
  const sp = document.getElementById('spells'), z0 = uiZoom() || 1;
  tipBox.style.left = ''; tipBox.style.right = '';
  if (!wide && sp && sp.getBoundingClientRect) {
    const r = sp.getBoundingClientRect();
    if (r.width && r.left < innerWidth / 2) tipBox.style.left = `${Math.round((r.right + 8) / z0)}px`;
    else if (r.width) tipBox.style.right = `${Math.round((innerWidth - r.left + 8) / z0)}px`;
  }
  const t = tipBox.getBoundingClientRect(), sh = sheet.getBoundingClientRect();
  const z = uiZoom() || 1;
  const meet = sh.height && !sheet.hidden && t.bottom > sh.top && t.top < sh.bottom && t.right > sh.left && t.left < sh.right;
  if (meet) tipBox.style.bottom = `${Math.round((innerHeight - sh.top + 8) / z)}px`;
  // Whatever moved it, it ends wholly on screen (Eric, 23 Dec: a tip ran off the bottom right).
  const b = tipBox.getBoundingClientRect();
  if (b.bottom > innerHeight - 8 || b.top < 8) tipBox.style.bottom = `${Math.round(Math.max(8, Math.min(innerHeight - b.height - 8, innerHeight - b.bottom)) / z)}px`;
  if (b.right > innerWidth - 8) { tipBox.style.left = 'auto'; tipBox.style.right = `${Math.round(8 / z)}px`; }
  if (b.left < 8) { tipBox.style.left = `${Math.round(8 / z)}px`; }
}
function checkTip() {
  const k = wantTip();
  if (k === tipNow) return;
  if (!k) { if (tipNow) hideTip(); return; }
  tipNow = k;
  // A slim strip at the edge of the field, never over the middle of it. It fades by itself
  // after a while and counts as seen.
  const seen = () => { TIPS.seen[k] = true; store.set(TIPS_KEY, TIPS); };
  tipBox.replaceChildren(
    el('span', { class: 'tipicon', text: '💡' }),
    el('p', { text: TIP_TEXT[k] }),
    el('div', { class: 'row' }, [
      el('button', { class: 'quiet', text: 'No more tips', on: () => { TIPS.off = true; store.set(TIPS_KEY, TIPS); hideTip(); } }),
      el('button', { class: 'ghost', text: 'Got it', on: () => { seen(); hideTip(); } }),
    ]),
  );
  tipBox.hidden = false;
  placeTip();
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => { if (tipNow === k) { seen(); hideTip(); } }, 9000);
}
// The tower guide: every tower, what it does, how far it reaches, how it is upgraded, and where to find it.
const reachWord = (r) => (r <= 85 ? 'short' : r <= 100 ? 'middling' : r <= 130 ? 'long' : 'very long');
const UNLOCKED_BY = { ballista: 'ballista', forge: 'forgeplans', cairn: 'cairnlore', lamp: 'lamplighters', garrison: 'musterroll' };
let pausedBeforeGuide = false;
function showGuide() {
  pausedBeforeGuide = paused;
  setPaused(true);
  const rows = Object.keys(TOWERS).map((k) => {
    const d = TOWERS[k];
    const known = S.unlocked[k];
    const offer = UNLOCKED_BY[k] && OFFERS[UNLOCKED_BY[k]];
    const where = known ? '' : k === 'ballista'
      ? `Not yet yours: look for ${offer.name} in the market, or build the smithy in the hamlet.`
      : `Not yet yours: look for ${offer.name} in the market${k === 'lamp' || k === 'garrison' ? '' : ' from Goldturn on'}.`;
    const how = POSTED[k] ? 'Its men hold the nearest road in reach, or the stretch you send them to; bosses and fliers pass them.' : PASSIVE[k] ? 'Shoots nothing.' : AIMED[k] ? 'Can be told what to aim at.' : 'Hits everything near it at once.';
    return el('div', { class: 'grow' + (known ? '' : ' locked') }, [
      icon(k),
      el('div', { class: 'gtext' }, [
        el('p', { class: 'gname', text: `${d.name} · ${d.cost} crowns` }),
        el('p', { class: 'gline', text: `${d.blurb}. ${how} Reach: ${reachWord(d.range)}.` }),
        el('p', { class: 'gline', text: `Upgrade: ${d.upgrade.name}, ${d.upgrade.cost} crowns. ${d.upgrade.blurb}.` }),
        el('p', { class: 'gline', text: `Master, choose one path ${MASTER_FROM ? 'from Goldturn on' : 'any time'}:` }),
        ...d.masters.map((m) => el('p', { class: 'gline path', text: `${m.name}, ${Math.round(m.cost * MASTER_COST)} crowns. ${m.blurb}.` })),
        ...(CAPSTONES[k] ? [el('p', { class: 'gline', text: `Capstone, earned as it strikes, in three ranks: ${CAPSTONES[k].name}. At its first rank ${CAPSTONES[k].blurb(1)}.` })] : []),
        ...(where ? [el('p', { class: 'gline where', text: where })] : []),
      ]),
    ]);
  });
  guide.replaceChildren(dialog({ cls: 'guidepanel', title: 'The towers', close: hideGuide, body: [
    el('button', { class: 'btn gold treebtn', text: 'See the growth tree', on: () => { guide.hidden = true; showTree(() => { overlay.hidden = true; setPaused(pausedBeforeGuide); }); } }),
    el('p', { class: 'gnote', text: 'Tap a ring, then a tower, to see its reach before you build. A gold arrow over a tower means you can afford its next upgrade; a faint one means not yet. Tap a foe to see its life; point at or tap a combo link to see what it gives.' }),
    comboBook(),
    ...rows,
    ...(finePointer() ? [el('div', { class: 'keys' }, [el('p', { class: 'gname', text: 'Keys' }), ...KEYS.map(([key, what]) => el('p', { class: 'keyrow' }, [el('kbd', { text: key }), el('span', { text: what })]))])] : []),
  ], foot: [el('button', { class: 'primary', text: 'Back to the road', on: hideGuide })] }));
  guide.hidden = false;
}
// The combos found so far, and a blank slot for each one still to find, with no hint of what it is.
function comboBook() {
  const got = HAM.combos || {};
  const n = COMBOS.filter((cb) => got[cb.id]).length;
  return el('div', { class: 'combobook' }, [
    el('p', { class: 'gname', text: `Combos found: ${n} of ${COMBOS.length}` }),
    el('p', { class: 'gline', text: 'Some towers help each other when they stand close together. Each pair you find is kept here.' }),
    el('div', { class: 'cbgrid' }, COMBOS.map((cb) => got[cb.id]
      ? el('div', { class: 'cbslot found' }, [el('img', { src: `art/cb-${cb.id}.webp`, alt: '' }), el('div', {}, [el('p', { class: 'cbname', text: cb.name }), el('p', { class: 'cbpair', text: `${TOWERS[cb.a].name} with ${TOWERS[cb.b].name.toLowerCase()}` }), el('p', { class: 'cbblurb', text: cb.blurb + '.' })])])
      : el('div', { class: 'cbslot unknown', 'aria-label': 'A combo not found yet' }, [el('span', { class: 'cbq', text: '?' }), el('p', { class: 'cbname', text: 'Not found yet' })]))),
  ]);
}
const finePointer = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: fine)').matches;
function hideGuide() {
  guide.hidden = true;
  setPaused(pausedBeforeGuide);
}
guideBtn.addEventListener('click', () => (guide.hidden ? showGuide() : hideGuide()));
const mapBtn = document.getElementById('mapbtn');
if (mapBtn) mapBtn.addEventListener('click', openJourney);
// Space pauses on a keyboard; leaving the app pauses on a phone.
// Keys on a computer: Space pauses, F changes speed, 1–9 pick a tower for the open ring (press
// again to build), U upgrades the selected tower, Delete demolishes it (press twice), Q and W ready
// the spells, Enter sends the wave or calls it early, Escape closes what's open.
const KEYS = [['Space', 'pause'], ['F / D', 'faster / slower'], ['1–9', 'pick a tower, press again to build'], ['U', 'upgrade'], ['A', 'the tower\'s ability'], ['Delete', 'demolish (twice)'], ['Q / W', 'spells'], ['E', 'move the hero'], ['R', "the hero's skill"], ['Enter', 'send the wave'], ['Esc', 'close']];
window.addEventListener('keydown', (ev) => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  if (ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName || '')) return;
  const k = ev.key || '';
  if (ev.code === 'Space') { ev.preventDefault(); setPaused(!paused, true); return; }
  if (k === 'Escape') {
    if (aiming) { aiming = null; renderSpells(); renderSheet(); } else if (selected) close();
    return;
  }
  if (!overlay.hidden && S.phase !== 'wave') return; // a card is open: leave the keys to it
  const lower = k.toLowerCase();
  if (lower === 'f' || k === '+' || k === '=') { stepSpeed(1); return; }
  if (lower === 'd' || k === '-') { stepSpeed(-1); return; }
  if (lower === 'q' && spellBtns.emberfall) { spellBtns.emberfall.click(); return; }
  if (lower === 'w' && spellBtns.watch) { spellBtns.watch.click(); return; }
  if (lower === 'e' && heroBtn) { heroBtn.click(); return; }
  if (lower === 'r' && heroSkillBtn) { heroSkillBtn.click(); return; }
  if (/^[1-9]$/.test(k) && selected && selected.cell) {
    const kinds = Object.keys(TOWERS).filter((x) => S.unlocked[x]);
    const kind = kinds[Number(k) - 1];
    if (!kind) return;
    const [c, r] = selected.cell;
    if (selected.pick === kind) { if (build(S, c, r, kind)) close(); } else { selected.pick = kind; renderPop(); }
    return;
  }
  if (lower === 'u' && selected && selected.tower) {
    const t = selected.tower;
    if (t.level === 2 && nextUpgrades(S, t).length > 1) showMasterCard(t);
    else if (upgrade(S, t, 0)) { selected.aimOpen = false; renderPop(); }
    return;
  }
  if (lower === 'a' && selected && selected.tower) { if (useAbility(S, selected.tower)) renderPop(); return; }
  if ((k === 'Delete' || k === 'Backspace') && selected && selected.tower) {
    const b = pop.querySelector && pop.querySelector('.demolish');
    if (b) b.click();
    return;
  }
  if (k === 'Enter') {
    const b = sheet.querySelector && sheet.querySelector('button.primary');
    if (b && !b.disabled) { ev.preventDefault(); b.click(); }
  }
});
// A hidden tab goes quiet in every phase, not only during a wave: before v0.52.1 the title and hamlet
// music played on in a background tab for as long as it stayed open (a night, once). A wave also pauses.
document.addEventListener?.('visibilitychange', () => {
  sound.setHidden(document.hidden);
  if (document.hidden && S.phase === 'wave') setPaused(true, true);
});
let dpr = 1, scale = 1, offX = 0, offY = 0, vw = 0, vh = 0;


// Room kept clear for the top bar and the bottom sheet, measured from the page itself, so a
// phone's notch and home bar, a long hint or a second button never cover the board.
let topRoom = 96, bottomRoom = 130;
let wide = false;   // the bars sit in a floating column on the right instead of top and bottom
let turned = false; // the board lies on its side, gate on the left, so it fills a landscape screen
let SIDE = 352;     // width of the floating column, with its margin
let stackRoom = { top: 96, bottom: 130 }; // last measured top and bottom bars, kept to weigh the two layouts
let ctlRow = { top: 56, left: 220, height: 44 }; // where the top buttons sit; the boss bar shares their row
const rootStyle = document.documentElement && document.documentElement.style;
const hudEl = document.getElementById('hud');
function measureRoom() {
  const ctl = document.getElementById('ctl');
  const box = ctl && ctl.getBoundingClientRect ? ctl.getBoundingClientRect() : null;
  // On a wide screen the buttons sit just under the top card, however many lines it takes.
  const hudBox = wide && hudEl && hudEl.getBoundingClientRect ? hudEl.getBoundingClientRect() : null;
  if (hudBox && hudBox.bottom > 0 && ctl.style) ctl.style.top = Math.ceil(hudBox.bottom + 8) / uiZoom() + 'px';
  else if (ctl && ctl.style) ctl.style.top = '';
  const topNow = box && box.bottom > 0 ? Math.ceil(box.bottom) + 8 : 96;
  if (box && box.bottom > 0) ctlRow = { top: box.top, left: box.left, height: box.height };
  const sheetNow = sheet.getBoundingClientRect ? Math.ceil(vh - sheet.getBoundingClientRect().top) + 6 : 130;
  // The bottom room only grows during a session, so the board doesn't jump as hints change.
  const t = topNow, b = Math.max(bottomRoom, Math.min(sheetNow, vh * 0.4));
  if (t === topRoom && b === bottomRoom) return false;
  topRoom = t; bottomRoom = b;
  if (!wide) stackRoom = { top: t, bottom: b };
  return true;
}
// World point to screen point. When turned, the world's x runs down the screen and its y across.
function toScreen(x, y) { return turned ? [offX + y * scale, offY + x * scale] : [offX + x * scale, offY + y * scale]; }
// The board's own squares on screen: left, top, width, height.
function boardRect() {
  const [x0, y0] = toScreen(0, TOP), [x1, y1] = toScreen(W, TOP + ROWS * CELL);
  return { left: Math.min(x0, x1), top: Math.min(y0, y1), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0) };
}
function resize() {
  // Pixels per CSS pixel as the screen really shows them: the device's ratio times any page zoom
  // (on a phone a pinch or double tap zooms the page, and a canvas drawn at the plain ratio is
  // then stretched and soft, while text and buttons are redrawn sharp). Capped for memory.
  const vvz = window.visualViewport && window.visualViewport.scale > 1 ? window.visualViewport.scale : 1;
  dpr = Math.min((window.devicePixelRatio || 1) * vvz, 4);
  vw = window.innerWidth;
  vh = window.innerHeight;
  // The field always fills the whole screen; the bars float over its edges. On a landscape
  // screen the board turns on its side. The bars go either top and bottom or in a column on
  // the right, whichever leaves the board bigger.
  turned = vw > vh;
  const bw = (turned ? ROWS : COLS) * CELL, bh = (turned ? COLS : ROWS) * CELL;
  SIDE = Math.round(Math.max(272, Math.min(352, vw * 0.32)) * uiZoom());
  const stackScale = Math.min(vw / bw, (vh - stackRoom.top - stackRoom.bottom) / bh);
  // Margins round the board in the side layout, so the road's way in never runs along a screen
  // edge (Eric, 23 Dec, iPad): a little on the left, and room under the gate at the bottom.
  const EDGE_L = vw >= 900 ? 34 : 14, EDGE_B = vw >= 900 ? 40 : 18;
  const sideScale = Math.min((vw - SIDE - 12 - EDGE_L - 12) / bw, (vh - 12 - 40 - EDGE_B) / bh);
  const wasWide = wide;
  // A landscape tablet always takes the side layout, even when its board comes out a little smaller, so the
  // right of the screen holds the bars, the hero and the powers rather than empty grass, and nothing
  // covers the board's bottom edge where the road comes in.
  wide = vw >= 560 && (sideScale > stackScale * 1.04 || (turned && vw >= 900));
  if (wide !== wasWide) bottomRoom = wide ? 130 : stackRoom.bottom;
  if (document.body && document.body.classList) document.body.classList.toggle('wide', wide);
  if (rootStyle && rootStyle.setProperty) { rootStyle.setProperty('--side', (SIDE - 16) / uiZoom() + 'px'); rootStyle.setProperty('--ui', String(uiZoom())); }
  measureRoom();
  let left, top, roomW, roomH;
  if (wide) {
    // 40 above for the boss bar. The cards float on the right; when the screen is wide enough
    // the board sits in the middle, with field on both sides, rather than pushed to the left.
    left = 6 + EDGE_L; top = 6 + 40; roomW = vw - SIDE - 12 - EDGE_L - 12; roomH = vh - 12 - 40 - EDGE_B;
    const k = Math.min(roomW / bw, roomH / bh), spare = vw - bw * k;
    if (spare / 2 >= SIDE + EDGE_L) { left = 0; roomW = vw; }
  }
  else { left = 0; top = topRoom; roomW = vw; roomH = vh - topRoom - bottomRoom; }
  scale = Math.min(roomW / bw, roomH / bh);
  // Center the board in its room; turned, the world's TOP edge lies on the left.
  const ox = left + (roomW - bw * scale) / 2, oy = top + (roomH - bh * scale) / 2;
  if (turned) { offX = ox - TOP * scale; offY = oy; }
  else { offX = ox; offY = oy - TOP * scale; }
  // Whole device pixels, so the field is drawn crisp rather than smeared between pixels.
  offX = Math.round(offX * dpr) / dpr;
  offY = Math.round(offY * dpr) / dpr;
  window.dtrView = { scale, offX, offY, topRoom, bottomRoom, wide, turned, side: SIDE, toScreen, board: boardRect() }; // read by the tests
  if (wide) topRoom = 8;
  if (rootStyle && rootStyle.setProperty) {
    rootStyle.setProperty('--top-band', topRoom + 'px');
    rootStyle.setProperty('--bottom-band', bottomRoom + 'px');
    rootStyle.setProperty('--tip-top', topRoom + 'px');
  }
  const nw = Math.round(vw * dpr), nh = Math.round(vh * dpr);
  if ((nw !== canvas.width || nh !== canvas.height) && typeof clearPrep === 'function' && PREP_READY) clearPrep();
  canvas.width = nw;
  canvas.height = nh;
  canvas.style.width = vw + 'px';
  canvas.style.height = vh + 'px';
  // Safari can keep a stale low-resolution layer for the canvas; hiding and showing it once rebuilds it.
  canvas.style.display = 'none'; void canvas.offsetHeight; canvas.style.display = 'block';
}
window.addEventListener('resize', resize);
if (window.visualViewport && window.visualViewport.addEventListener) window.visualViewport.addEventListener('resize', () => { const z = window.visualViewport.scale || 1; if (Math.abs(z - (window.__lastVvz || 1)) > 0.01) { window.__lastVvz = z; resize(); } });
resize();

function toWorld(clientX, clientY) {
  return turned ? [(clientY - offY) / scale, (clientX - offX) / scale] : [(clientX - offX) / scale, (clientY - offY) / scale];
}

// Drawing in the world. setWorld puts the canvas in world units (turned on a landscape screen).
// upright draws one piece (a tower, a walker, a tree) at its world spot but standing up on
// screen, so pictures never lie on their side when the board does.
let shakeNow = 0;
function setWorld(c = ctx) {
  const d = dpr * scale;
  if (turned) c.setTransform(0, d, d, 0, dpr * (offX + shakeNow), dpr * offY);
  else c.setTransform(d, 0, 0, d, dpr * (offX + shakeNow), dpr * offY);
}
function upright(x, y, fn, c = ctx) {
  if (!turned) return fn();
  const d = dpr * scale, [sx, sy] = toScreen(x, y);
  c.save(); c.setTransform(d, 0, 0, d, dpr * (sx + shakeNow) - d * x, dpr * sy - d * y);
  try { return fn(); } finally { c.restore(); }
}

// Lays a tile if the finger is on a square the road can grow into.
function tryLay(ev) {
  const cell = cellAt(...toWorld(ev.clientX, ev.clientY));
  if (cell && layTile(S, cell[0], cell[1])) renderSheet();
}

canvas.addEventListener('pointerdown', (ev) => {
  if (S.phase === 'won' || S.phase === 'lost' || S.phase === 'turned') return;
  if (S.phase === 'road') { painting = true; tryLay(ev); return; }
  const pl = plaque();
  if (pl && ev.clientX >= pl.x && ev.clientX <= pl.x + pl.w && ev.clientY >= pl.y && ev.clientY <= pl.y + pl.h) { plaqueTap(); return; }
  // A boss's move or a find in the grass, tapped: answered or taken, and nothing else happens.
  {
    const [wx, wy] = toWorld(ev.clientX, ev.clientY);
    const said = tapBoss(S, wx, wy);
    if (said) { buzz(12); renderHud(); return; }
    const f = tapFind(S, wx, wy);
    if (f) {
      buzz(8); renderHud();
      if (f.kind === 'crow') S.texts.push({ x: f.x, y: f.y - 40, text: CROW_NEWS[(crowN++) % CROW_NEWS.length], t: 0, crow: true });
      return;
    }
  }
  // A tower or an empty ring under the finger always comes first: a hero standing beside it, or a
  // power still waiting for its target, never swallows the tap (Eric's phone, 21 Dec).
  const hitCell = cellAt(...toWorld(ev.clientX, ev.clientY));
  const hitTower = hitCell && towerAt(S, hitCell[0], hitCell[1]);
  const hitSpot = hitCell && !hitTower && !S.roadSet.has(key(...hitCell)) && !isHearth(...hitCell) && isSpot(S, ...hitCell);
  if ((hitTower || hitSpot) && aiming) { aiming = null; renderSpells(); }
  if (hitTower || hitSpot) { selected = hitTower ? { tower: hitTower } : { cell: hitCell }; renderSheet(); return; }
  if (aiming === 'rally') {
    const [x, y] = toWorld(ev.clientX, ev.clientY);
    if (rallyTower && S.towers.includes(rallyTower) && setRally(S, rallyTower, x, y)) { aiming = null; rallyTower = null; persist(); renderSpells(); renderSheet(); }
    else S.texts.push({ x, y, text: 'Out of reach', t: 0, stolen: true });
    return;
  }
  if (aiming === 'hero') {
    if (moveHero(S, ...toWorld(ev.clientX, ev.clientY))) { aiming = null; renderSpells(); renderSheet(); }
    else { const [x, y] = toWorld(ev.clientX, ev.clientY); S.texts.push({ x, y, text: 'On the road', t: 0, stolen: true }); }
    return;
  }
  if (S.hero && heroUp(S)) { // a tap on the hero readies a move
    const [wx, wy] = toWorld(ev.clientX, ev.clientY);
    if (Math.hypot(wx - S.hero.x, wy - (S.hero.y - 12)) < 20) { aiming = 'hero'; selected = null; renderSpells(); renderSheet(); return; }
  }
  if (aiming) {
    const k = aiming;
    if (castSpell(S, k, ...toWorld(ev.clientX, ev.clientY))) { aiming = null; renderSpells(); renderSheet(); }
    else { const [x, y] = toWorld(ev.clientX, ev.clientY); S.texts.push({ x, y, text: 'On the road', t: 0, stolen: true }); }
    return;
  }
  // A tap on a link's token shows what the link gives; any other tap puts it away.
  { const m = comboAt(...toWorld(ev.clientX, ev.clientY)); if (m && ev.pointerType !== 'mouse') { showComboTip(m); return; } if (ev.pointerType !== 'mouse') showComboTip(null); }
  // A tap on a foe shows what it is and how much life it has left.
  { const f = foeAt(...toWorld(ev.clientX, ev.clientY)); if (f) { inspect(f); return; } }
  const cell = cellAt(...toWorld(ev.clientX, ev.clientY));
  if (!cell || S.roadSet.has(key(...cell)) || isHearth(...cell)) { selected = null; renderSheet(); return; }
  const t = towerAt(S, cell[0], cell[1]);
  if (!t && !isSpot(S, ...cell)) { selected = null; renderSheet(); return; }
  selected = t ? { tower: t } : { cell };
  renderSheet();
});
// Dragging a finger along lays one tile per square, so a long road isn't 30 taps.
canvas.addEventListener('pointermove', (ev) => {
  if (painting && S.phase === 'road') tryLay(ev);
  if (ev.pointerType === 'mouse') {
    const [wx, wy] = toWorld(ev.clientX, ev.clientY);
    hoverFoe = foeAt(wx, wy);
    showComboTip(comboAt(wx, wy));
  }
});
canvas.addEventListener('pointerleave', () => { hoverFoe = null; showComboTip(null); });
window.addEventListener('pointerup', () => { painting = false; });
window.addEventListener('pointercancel', () => { painting = false; });

// ---------- bottom sheet ----------

function el(tag, attrs = {}, kids = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'on') n.addEventListener('click', v);
    else if (k === 'text') n.textContent = v;
    else n.setAttribute(k, v);
  }
  for (const k of kids) n.append(k);
  return n;
}

// Pictures for the menus, from the art kit.
const ICON = {
  watch: 'tw-watch', signal: 'tw-signal', ballista: 'tw-ballista', upgrade: 'ic-b-smithy',
  watch2: 'tw-watch2', signal2: 'tw-signal2', ballista2: 'tw-ballista2',
  forge: 'tw-forge', cairn: 'tw-cairn', lamp: 'tw-lamp', forge2: 'tw-forge2', cairn2: 'tw-cairn2', lamp2: 'tw-lamp2',
  garrison: 'tw-garrison', garrison2: 'tw-garrison2', musterroll: 'tw-garrison',
  watch3a: 'tw-watch3a', watch3b: 'tw-watch3b', signal3a: 'tw-signal3a', signal3b: 'tw-signal3b', ballista3a: 'tw-ballista3a', ballista3b: 'tw-ballista3b', forge3a: 'tw-forge3a', forge3b: 'tw-forge3b', cairn3a: 'tw-cairn3a', cairn3b: 'tw-cairn3b', lamp3a: 'tw-lamp3a', lamp3b: 'tw-lamp3b', garrison3a: 'tw-garrison3a', garrison3b: 'tw-garrison3b',
  forgeplans: 'tw-forge', cairnlore: 'tw-cairn', lamplighters: 'tw-lamp',
  counting: 'ic-f-chest', smithy: 'ic-b-smithy', keepers: 'ic-f-fire', forgeyard: 'tw-forge', lamphall: 'tw-lamp', cross: 'ic-b-carpenter',
  chest: 'ic-f-chest', mend: 'ic-f-fire', ground: 'hs-plot1', carpenters: 'ic-b-carpenter',
  arrows: 'ic-b-smithy', oil: 'ic-b-watchfire', nets: 'ic-b-bell',
  hammers: 'ic-b-carpenter', watchfires: 'ic-b-watchfire',
};
const icon = (k) => el('img', { class: 'oicon', src: `art/${ICON[k]}.webp`, alt: '' });

function close() { selected = null; renderSheet(); }

// ---------- numbers for towers ----------
// Each measure a tower can have, worked out from its stats, with the largest any tower reaches
// so bars compare across towers.
const MEASURES = [
  { k: 'dps', name: 'DPS', of: (d) => (d.men ? d.men * d.mdps : d.damage ? d.damage / d.cooldown + (d.burn ? d.burn.dps : 0) : 0), fmt: (v) => v.toFixed(1) },
  { k: 'hit', name: 'Harm a hit', of: (d) => d.damage || 0, fmt: (v) => String(Math.round(v)) },
  { k: 'rate', name: 'Shots a second', of: (d) => (d.cooldown && d.damage ? 1 / d.cooldown : 0), fmt: (v) => v.toFixed(2) },
  { k: 'burn', name: 'Burn a second', of: (d) => (d.burn ? d.burn.dps : 0), fmt: (v) => String(Math.round(v)) },
  { k: 'stun', name: 'Stun', of: (d) => d.stun || 0, fmt: (v) => v.toFixed(1) + 's' },
  { k: 'men', name: 'Men on the road', of: (d) => d.men || 0, fmt: (v) => String(v) },
  { k: 'slow', name: 'Slows by', of: (d) => d.slow || 0, fmt: (v) => Math.round(v * 100) + '%' },
  { k: 'aura', name: 'Reload boost', of: (d) => d.aura || 0, fmt: (v) => Math.round(v * 100) + '%' },
  { k: 'expose', name: 'Extra harm taken', of: (d) => d.expose || 0, fmt: (v) => Math.round(v * 100) + '%' },
  { k: 'pierce', name: 'Passes through', of: (d) => (d.bolt ? d.pierce || 0 : 0), fmt: (v) => String(Math.round(v)) },
  { k: 'splash', name: 'Burst size', of: (d) => d.splash || 0, fmt: (v) => String(Math.round(v)) },
  { k: 'range', name: 'Reach', of: (d) => d.range || 0, fmt: (v) => String(Math.round(v)) },
];
const MEASURE_MAX = (() => {
  const m = {};
  for (const kind of Object.keys(TOWERS)) {
    const lv = [{ kind, level: 1 }, { kind, level: 2 }, ...(TOWERS[kind].masters || []).map((_, path) => ({ kind, level: 3, path }))];
    for (const t of lv) { const d = stats(t); for (const x of MEASURES) m[x.k] = Math.max(m[x.k] || 0, x.of(d)); }
  }
  return m;
})();
// The short card: DPS and Reach, plus only the one thing that sets the tower apart
// (a stun, a slow, a reload boost or extra harm taken) when it has one.
const SPECIAL = ['men', 'stun', 'slow', 'aura', 'expose'];
function cardRows(before, after) {
  const has = (x) => x.of(after) || (before && x.of(before));
  const pick = (k) => MEASURES.find((x) => x.k === k);
  const rows = [pick('dps'), pick('range')].filter(has);
  const extra = SPECIAL.map(pick).find(has);
  if (extra) rows.splice(1, 0, extra);
  return rows;
}
// Bars for each measure: the gray part is what the tower has now, the gold part what it gains.
function statBars(kind, before, after) {
  const rows = cardRows(before, after);
  return el('div', { class: 'statbars' }, rows.map((x) => {
    const a = x.of(after), b = before ? x.of(before) : 0, max = MEASURE_MAX[x.k] || 1;
    const lo = Math.min(a, b), gain = Math.max(0, a - b), loss = Math.max(0, b - a);
    const diff = before && Math.abs(a - b) > 1e-6 ? ` (${a > b ? '+' : '−'}${x.fmt(Math.abs(a - b))})` : '';
    return el('div', { class: 'srow' }, [
      el('span', { class: 'sname', text: x.name }),
      el('span', { class: 'strack' }, [
        el('span', { class: 'sbase', style: `width:${(100 * (before ? lo : a)) / max}%` }),
        ...(before && gain ? [el('span', { class: 'sgain', style: `width:${(100 * gain) / max}%` })] : []),
        ...(before && loss ? [el('span', { class: 'sloss', style: `width:${(100 * loss) / max}%` })] : []),
      ]),
      el('span', { class: 'sval', text: before && diff ? `${x.fmt(b)} → ${x.fmt(a)}` : x.fmt(a) }),
    ]);
  }));
}
// Small pictures for the three aims: three walkers on the road towards the hearth (right),
// with a ring round the one the tower picks.
function aimIcon(a) {
  const dots = a === 'strong' ? [[7, 3], [16, 6], [26, 3]] : [[6, 3.5], [16, 3.5], [26, 3.5]];
  const pickAt = a === 'first' ? 2 : a === 'last' ? 0 : 1;
  if (a === 'close') {
    // A tower above the road, with a ring round the walker right under it.
    const n = el('span', { class: 'aimicon' });
    n.innerHTML = `<svg viewBox="-2 -6 36 24" width="36" height="24" aria-hidden="true"><path d="M1 13h28" stroke="currentColor" stroke-width="1.4" opacity=".45"/><rect x="13.5" y="0.5" width="5" height="5" fill="currentColor" opacity=".8"/>${dots.map(([x, r], i) => `<circle cx="${x}" cy="${12 - r}" r="${r - 0.6}" fill="currentColor" opacity="${i === 1 ? 1 : 0.45}"/>`).join('')}<circle cx="16" cy="9" r="5" fill="none" stroke="#c0563f" stroke-width="1.6"/></svg>`;
    return n;
  }
  const svg = `<svg viewBox="-2 -6 36 24" width="36" height="24" aria-hidden="true"><path d="M1 13h28" stroke="currentColor" stroke-width="1.4" opacity=".45"/><path d="M27 10.5l3 2.5-3 2.5" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".45"/>${dots.map(([x, r], i) => `<circle cx="${x}" cy="${9 - r}" r="${r}" fill="currentColor" opacity="${i === pickAt ? 1 : 0.45}"/>${i === pickAt ? `<circle cx="${x}" cy="${9 - r}" r="${r + 2.4}" fill="none" stroke="#c0563f" stroke-width="1.6"/>` : ''}`).join('')}</svg>`;
  const n = el('span', { class: 'aimicon' });
  n.innerHTML = svg;
  return n;
}

// The master path card: both paths side by side, then the one picked alone, to confirm.
let masterPick = null, pausedBeforeMaster = false;
function showMasterCard(t) {
  if (overlay.hidden) { pausedBeforeMaster = paused; setPaused(true); }
  masterPick = null;
  const now = stats(t, S);
  const ups = nextUpgrades(S, t);
  const done = () => { masterPick = null; overlay.hidden = true; setPaused(pausedBeforeMaster); renderSheet(); };
  // Both paths side by side; the button on each upgrades the tower at once (Eric, 19 Dec: no second step).
  const pathCard = (up, path) => {
    const ok = canUpgrade(S, t, path);
    return el('div', { class: 'pathcard' }, [
      el('div', { class: 'pathhead' }, [icon(`${t.kind}3${path ? 'b' : 'a'}`), el('span', { class: 'otext' }, [
        el('span', { class: 'oname', text: up.name }),
        el('span', { class: 'ocost', text: `${up.cost} crowns${ok || up.cost <= S.crowns ? '' : ` · need ${up.cost - S.crowns} more`}` }),
      ])]),
      el('p', { class: 'oblurb', text: up.blurb + '.' }),
      statBars(t.kind, now, stats({ ...t, level: 3, path }, S)),
      el('button', { class: 'btn gold pathpick' + (ok ? '' : ' off'), ...(ok ? {} : { disabled: 'true' }), text: ok ? `Upgrade to ${up.name}` : `Need ${Math.max(0, up.cost - S.crowns)} more crowns`, on: () => {
        if (upgrade(S, t, path)) { persist(); done(); }
      } }),
    ]);
  };
  const name = TOWERS[t.kind].name;
  overlay.replaceChildren(dialog({
    cls: 'wide-panel masterpanel', kicker: 'A master path is for good', title: `Upgrade the ${name.toLowerCase()}`, close: done,
    body: [
      el('p', { class: 'gnote', text: 'Pick one of two. The other path closes for this tower, unless you demolish it and build again.' }),
      el('div', { class: 'paths' }, ups.map((up, path) => pathCard(up, path))),
    ],
    foot: [el('button', { class: 'primary', text: 'Not now', on: done })],
  }));
  overlay.hidden = false;
}

// The menu that sits beside the ring or tower that was tapped.
// The ring menu, Kingdom Rush style: round buttons around the tapped spot, and a small card
// beside the ring with what the picked button does. Building and upgrading take two taps:
// the spot or tower, then the button (a tower to build is picked first, then tapped again).
const RING_R = 68; // CSS px from the center of the spot to the center of each button
const price = (n, ok = true) => el('span', { class: 'price' + (ok ? '' : ' short') }, [el('img', { class: 'coin', src: 'art/ic-crown.webp', alt: '' }), el('span', { text: String(n) })]);
function ringButton(cls, angle, kids, on, label) {
  const a = (angle * Math.PI) / 180;
  return el('button', { class: cls + ' rbtn', style: `left:${RING_R + Math.cos(a) * RING_R}px;top:${RING_R + Math.sin(a) * RING_R}px`, 'aria-label': label, on }, kids);
}
// The ring rebuilds whenever crowns or an ability's wait change; only its first showing for a
// spot or tower plays the pop-in, so a refresh during a wave doesn't flash the buttons again.
let popKey = null;
let popToken = 0;
function renderPop() {
  const token = ++popToken;
  if (!selected) { pop.replaceChildren(); pop.hidden = true; popKey = null; return; }
  pop.hidden = false;
  const key = selected.cell ? 'c' + selected.cell.join(',') : selected.tower ? 't' + S.towers.indexOf(selected.tower) : 'x';
  const calm = key === popKey;
  popKey = key;
  const ring = el('div', { class: 'ring' });
  const card = el('div', { class: 'rcard' });
  // The new buttons are built aside and swapped in whole. When the ring is only refreshing (same
  // spot or tower), the swap waits until every picture in it is decoded, so Safari never paints a
  // frame of empty buttons between taps (Eric, 23 Dec: the ring flashed after an upgrade).
  const swap = () => {
    if (token !== popToken) return;
    pop.classList.toggle('calm', calm);
    pop.classList.toggle('build', !!selected.cell);
    pop.replaceChildren(ring, card);
    placePop();
  };
  try { buildPop(ring, card); } finally {
    const imgs = calm && ring.querySelectorAll ? [...ring.querySelectorAll('img'), ...card.querySelectorAll('img')] : [];
    const waits = imgs.filter((i) => i.decode).map((i) => i.decode().catch(() => {}));
    if (waits.length) Promise.race([Promise.all(waits), new Promise((r) => setTimeout(r, 120))]).then(swap); else swap();
  }
}
// Combos a tower built here would form, only those already found: the rest stay a surprise
// until the towers stand together.
const knownCombosAt = (c, r, kind) => combosAt(S, c, r, kind).filter((cb) => (HAM.combos || {})[cb.id]);
function buildPop(ring, card) {
  if (selected.cell) {
    const [c, r] = selected.cell;
    const kinds = Object.keys(TOWERS).filter((k) => S.unlocked[k]);
    const pick = selected.pick && kinds.includes(selected.pick) ? selected.pick : null;
    kinds.forEach((kind, i) => {
      const def = TOWERS[kind];
      const ok = canBuild(S, c, r, kind);
      const cost = towerCost(S, kind);
      const picked = kind === pick;
      // A combo you have found, ready to form here: its mark on the button (v0.54, Eric 24 Dec).
      const known = knownCombosAt(c, r, kind);
      ring.append(ringButton('opt tile' + (ok ? '' : ' off') + (picked ? ' picked' : ''), -90 + (360 * i) / kinds.length, [
        icon(kind),
        ...(known.length ? [el('img', { class: 'rcombo', src: 'art/ui-combo.webp', alt: '' })] : []),
        el('span', { class: 'oname', text: def.name }),
        picked && ok ? el('span', { class: 'rok', 'aria-hidden': 'true' }) : price(cost || 'Free', ok),
      ], () => {
        if (selected.pick === kind) { if (build(S, c, r, kind)) close(); return; }
        selected.pick = kind;
        renderPop();
      }, `${def.name}, ${cost ? cost + ' crowns' : 'free'}${picked ? '. Tap again to build' : ''}`));
    });
    if (pick) {
      const ok = canBuild(S, c, r, pick);
      card.append(
        el('p', { class: 'otitle', text: TOWERS[pick].name }),
        el('p', { class: 'oblurb', text: TOWERS[pick].blurb + '.' }),
        statBars(pick, null, stats({ kind: pick, level: 1 }, S)),
        ...knownCombosAt(c, r, pick).map((cb) => el('p', { class: 'ocombo' }, [el('img', { src: `art/cb-${cb.id}.webp`, alt: '' }), el('span', { text: `Combo here: ${cb.name}. ${cb.blurb}.` })])),
        el('p', { class: 'ohint' + (ok ? ' go' : ' short'), text: ok ? 'Tap it again to build.' : `You need ${towerCost(S, pick) - S.crowns} more crowns.` }),
      );
    } else {
      card.append(el('p', { class: 'ohint', text: 'Pick a tower to see what it does.' }));
    }
  } else {
    const t = selected.tower;
    const def = stats(t, S);
    const named = t.level > 2 ? masterOf(t).name : t.level > 1 ? TOWERS[t.kind].upgrade.name : '';
    const ups = nextUpgrades(S, t);
    const master = t.level === 2 && ups.length > 1;
    // Top: upgrade it. A plain upgrade goes at once; the two master paths open their own card,
    // because that choice lasts.
    if (master) {
      const cheapest = Math.min(...ups.map((u) => u.cost));
      ring.append(ringButton('opt master-open' + (S.crowns >= cheapest ? ' ready' : ''), -90, [
        el('span', { class: 'rpaths' }, [icon(t.kind + '3a'), icon(t.kind + '3b')]), el('span', { class: 'oname', text: 'Choose a master path' }), price(cheapest, S.crowns >= cheapest),
      ], () => showMasterCard(t), 'Choose a master path'));
    } else if (ups.length) {
      const up = ups[0], ok = canUpgrade(S, t, 0);
      ring.append(ringButton('opt up' + (ok ? ' ready' : ' off'), -90, [
        // The tower it becomes, so each tower's button shows that tower (Eric, 21 Dec); mastery shows
        // its master form with the laurel badge.
        up.mastery ? el('span', { class: 'rmastery' }, [icon(t.kind + (t.path ? '3b' : '3a')), el('img', { class: 'rbadge', src: 'art/ui-md-mastery.webp', alt: '' })]) : icon(t.kind + '2'), el('span', { class: 'oname', text: up.mastery ? 'Mastery' : 'Upgrade: ' + up.name }), price(up.cost, ok),
      ], () => { if (upgrade(S, t, 0)) renderPop(); }, `${up.mastery ? up.name : 'Upgrade to ' + up.name}, ${up.cost} crowns`));
    }
    // Right: what it aims at. Each tap moves to the next aim.
    if (AIMED[t.kind]) {
      const now = aimOf(t), keys = Object.keys(AIMS);
      ring.append(ringButton('aimchip', 0, [aimIcon(now), el('span', { class: 'aimtext', text: AIMS[now].short || AIMS[now].name })], () => {
        setAim(t, keys[(keys.indexOf(now) + 1) % keys.length]); persist(); renderPop();
      }, `Aims at ${AIMS[now].name.toLowerCase()}. Tap to change`));
    }
    // Right, for the garrison: move its men to another point of road in its reach (Eric, 26 Dec).
    if (POSTED[t.kind]) {
      ring.append(ringButton('opt rally', 0, [icon('garrison'), el('span', { class: 'oname', text: 'Move the men' })], () => {
        rallyTower = t; aiming = 'rally'; selected = null; renderSheet(); renderSpells();
        S.texts.push({ x: t.x, y: t.y - 30, text: 'Tap the road in reach', t: 0 });
      }, 'Move the men: tap, then tap the road inside the ring'));
    }
    // Left: the master tower's ability, used on a tap during a wave, then a wait.
    if (hasAbility(t)) {
      const ab = ABILITIES[t.kind], ready = abilityReady(S, t), left = Math.ceil(abilityLeft(S, t));
      ring.append(ringButton('opt ability' + (ready ? ' ready' : ' off'), 180, [
        el('img', { class: 'rmd rpower', src: 'art/ui-md-power.webp', alt: '' }), el('span', { class: 'oname', text: ab.name }),
        el('span', { class: 'ocost', text: ready ? 'Ready' : S.phase !== 'wave' ? 'In a wave' : `${left}s` }),
      ], () => { if (useAbility(S, t)) { abilityShown = null; renderPop(); } }, `${ab.name}: ${ab.blurb}. ${ready ? 'Ready' : S.phase !== 'wave' ? 'Used during a wave' : left + ' seconds to wait'}`));
    }
    // Bottom: demolish. Small, and it asks for a second tap so a stray tap never loses a tower.
    const armed = selected.demolish === t;
    ring.append(ringButton('demolish' + (armed ? ' armed' : ''), 90, [
      el('span', { class: 'dx', text: armed ? 'Sure' : S.freeMove ? 'Move' : '✕' }), el('span', { class: 'ocost', text: `+${pullDownRefund(t, S)}` }),
    ], () => {
      if (!armed && !S.freeMove) { selected.demolish = t; renderPop(); return; }
      if (pullDown(S, t)) close();
    }, armed ? 'Tap again to demolish' : S.freeMove ? 'Move it, for all it cost' : 'Demolish'));
    // The card: name, what it does, DPS and Reach (gold shows what the next upgrade adds).
    const nextUp = !master && ups.length === 1 ? stats({ ...t, level: t.level + 1, path: 0 }, S) : null;
    card.append(
      el('p', { class: 'otitle', text: def.name + (named ? ' · ' + named : '') }),
      el('p', { class: 'oblurb', text: (t.level > 2 ? masterOf(t).blurb : TOWERS[t.kind].blurb) + '.' }),
      nextUp ? statBars(t.kind, stats(t, S), nextUp) : statBars(t.kind, null, stats(t, S)),
      ...(hasAbility(t) ? [el('p', { class: 'oability' }, [el('b', { text: ABILITIES[t.kind].name + ': ' }), el('span', { text: ABILITIES[t.kind].blurb + '.' })])] : t.level === 2 && ABILITIES[t.kind] ? [el('p', { class: 'oability later', text: `At master level it learns ${ABILITIES[t.kind].name}.` })] : []),
      ...(!master && ups.length && ups[0].mastery ? [el('p', { class: 'oability' }, [el('b', { text: 'Mastery, the last upgrade (the crown and laurel button): ' }), el('span', { text: MASTERY.blurb + '.' })])] : []),
      ...combosOf(S, t).map((cb) => { const tr = comboTier(t, cb.mate), tt = COMBO_TIERS[tr - 1]; return el('p', { class: 'ocombo' }, [el('img', { src: `art/cb-${cb.id}.webp`, alt: '' }), el('span', { text: `${cb.name}, ${tt.name}: ${cb.grow(tt.mul)}.` })]); }),
      ...(CAPSTONES[t.kind] ? [(() => {
        const cp = CAPSTONES[t.kind], r = t.cap || 0, need = r < 3 ? capNeed(S, r + 1) : 0;
        return el('div', { class: 'ocap' }, [
          el('p', {}, [el('b', { text: `${cp.name}${r ? ' ' + ['I', 'II', 'III'][r - 1] : ''}: ` }), el('span', { text: r ? cp.blurb(r) + '.' : `its capstone, earned by striking: ${cp.blurb(1)}.` })]),
          ...(r < 3 ? [el('span', { class: 'ocapbar' }, [el('i', { style: `width:${Math.round(100 * Math.min(1, (t.xp || 0) / need))}%` })]), el('span', { class: 'ocapn', text: `${Math.floor(t.xp || 0)} of ${need} to ${['I', 'II', 'III'][r]}` })] : []),
        ]);
      })()] : []),
      ...(!PASSIVE[t.kind] ? [el('p', { class: 'tally', text: `This year: turned back ${t.kills || 0}, ${Math.round(t.dealt || 0)} harm done` })] : []),
      ...(armed ? [el('p', { class: 'ohint short', text: `Tap ✕ again to demolish it for ${pullDownRefund(t, S)} crowns.` })]
        : !ups.length && t.level === 2 && TOWERS[t.kind].masters ? [el('p', { class: 'ohint', text: 'A master path opens for it from Goldturn on.' })]
        : !ups.length ? [el('p', { class: 'ohint', text: 'Fully upgraded.' })] : []),
    );
  }
}

// The size the menus and bars are drawn at: larger on tablets and computers with room to spare.
function uiZoom() {
  if (typeof window === 'undefined' || !window.innerWidth) return 1;
  const short = Math.min(window.innerWidth, window.innerHeight), long = Math.max(window.innerWidth, window.innerHeight);
  return short >= 1000 && long >= 1600 ? 1.35 : short >= 760 && long >= 1000 ? 1.2 : 1;
}
function placePop() {
  if (pop.hidden || !selected) return;
  const [wx, wy] = selected.tower ? [selected.tower.x, selected.tower.y] : cellCenter(...selected.cell);
  let [sx, sy] = toScreen(wx, wy);
  // On big screens the menus are drawn larger (CSS zoom, see --ui); work in screen pixels here.
  const z = uiZoom(), R = (RING_R + 34) * z;
  // The ring stays on screen, sliding in from an edge if the spot is close to one.
  sx = Math.max(R + 4, Math.min(vw - R - 4, sx));
  sy = Math.max(R + 4, Math.min(vh - R - 4, sy));
  pop.style.left = (sx - RING_R * z) / z + 'px';
  pop.style.top = (sy - RING_R * z) / z + 'px';
  // The card goes below the ring if there's room, else above, else beside it.
  const card = pop.querySelector ? pop.querySelector('.rcard') : null;
  if (!card) return;
  const cw = (card.offsetWidth || 230) * z, ch = (card.offsetHeight || 110) * z;
  const fits = { below: sy + R + ch <= vh - 8, above: sy - R - ch >= 8, right: sx + R + cw <= vw - 8, left: true };
  let place = fits.below ? 'below' : fits.above ? 'above' : fits.right ? 'right' : 'left';
  // While the same spot or tower stays open, the card keeps its side if it still fits there, so a
  // tap that changes its text doesn't make it jump to the other side of the ring.
  if (pop.classList.contains('calm') && pop.dataset.card && fits[pop.dataset.card]) place = pop.dataset.card;
  pop.dataset.card = place;
  // Keep the card on screen sideways.
  const half = cw / 2;
  const shift = place === 'below' || place === 'above' ? Math.max(8 + half - sx, Math.min(0, vw - 8 - half - sx)) : 0;
  card.style.setProperty('--shift', shift / z + 'px');
  card.style.setProperty('--vshift', '0px');
  // Last, measure the card where it landed and pull it back inside the screen on any side
  // (Eric, 23 Dec: a card ran off the bottom right on his iPad).
  if (card.getBoundingClientRect) {
    const b = card.getBoundingClientRect();
    if (b.width) {
      const dx = b.left < 8 ? 8 - b.left : b.right > vw - 8 ? vw - 8 - b.right : 0;
      const dy = b.top < 8 ? 8 - b.top : b.bottom > vh - 8 ? vh - 8 - b.bottom : 0;
      if (dx) card.style.setProperty('--shift', (shift + dx) / z + 'px');
      if (dy) card.style.setProperty('--vshift', dy / z + 'px');
    }
  }
}

function renderSheet() {
  renderSheetBody();
  if (measureRoom()) resize();
}
// The season ahead, in the side panel of the landscape layout (v0.53, Eric 23 Dec: the right of
// the screen stood empty on his iPad): each wave of this season as a row of faces, the one coming
// or under way lit, the ones held ticked. It only redraws when the wave or the phase changes.
let aheadBox = null, aheadKey = '';
function renderAhead() {
  if (typeof document === 'undefined' || !document.body || !document.body.append) return;
  if (!aheadBox) { aheadBox = el('div', { id: 'ahead', 'aria-label': 'The season ahead' }); document.body.append(aheadBox); }
  const show = wide && S.mode === 'season' && overlay.hidden && ['prep', 'wave', 'market', 'turned'].includes(S.phase);
  if (aheadBox.hidden !== !show) aheadBox.hidden = !show;
  if (!show) { aheadKey = ''; return; }
  const sn = seasonOf(S), key = `${S.season}|${S.stage || ''}|${S.wave}|${S.phase}|${sn.waves.length}|${vw}x${vh}|${sheet.offsetHeight || 0}`;
  if (key === aheadKey) return;
  aheadKey = key;
  requestAnimationFrame(fitAhead);
  aheadBox.replaceChildren(
    el('p', { class: 'ahhead', text: `${sn.name}: the waves ahead` }),
    ...sn.waves.map((w, i) => {
      const count = {};
      for (const [type, n] of w.groups) count[type] = (count[type] || 0) + n;
      const types = Object.keys(count).sort((a, b) => (ENEMIES[b].boss ? 1e6 : count[b]) - (ENEMIES[a].boss ? 1e6 : count[a])).slice(0, 4);
      const done = i < S.wave || (i === S.wave && S.phase !== 'prep' && S.phase !== 'wave'), now = i === S.wave && !done;
      return el('div', { class: 'ahrow' + (done ? ' done' : '') + (now ? ' now' : '') + (w.boss ? ' boss' : '') }, [
        el('span', { class: 'ahn', text: done ? '✓' : String(i + 1) }),
        el('span', { class: 'ahfaces' }, types.map((t) => el('span', { class: 'ahface' + (ENEMIES[t].boss ? ' b' : '') }, [portrait(t, 30), el('span', { class: 'ahc', text: ENEMIES[t].boss ? 'Boss' : '×' + count[t] })]))),
      ]);
    }),
  );
}
// Only whole rows show: any that would reach the panel at the bottom are left out, the held ones first.
function fitAhead() {
  if (!aheadBox || aheadBox.hidden || !sheet.getBoundingClientRect) return;
  const rows = [...aheadBox.querySelectorAll('.ahrow')];
  rows.forEach((r) => { r.hidden = false; });
  const limit = sheet.getBoundingClientRect().top - 10;
  const order = [...rows.filter((r) => r.classList.contains('done')), ...rows.filter((r) => !r.classList.contains('done')).reverse()];
  for (const r of order) { if (aheadBox.getBoundingClientRect().bottom <= limit) break; r.hidden = true; }
}
function renderSheetBody() {
  renderPop();
  renderAhead();
  sheet.replaceChildren();
  if (S.phase === 'road') {
    const left = tilesLeft(S);
    sheet.append(
      el('p', { class: 'hint', text: S.road.length === 1
        ? `Lay the road from the gate to the hearth. Tap or drag across the lit squares. A longer road gives you more time to shoot; every tile you don't use pays ${ROAD.refund} crowns.`
        : `${left} tiles left, worth ${left * ROAD.refund} crowns if you reach the hearth with them.` }),
      el('div', { class: 'row' }, [
        el('button', { class: 'ghost', text: 'Undo', on: () => { undoTile(S); renderSheet(); } }),
        el('button', { class: 'ghost', text: 'Start over', on: () => { clearRoad(S); renderSheet(); } }),
      ]),
    );
  } else if (S.phase === 'prep') {
    const spare = S.refund / ROAD.refund;
    const intro = S.wave === 0 && S.mode === 'road' ? `Road laid: ${S.road.length} tiles, ${spare} spare paid ${S.refund} crowns. ` : '';
    const free = (S.packedBack && S.wave === 0 ? (() => { const n = KEEP_TOWERS[S.diff] ?? 1; return n ? ` Only your best ${n === 1 ? 'tower' : n + ' towers'} came with you; ${S.packedBack} crowns came back for the rest.` : ` Your towers stayed behind; ${S.packedBack} crowns came back for them.`; })() : '') + (S.freeTower ? ' Your next tower is free.' : '') + (S.freeMove ? ` The road has moved${S.movedBack ? `, and ${S.movedBack} crowns came back from towers in its way` : ''}. Until the first wave, Move it pays back all a tower cost.` : '');
    sheet.append(
      el('p', { class: 'hint', text: aiming === 'hero' ? `Tap the road where ${heroFirst()} should stand.` : aiming === 'rally' ? 'Tap the road inside the ring to send the men there.' : aiming ? `Tap the road to use ${SPELLS[aiming].name}.` : selected ? 'Tap anywhere else to close.'
        : `${intro}Next: ${wavePreview(S.wave)}.${free}${S.towers.length ? '' : ` Tap ${S.openGround ? 'an empty square' : 'a ring'} to build.`}` }),
      nextWavePanel(S.wave),
      el('button', { class: 'primary go', text: 'Send the wave', on: () => { logWaveStart(); startWave(S); close(); } }),
    );
  } else if (S.phase === 'wave') {
    sheet.append(el('p', { class: 'hint', text: aiming === 'hero' ? `Tap the road where ${heroFirst()} should stand. Tap the hero's button again to stay put.` : aiming === 'rally' ? 'Tap the road inside the ring to send the men there.' : aiming ? `Tap the road to use ${SPELLS[aiming].name}. Tap its button again to put it away.` : `On the road: ${wavePreview(S.wave, true)}.` }));
    if (canCallEarly(S)) {
      sheet.append(el('button', { class: 'ghost early', text: `Call wave ${S.wave + 2} now: +${seasonOf(S).waveBonus + earlyBonus(S)} crowns, skips the market`,
        on: () => { logWaveEnd('called the next wave early'); if (callEarly(S)) { logWaveStart(); renderSheet(); } } }));
    }
  }
}

// The next wave as faces: a portrait for each kind of foe with how many come, the boss first
// and larger, and "New" on any not met before.
function nextWavePanel(i) {
  const w = seasonOf(S).waves[i];
  if (!w) return el('span');
  const count = {};
  for (const [type, n] of w.groups) count[type] = (count[type] || 0) + n;
  const types = Object.keys(count).sort((a, b) => (ENEMIES[b].boss ? 1 : 0) - (ENEMIES[a].boss ? 1 : 0));
  return el('div', { class: 'nextwave', 'aria-label': `Next wave: ${wavePreview(i, true)}` }, types.map((type) => {
    const boss = !!ENEMIES[type].boss;
    return el('span', { class: 'nwchip' + (boss ? ' boss' : '') }, [
      portrait(type, boss ? 64 : 52),
      el('span', { class: 'nwcount', text: boss ? 'Boss' : '×' + count[type] }),
      ...(!HAM.seen[type] ? [el('span', { class: 'nwnew', text: 'New' })] : []),
    ]);
  }));
}

// ---------- the guided first wave ----------
// On a first game, arrows walk the player through it: a ring, the watch post, Build, Send,
// then the hearth and the speed button once the wave is out. Skippable; never shown again once done.
const COACH_TEXT = {
  ring: 'Tap this ring to build a tower beside the road.',
  pick: 'The watch post shoots arrows at the foe in front. Tap it.',
  build: 'Tap it again to build. It costs 40 of your crowns.',
  send: 'Good. Build another if you like, then send the wave.',
  hearth: 'Foes walk to the hearth. Each one that gets there puts out an ember.',
  speed: 'Tap 1x to speed things up, or pause any time.',
};
const coachOn = () => !TIPS.coached && !TIPS.off && !TIPS.seen.send && S.mode === 'season' && S.season === 0 && S.wave === 0 && !S.night;
let coachRing = null, coachKey = '', coachEl = null;
function coachStep() {
  if (!coachOn() || !overlay.hidden || paused) return null;
  if (S.phase === 'prep') {
    if (!S.towers.length) {
      if (!selected) return 'ring';
      if (selected.cell && !selected.pick) return 'pick';
      if (selected.cell && selected.pick) return 'build';
      return null;
    }
    return selected ? null : 'send';
  }
  if (S.phase === 'wave') return S.waveTime < 6 ? 'hearth' : S.waveTime < 12 ? 'speed' : null;
  return null;
}
// The ring that covers the most road for a watch post, which is where the arrow points first.
function bestRing() {
  if (coachRing && !towerAt(S, ...coachRing)) return coachRing;
  let best = null, bestN = -1;
  const reach = TOWERS.watch.range;
  for (const k of S.spots) {
    const [c, r] = k.split(',').map(Number);
    if (!canBuild(S, c, r, 'watch') && towerAt(S, c, r)) continue;
    const [x, y] = cellCenter(c, r);
    let n = 0;
    for (let d = 0; d < S.path.len; d += 10) { const [px, py] = pointAt(S, d); if (Math.hypot(px - x, py - y) <= reach) n++; }
    if (n > bestN) { bestN = n; best = [c, r]; }
  }
  coachRing = best;
  return best;
}
function coachTarget(step) {
  if (step === 'ring') { const r = bestRing(); return r ? { world: cellCenter(...r) } : null; }
  if (step === 'hearth') { const [x, y] = pointAt(S, S.path.len); return { world: [x, y] }; }
  const q = (sel, root = document) => (root.querySelector ? root.querySelector(sel) : null);
  if (step === 'pick') return { dom: q('#pop .opt.tile') };
  if (step === 'build') return { dom: q('#pop .opt.tile.picked') };
  if (step === 'send') return { dom: q('#sheet button.primary') };
  if (step === 'speed') return { dom: speedBtn };
  return null;
}
function runCoach() {
  const step = coachStep();
  if (S.phase === 'market' && !TIPS.coached && S.season === 0 && S.wave <= 1 && TIPS.seen) { TIPS.coached = true; store.set(TIPS_KEY, TIPS); }
  const prev = document.querySelector ? document.querySelectorAll('.coachme') : [];
  const tgt = step ? coachTarget(step) : null;
  for (const n of prev) if (!tgt || n !== tgt.dom) n.classList.remove('coachme');
  if (step && !coachEl && !(document.body && document.body.append)) return;
  if (!step || !tgt) { if (coachEl) { coachEl.remove(); coachEl = null; coachKey = ''; } return; }
  if (tgt.dom && tgt.dom.classList && tgt.dom.classList.add) tgt.dom.classList.add('coachme');
  if (typeof window !== 'undefined' && window.dtrView) window.dtrView.coachAt = tgt.world ? toScreen(...tgt.world) : null; // read by the tests
  if (!document.body || !document.body.append) return;
  if (coachKey !== step) {
    if (coachEl) coachEl.remove();
    coachKey = step;
    coachEl = el('div', { id: 'coach', role: 'status' }, [
      el('p', { text: COACH_TEXT[step] }),
      el('button', { class: 'quiet', text: 'Skip the guide', on: () => { TIPS.coached = true; store.set(TIPS_KEY, TIPS); runCoach(); } }),
    ]);
    document.body.append(coachEl);
  }
  // Beside the target: above it if there's room, else below; on screen either way.
  let x, y, below;
  if (tgt.world) { [x, y] = toScreen(...tgt.world); const off = 44 * scale; below = y - off - 90 < topRoom; y = below ? y + off : y - off; }
  else if (tgt.dom && tgt.dom.getBoundingClientRect) { const r = tgt.dom.getBoundingClientRect(); x = r.left + r.width / 2; below = r.top < vh / 2; y = below ? r.bottom + 14 : r.top - 14; }
  else return;
  const w = coachEl.offsetWidth || 240, h = coachEl.offsetHeight || 70;
  if (step === 'pick' || step === 'build') { // keep clear of the menu: to the side of it
    const pr = pop.getBoundingClientRect ? pop.getBoundingClientRect() : null;
    if (pr) {
      const ty = tgt.dom && tgt.dom.getBoundingClientRect ? tgt.dom.getBoundingClientRect().top : pr.top;
      if (pr.right + 12 + w <= vw - 8) { x = pr.right + 12 + w / 2; y = ty; below = true; }
      else if (pr.left - 12 - w >= 8) { x = pr.left - 12 - w / 2; y = ty; below = true; }
      else { x = pr.left + pr.width / 2; below = pr.bottom + 12 + h <= vh - 8; y = below ? pr.bottom + 12 : pr.top - 12; } // a phone: under the menu, or over it
    }
  }
  const left = Math.max(8, Math.min(vw - w - 8, x - w / 2));
  const top = Math.max(8, Math.min(vh - h - 8, below ? y : y - h));
  coachEl.style.left = left + 'px'; coachEl.style.top = top + 'px';
}
// A gold arrow bobbing over the ring or the hearth the guide points at.
function drawCoachArrow() {
  const step = coachStep();
  if (step !== 'ring' && step !== 'hearth') return;
  const tgt = coachTarget(step);
  if (!tgt || !tgt.world) return;
  const [x, y] = tgt.world, b = Math.sin(performance.now() / 180) * 4;
  upright(x, y, () => {
    ctx.save();
    ctx.strokeStyle = 'rgba(240,190,80,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y + 6, 18 + (b + 4) * 0.8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f0c050'; ctx.strokeStyle = '#5a3a10'; ctx.lineWidth = 2;
    const t = y - 30 + b;
    ctx.beginPath(); ctx.moveTo(x, t + 14); ctx.lineTo(x - 11, t); ctx.lineTo(x - 4, t); ctx.lineTo(x - 4, t - 12); ctx.lineTo(x + 4, t - 12); ctx.lineTo(x + 4, t); ctx.lineTo(x + 11, t); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  });
}

// "12 Processed and 6 deserters", in words for the bottom bar.
function wavePreview(i, short) {
  const w = seasonOf(S).waves[i];
  const list = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]);
  const has = (type) => w.groups.some(([t]) => t === type);
  const parts = w.groups.filter(([type]) => !ENEMIES[type].boss).map(([type, n]) => `${n} ${ENEMIES[type].plural}`);
  const notes = [];
  if (short) return w.boss ? `${ENEMIES[w.boss].name}, with ${list(parts)}` : list(parts);
  if (has('deserter')) notes.push('deserters steal crowns');
  if (has('auger') && S.season === 1 && S.wave < 2) notes.push('Augers fly over stretches of road, and signal bursts miss them in the air');
  if (w.boss === 'greatauger') notes.push('it calls more Augers as it comes');
  if (has('golem') && S.season === 2 && S.wave < 2) notes.push('golems shrug off light arrows; bolts break stone');
  if (w.boss === 'dreid') notes.push('Dreid calls up golems on the way');
  if (w.boss === 'vile') notes.push('Vile calls the Processed on the way');
  if (S.season === 3 && S.wave === 0 && !S.buffs.warm) notes.push('the cold slows every tower');
  return (w.boss ? `${ENEMIES[w.boss].name}, with ${list(parts)}` : list(parts)) + (notes.length ? ` (${notes.join('; ')})` : '');
}

// Between waves: pick one of three.
function showMarket() {
  selected = null;
  renderPop();
  const held = S.wave; // waves held so far
  overlay.replaceChildren(
    el('div', { class: 'panel' }, [
      el('p', { class: 'kicker', text: S.night && held === 0
        ? `${nightSeason(S.night - 1).name} held · ${seasonOf(S).name} comes`
        : `${seasonOf(S).name} · wave ${held} of ${waves()} held` }),
      el('h1', { text: 'The market' }),
      el('p', { class: 'narr', text: 'Hmm. A cart has come up the road behind them, as carts do. Take one thing. Choose.' }),
      el('div', { class: 'offers' }, S.offers.map((k) => el('button', { class: 'offer', on: () => {
        if (pickOffer(S, k)) { logLine(`  market: ${OFFERS[k].name}`); overlay.hidden = true; renderSheet(); }
      } }, [
        icon(k),
        el('span', { class: 'otext' }, [
          el('span', { class: 'oname', text: OFFERS[k].name }),
          el('span', { class: 'oblurb', text: OFFERS[k].blurb }),
        ]),
      ]))),
    ]),
  );
  overlay.hidden = false;
  sheet.replaceChildren();
}

// Before the boss wave. Ouldeon's lines here are drafts.
const BOSS_CARD = {
  breck: {
    portrait: 'art/pt-breck.webp',
    narr: 'Hmm. Lord Breck has heard your little crossing pays. He has come for his cut, and he has brought the men who ran from Wellon. He will not fall here, but he can be sent home. Hold.',
    stats: 'If he reaches the hearth he puts out 5 embers and takes 60 crowns.',
  },
  greatauger: {
    portrait: 'art/pt-greatauger.webp',
    narr: 'Hmm. A great brown Auger, the kind that serves Vile, is coming down out of the hills with a flight behind it. It calls more as it walks, and now and then it flies. You will not end it here. Turn it back.',
    stats: 'If it reaches the hearth it puts out 5 embers. Every 7 seconds it calls two more Augers.',
  },
  dreid: {
    portrait: 'art/pt-dreid.webp',
    narr: 'Hmm. Dreid has come down from the iron hills in person, and the stone walks alongside. Arrows will not trouble Dreid much. Bolts will. Dreid cannot be ended here. Turn Dreid back.',
    stats: 'Reaching the hearth puts out 6 embers. Every 9 seconds Dreid calls up a stone golem. Each hit loses 2 to Dreid\'s armor.',
  },
  vile: {
    portrait: 'art/pt-vile.webp',
    narr: 'Hmm. So. Vile. The cold came first, or Vile did. The eight are far from here, and Vile is not. No one here will end that. Send Vile back into the dark, and the year is yours.',
    stats: 'Reaching the hearth puts out 10 embers. Every 6 seconds Vile calls three Processed. Each hit loses 5 to the dark armor.',
  },
};
function showBossCard() {
  const boss = seasonOf(S).waves[S.wave].boss;
  const card = BOSS_CARD[boss];
  overlay.replaceChildren(
    el('div', { class: 'panel slate' }, [
      el('p', { class: 'kicker', text: `${seasonOf(S).name} · final wave` }),
      ...(card.portrait ? [el('img', { class: 'portrait', src: card.portrait, alt: '' })] : []),
      el('h1', { text: ENEMIES[boss].name }),
      el('p', { class: 'narr', text: S.night
        ? `Hmm. ${ENEMIES[boss].name} again, out of the dark, and stronger than before. It ends no sooner this time. Turn it back once more.`
        : card.narr }),
      el('p', { class: 'stats', text: card.stats + (S.night ? ` In the Long Night it comes back with ${seasonOf(S).bossHp} hit points.` : '') }),
      el('button', { class: 'primary', text: 'Hold', on: () => { overlay.hidden = true; renderSheet(); } }),
    ]),
  );
  overlay.hidden = false;
}

// A season held, the next one coming. The towers stay where they stand.
const SEASON_END = {
  Greenrise: (off) => (off
    ? 'Hmm. Breck rode home lighter than he came. The fields go gold now, and something with wings has noticed. Your towers stay where you put them. Onward.'
    : 'Hmm. Breck got his cut, and still the hearth burns. The fields go gold now, and something with wings has noticed. Onward.'),
  Goldturn: (off) => (off
    ? 'Hmm. The great Auger went back to the hills with fewer friends. The gold is in. Now the forges in the hills are lit, and stone is walking. Onward.'
    : 'Hmm. The Auger got through, and still the hearth burns. The gold is in. Now the forges in the hills are lit, and stone is walking. Onward.'),
  Ironmonth: (off) => (off
    ? 'Hmm. Dreid turned back, and the stone went too. The first snow is on the road. Whatever comes now comes in the cold. Onward.'
    : 'Hmm. Dreid walked on past, and still the hearth burns. The first snow is on the road. Whatever comes now comes in the cold. Onward.'),
};
// The season recap: three counters that count up, and a bar for each wave that grows in turn.
// Each bar is the enemies that came; the green part is those turned back; red marks are embers lost.
function recapGraphic(title) {
  const rc = (S.recap || []).filter((x) => x.how !== undefined);
  if (!rc.length) return [];
  const turned = rc.reduce((a, x) => a + x.turned, 0), lost = rc.reduce((a, x) => a + x.lost, 0);
  const most = Math.max(...rc.map((x) => x.came), 1);
  const best = S.towers.filter((x) => !PASSIVE[x.kind]).sort((a, b) => (b.kills || 0) - (a.kills || 0))[0];
  const counter = (n, label, cls) => el('div', { class: 'rcount ' + cls }, [el('b', { 'data-count': String(n), text: '0' }), el('span', { text: label })]);
  return [el('div', { class: 'recap' }, [
    el('p', { class: 'recaptitle', text: title }),
    el('div', { class: 'rcounts' }, [
      counter(turned, 'turned back', 'good'),
      counter(lost, lost === 1 ? 'ember lost' : 'embers lost', lost ? 'bad' : 'good'),
      counter(S.crowns, 'crowns in hand', 'gold'),
    ]),
    el('div', { class: 'rbars', role: 'img', 'aria-label': rc.map((x) => `Wave ${x.w + 1}: ${x.turned} of ${x.came} turned back, ${x.lost} embers lost`).join('. ') },
      rc.map((x, i) => el('div', { class: 'rcol', style: `--d:${0.25 + i * 0.18}s` }, [
        el('span', { class: 'rlost', text: x.lost ? '−' + x.lost : '' }),
        el('span', { class: 'rbar', style: `height:${Math.max(8, (100 * x.came) / most)}%` }, [
          el('span', { class: 'rfill', style: `height:${x.came ? (100 * x.turned) / x.came : 100}%` }),
        ]),
        el('span', { class: 'rlabel', text: x.boss ? 'Boss' : `W${x.w + 1}` }),
      ]))),
    ...(best && best.kills ? [el('p', { class: 'rbest', text: `Best tower this year: ${best.level > 2 ? masterOf(best).name : TOWERS[best.kind].name}, ${best.kills} turned back` })] : []),
  ])];
}
// Counts the recap's numbers up from 0 once the card is on screen.
function countUp() {
  const nums = [];
  const walk = (n) => { if (n.attrs && n.attrs['data-count'] !== undefined) nums.push(n); (n.children || []).forEach(walk); };
  if (overlay.querySelectorAll) overlay.querySelectorAll('[data-count]').forEach((n) => nums.push(n)); else walk(overlay);
  const target = nums.map((n) => Number(n.getAttribute ? n.getAttribute('data-count') : n.attrs['data-count']) || 0);
  const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } })();
  let step = reduce ? 20 : 0;
  const tick = () => {
    step++;
    const k = Math.min(1, step / 20), e = 1 - (1 - k) ** 3;
    nums.forEach((n, i) => { n.textContent = String(Math.round(target[i] * e)); });
    if (k < 1) setTimeout(tick, 40);
  };
  setTimeout(tick, 200);
}

// Talent points come when a season is held, so the season's end offers them right there:
// what's learned now counts from the next season on (the run's talents are read again).
// The run's talents read again from the hamlet, keeping what the stage itself gives.
function retal() {
  const keep = ((S.stageMods || {}).reach || 0) + (S.replay !== undefined && S.stage && STAGES[S.stage] ? STAGES[S.stage].rules.reach || 0 : 0);
  S.tal = { ...(perksNow().tal || {}) };
  if (keep) S.tal.reach = (S.tal.reach || 0) + keep;
  persist();
}
function seasonTalents() {
  showTalents(() => { retal(); showSeasonEnd(true); });
}
// The hamlet and the map can be opened during a year (v0.50, Eric 21 Dec), from the pause card.
const midYear = () => inRun && S.mode === 'season' && !S.over && S.phase !== 'won' && S.phase !== 'lost' && S.phase !== 'turned';
let mapPaused = false;
function backToField() { retal(); overlay.hidden = true; if (mapPaused) { mapPaused = false; setPaused(false); } renderSheet(); renderPauseCard(); }
// The map and hamlet button in the top bar, during a year.
function openJourney() {
  if (!midYear()) return;
  if (!paused) { setPaused(true); mapPaused = true; }
  showMap.kept = false;
  showMap(backToField);
}
// One talent point for each season held in a year (v0.50, Eric 21 Dec), given on the season's card.
function awardSeasonPoint() {
  if (S.mode !== 'season' || S.replay !== undefined || S.night || (S.ptsGiven || 0) > S.season) return false;
  S.ptsGiven = S.season + 1;
  S.sidePts = S.stage ? SIDE_REWARD.points : 0; // a side road held pays an extra point
  HAM.heldPts = (HAM.heldPts || 0) + 1 + S.sidePts;
  store.set(HAMLET_KEY, HAM);
  persist();
  return true;
}
let roadPick = 'main';
function showSeasonEnd(back = false) {
  if (sound.hasMusic()) sound.music(heroTheme(HERO)); // the hero you chose, over the season's recap
  const held = seasonOf(S);
  const gotPoint = !back && awardSeasonPoint();
  const pts = pointsOf(HAM);
  const ways = roadsAhead(S);
  if (!back || !ways.includes(roadPick)) roadPick = 'main';
  const nextSn = (w) => (w === 'main' ? SEASONS[S.season + 1] : STAGES[w].sn);
  const go = () => { nextSeason(S, roadPick); persist(); scene(roadPick === 'main' ? SEASON_SCENES[S.season] : roadPick, () => { overlay.hidden = true; renderSheet(); }); };
  const nx = nextSn(roadPick);
  // The fork: one card per road, a tap picks it, the pinned button goes.
  const fork = ways.length > 1 ? [el('div', { class: 'forkwrap' }, [forkMiniMap(ways), el('div', { class: 'forkside' }, [
    el('div', { class: 'forkhead' }, [
      el('span', { text: 'The road forks. Which way?' }),
      el('button', { class: 'forkmap', on: () => { showMap.kept = false; showMap(() => showSeasonEnd(true), { fork: ways }); } }, [el('img', { src: 'art/ui-md-map.webp', alt: '' }), el('span', { text: 'See the map' })]),
    ]),
    el('p', { class: 'forknote', text: `Every road is one season long and comes back to the road to Deepcold, so none is shorter. A side road is harder going and pays for it: ${SIDE_REWARD.points} more talent point and ${SIDE_REWARD.crowns} crowns.` }),
    el('div', { class: 'forks' }, ways.map((w) => {
      const st = w === 'main' ? null : STAGES[w];
      const boss = st ? st.boss : (SEASONS[S.season + 1].waves.find((x) => x.boss) || {}).boss;
      return el('button', { class: 'fork' + (w === roadPick ? ' on' : ''), on: () => { roadPick = w; showSeasonEnd(true); } }, [
        el('img', { class: 'fpic', src: `art/${(st && STAGE_ART[w]) || 'pt-' + (boss || 'breck')}.webp`, alt: '' }),
        el('span', { class: 'fname', text: roadName(S, w) }),
        el('span', { class: 'fsub', text: st ? st.rule : 'The main road, the year as it was made' }),
        el('span', { class: 'freward' + (st ? ' side' : '') , text: st ? `Side road · +${SIDE_REWARD.points} talent point, +${SIDE_REWARD.crowns} crowns` : 'Main road · no extra reward' }),
        ...(boss ? [el('span', { class: 'fboss', text: 'Boss: ' + ENEMIES[boss].name })] : []),
      ]);
    })),
  ])])] : [];
  overlay.replaceChildren(dialog({
    cls: 'seasonend fit', kicker: `${held.name} is over`, title: `${held.name} holds`, close: () => { overlay.hidden = true; renderSheet(); },
    body: [
      seasonStars(),
      el('p', { class: 'narr', text: (SEASON_END[held.name] || (() => 'Hmm. One season held. Onward.'))(S.bossOff) }),
      ...(gotPoint || (back && S.ptsGiven > S.season) ? [el('p', { class: 'levelup', text: S.sidePts ? `${1 + S.sidePts} talent points: one for the season, ${S.sidePts === 1 ? 'one' : S.sidePts} for taking the side road.` : 'A talent point for holding the season.' })] : []),
      ...recapGraphic(`${held.name}, wave by wave`),
      ...fork,
      el('p', { class: 'stats', text: `${S.embers} ${S.embers === 1 ? 'ember' : 'embers'} left. ${nx.name} brings +${nx.startBonus || 0} crowns and mends ${nx.mend || 0} embers. Towers where the new road runs are paid back in full.` }),
    ],
    foot: [
      el('div', { class: 'frow' }, [
        ...(pts > 0 ? [el('button', { class: 'btn gold talnow glowcall', 'data-badge': String(pts), text: 'Spend talents', on: seasonTalents })] : []),
        el('button', { class: 'primary go', text: `Into ${nx.name}`, on: go }),
      ]),
    ],
  }));
  overlay.hidden = false;
  if ((S.levelUp > 0 || gotPoint) && !back) sound.fromEvents([{ type: 'levelup' }]);
  countUp();
}

// The map beside the fork (v0.54, Eric 24 Dec: he wants to see the map while he picks): the year's
// road so far, where you stand, and each way ahead glowing, the picked one brightest. A tap on a
// way picks it; the full map is one more tap away.
function forkMiniMap(ways) {
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs = {}, kids = []) => { const n = document.createElementNS ? document.createElementNS(NS, tag) : document.createElement(tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); for (const k of kids) n.append(k); return n; };
  const here = S.stage || 's' + S.season;
  const route = ['hamlet', ...(S.route && S.route.length ? (S.route[0] === 's0' ? S.route : ['s0', ...S.route]) : ['s0'])];
  const idOf = (w) => (w === 'main' ? 's' + (S.season + 1) : w);
  const line = (a, b, cls) => { if (!MAP_AT[a] || !MAP_AT[b]) return null; const [x1, y1] = MAP_AT[a], [x2, y2] = MAP_AT[b]; const mx = (x1 + x2) / 2 + (y2 - y1) * 0.15, my = (y1 + y2) / 2 - (x2 - x1) * 0.15; return sv('path', { d: `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`, class: cls }); };
  // Framed on where you stand and the ways ahead, so the little map shows them large.
  const pts = [here, ...ways.map(idOf)].map((id) => MAP_AT[id]).filter(Boolean);
  let x0 = Math.min(...pts.map((p) => p[0])) - 60, x1 = Math.max(...pts.map((p) => p[0])) + 60, y0 = Math.min(...pts.map((p) => p[1])) - 50, y1 = Math.max(...pts.map((p) => p[1])) + 60;
  const wv = Math.max(200, x1 - x0), hv = Math.max(wv * 1.0, y1 - y0);
  x0 = Math.max(0, Math.min(360 - wv, (x0 + x1) / 2 - wv / 2)); y0 = Math.max(0, Math.min(520 - hv, (y0 + y1) / 2 - hv / 2));
  const svg = sv('svg', { viewBox: `${Math.round(x0)} ${Math.round(y0)} ${Math.round(Math.min(360, wv))} ${Math.round(Math.min(520, hv))}`, class: 'mapsvg forkmini', role: 'img', 'aria-label': 'The ways ahead on the map' });
  svg.append(sv('rect', { x: 0, y: 0, width: 360, height: 520, class: 'mparch' }), sv('image', { href: 'art/dtr-map.webp', x: -80, y: 0, width: 520, height: 520, preserveAspectRatio: 'xMidYMid slice' }), sv('rect', { x: 0, y: 0, width: 360, height: 520, class: 'mveil' }));
  for (const [a, b] of [['hamlet', 's0'], ['s0', 's1'], ['s1', 's2'], ['s2', 's3']]) { const l = line(a, b, 'mroad'); if (l) svg.append(l); }
  for (let i = 1; i < route.length; i++) { const l = line(route[i - 1], route[i], 'mtaken'); if (l) svg.append(l); }
  for (const w of ways) { const l = line(here, idOf(w), 'mforkway' + (w === roadPick ? ' on' : '')); if (l) svg.append(l); }
  const places = mapPlaces();
  const dot = (id, cls, r, label, on) => {
    if (!MAP_AT[id]) return;
    const [x, y] = MAP_AT[id], p = places.find((q) => q.id === id);
    const g = sv('g', { class: 'mnode ' + cls, ...(on ? { role: 'button', tabindex: '0', 'aria-label': label } : {}) });
    const clip = `fm-${id}`;
    g.append(sv('clipPath', { id: clip }, [sv('circle', { cx: x, cy: y, r: r - 2 })]), sv('circle', { cx: x, cy: y, r: r + 3, class: 'mring' }));
    if (p) g.append(sv('image', { href: `art/${placeArt(p)}.webp`, x: x - r, y: y - r, width: r * 2, height: r * 2, 'clip-path': `url(#${clip})`, preserveAspectRatio: 'xMidYMid slice' }));
    g.append(sv('text', { x, y: y + r + 16, class: 'mname' }, [label]));
    if (on && g.addEventListener) { g.addEventListener('click', on); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') on(); }); }
    svg.append(g);
  };
  dot(here, 'here on', 22, 'You are here');
  for (const w of ways) dot(idOf(w), 'forkopt' + (w === roadPick ? ' on picked' : ''), 26, roadName(S, w), () => { roadPick = w; showSeasonEnd(true); });
  return el('button', { class: 'forkmapbox', 'aria-label': 'Open the full map', on: (ev) => { if (ev && ev.target && ev.target.closest && ev.target.closest('.forkopt')) return; showMap.kept = false; showMap(() => showSeasonEnd(true), { fork: ways }); } }, [svg, el('span', { class: 'fmhint', text: 'Tap a way to pick it' })]);
}
// The stars this season won, popping in one by one, with what earns them.
function seasonStars() {
  const n = (S.stars || [])[S.season] || 0;
  const lost = S.seasonLost || 0;
  return el('div', { class: 'sstars' }, [
    el('p', { class: 'sstarrow', 'aria-label': `${n} of 3 stars` }, [0, 1, 2].map((i) => el('span', { class: 'sstar' + (i < n ? ' won' : ''), style: `animation-delay:${0.25 + i * 0.3}s`, text: '★' }))),
    el('p', { class: 'small', text: lost ? `${lost} ${lost === 1 ? 'ember' : 'embers'} lost this season. Three stars for none lost, two for three or fewer.` : 'Not one ember lost this season.' }),
  ]);
}

// The tower that turned back the most this run, for the end card.
function bestTower() {
  const t = S.towers.filter((x) => !PASSIVE[x.kind]).sort((a, b) => (b.kills || 0) - (a.kills || 0) || (b.dealt || 0) - (a.dealt || 0))[0];
  if (!t || !t.kills) return [];
  const name = t.level > 2 ? masterOf(t).name : TOWERS[t.kind].name;
  return [el('p', { class: 'stats', text: `Best tower: ${name}, which turned back ${t.kills}.` })];
}

function showEnd() {
  const won = S.phase === 'won';
  const sn = seasonOf(S);
  if (won) S.gotPoint = awardSeasonPoint() || S.gotPoint;
  if (S.mode === 'season' && !S.banked) {
    S.banked = true;
    S.keptHome = S.replay !== undefined ? 0 : keptHome(S);
    S.brought = bankRun(HAM, S);
    syncRanks();
    store.set(HAMLET_KEY, HAM);
    store.set(RUN_KEY, null);
    lastSave = '';
  }
  const nightLost = !won && S.night;
  const replayed = won && S.replay !== undefined;
  const home = S.mode === 'season'
    ? [el('p', { class: 'stats', text: `You bring ${S.brought || 0} crowns home to the hamlet${S.keptHome ? `, ${S.keptHome} of them from what was left in hand` : ''}, and ${Math.max(0, S.renownGot || 0)} renown.` }),
      ...(S.gotPoint ? [el('p', { class: 'levelup', text: 'A talent point for holding the season.' })] : []),
      ...(S.hero && S.heroXpGot ? [el('p', { class: S.rankUp > 0 ? 'levelup' : 'stats', text: S.rankUp > 0 ? `${heroFirst(S.hero.kind)} reaches ${HERO_RANKS[heroRank(S.hero.kind) - 1].name}: ${HERO_RANKS[heroRank(S.hero.kind) - 1].text.toLowerCase()}.` : `${heroFirst(S.hero.kind)} gains ${S.heroXpGot} toward the next rank.` })] : []),
      ...(S.levelUp > 0 ? [el('p', { class: 'levelup', text: `The hamlet reaches level ${levelOf(HAM).lv}: ${S.levelUp === 1 ? 'a talent point' : `${S.levelUp} talent points`} to spend.` })] : [])]
    : [];
  const buttons = [];
  if (canGoOn(S)) {
    buttons.push(el('button', { class: 'primary', text: 'Go on into the Long Night', on: () => {
      markBanked(S);
      S.banked = false;
      goOn(S);
      overlay.hidden = true;
      selected = null;
      renderSheet();
      persist();
    } }));
  }
  // The hamlet is where talent points are spent, so the way there says how many wait.
  const ptsNow = pointsOf(HAM);
  const homeText = S.mode !== 'season' ? 'Play again' : ptsNow > 0 ? `To the hamlet: ${ptsNow === 1 ? '1 talent point' : ptsNow + ' talent points'} to spend` : 'To the hamlet';
  buttons.push(el('button', { class: canGoOn(S) ? (ptsNow > 0 ? 'btn gold' : 'btn') : 'primary', text: homeText, on: S.mode === 'season' ? showHamlet : restart }));
  overlay.replaceChildren(
    el('div', { class: 'panel' }, [
      el('p', { class: 'kicker', text: replayed ? `${sn.name}, played again` : won ? 'The year is over' : `Fell in ${sn.name}, wave ${S.wave + 1} of ${waves()}` }),
      el('h1', { text: replayed ? `${sn.name} holds` : won ? 'The year holds' : nightLost ? 'The night wins' : 'The hearth is out' }),
      ...(replayed ? [seasonStars(), el('p', { class: 'small', text: `Your best in ${sn.name}: ${(HAM.stars || [])[S.season] || 0} of 3 stars.` })] : []),
      el('p', { class: 'narr', text: replayed ? 'Hmm. Once more down the same road, and it held. The hamlet remembers the best of it.' : won
        ? (S.bossOff
          ? 'Hmm. Vile went back into the dark, and the snow is only snow again. A whole year, and the hearth never went out. Greenrise comes round. Again.'
          : 'Hmm. Vile walked past and did not stop. The hearth still burns. A whole year held. Greenrise comes round. Again.')
        : nightLost
          ? `Hmm. The night went on longer than the fire did. ${S.nightHeld || 0} ${(S.nightHeld || 0) === 1 ? 'wave' : 'waves'} held in the dark. Few would have held one. Again.`
          : 'Hmm. The road remembers where it broke. Again.' }),
      ...recapGraphic(`${sn.name}, wave by wave`),
      el('p', { class: 'stats', text: `${S.replay !== undefined ? 'This season' : 'The whole run'}: turned back ${S.killed} of ${S.spawned} · ${S.embers} ${S.embers === 1 ? 'ember' : 'embers'} left · ${diffOf(S).name}` }),
      ...((S.recap || []).length ? [] : bestTower()),
      ...home,
      ...(S.newDeeds && S.newDeeds.length ? [el('p', { class: 'stats deedline', text: `New ${S.newDeeds.length === 1 ? 'deed' : 'deeds'}: ${S.newDeeds.map((d) => `${d.name} (${d.blurb.toLowerCase()})`).join(', ')}.` })] : []),
      ...(canGoOn(S) ? [el('p', { class: 'small', text: 'The Long Night goes on from here, with your towers, crowns and embers, and has no end. What you bring home from the year is already in the chest.' })] : []),
      el('div', { class: 'stack' }, buttons),
    ]),
  );
  overlay.hidden = false;
  countUp();
}

// A new run, with what the hamlet gives. Any saved run is dropped.
function restart() {
  inRun = true;
  S = newGame({ mode: MODE, perks: perksNow(), diff: chosenDiff(), hero: HERO });
  logRunStart();
  store.set(RUN_KEY, null);
  lastSave = '';
  selected = null;
  setPaused(false);
  scene('greenrise', () => { overlay.hidden = true; renderSheet(); persist(); });
}

// Carry on a saved run where it was last between waves.
function carryOn(snap) {
  inRun = true;
  const R = restore(snap);
  if (!R) { restart(); return; }
  S = R;
  if (!S.hero && S.mode === 'season' && S.challenge !== 'iron') S.hero = makeHero(S, HERO);
  selected = null;
  setPaused(false);
  overlay.hidden = true;
  renderSheet();
  if (S.phase === 'market') showMarket();
  else if (S.phase === 'turned') showSeasonEnd();
}

// A saved run that can't be read back is dropped, so the title card never offers a broken one.
function savedRun() {
  if (MODE !== 'season') return null;
  const snap = store.get(RUN_KEY);
  if (!snap) return null;
  if (!restore(snap)) { store.set(RUN_KEY, null); return null; }
  return snap;
}
const runLabel = (snap) => (snap.night ? `${nightSeason(snap.night).name}, wave ${snap.wave + 1}`
  : `${SEASONS[snap.season].name}${snap.replay !== undefined ? ' again' : ''}, wave ${Math.min(snap.wave + 1, SEASONS[snap.season].waves.length)}`);

// Installing: browsers that support it hand us a prompt to show on a tap.
let installPrompt = null;
window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); installPrompt = ev; });
const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { return false; } };

// The hamlet between runs, drawn as a little village in Boneyard Harvest's manner: each building
// stands on its own lot, an empty lot is staked out, and a tap on a lot opens its card.
// Ouldeon's line is a draft. The lot places are Claude's.
const LOTS = {
  counting: [96, 118, 'hs-cottage1'], smithy: [266, 116, 'hs-cottage2'], keepers: [62, 176, 'hs-cottage3'],
  forgeyard: [272, 178, 'hs-cottage2'], lamphall: [128, 206, 'hs-cottage3'], cross: [212, 208, 'hs-cottage1'],
};
const HW = 360, HH = 230;
const pct = (x, y, w) => `left:${(x / HW) * 100}%;top:${(y / HH) * 100}%;width:${(w / HW) * 100}%`;
let hamPick = null;
const HAM_BG = () => `<svg class="hbg" viewBox="0 0 ${HW} ${HH}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
<linearGradient id="hsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9b77a"/><stop offset=".55" stop-color="#f3d9a8"/><stop offset="1" stop-color="#e9dcb8"/></linearGradient>
<linearGradient id="hgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f8a42"/><stop offset="1" stop-color="#4f6a2e"/></linearGradient>
<linearGradient id="hhaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d9a8" stop-opacity="0"/><stop offset="1" stop-color="#f3e2bf" stop-opacity=".55"/></linearGradient>
<linearGradient id="hwater" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3f7487"/><stop offset=".5" stop-color="#7fb9cc"/><stop offset="1" stop-color="#3f7487"/></linearGradient>
<radialGradient id="hglow" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".35"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient>
<radialGradient id="hvig" cx=".5" cy=".55" r=".75"><stop offset=".6" stop-color="#1a120a" stop-opacity="0"/><stop offset="1" stop-color="#1a120a" stop-opacity=".45"/></radialGradient>
<pattern id="hgrass" patternUnits="userSpaceOnUse" width="90" height="90"><image href="art/gr-spring.webp" width="90" height="90"/></pattern>
<pattern id="hdirt" patternUnits="userSpaceOnUse" width="64" height="64"><image href="${dirtURL()}" width="64" height="64"/></pattern></defs>
<rect width="${HW}" height="${HH}" fill="#6f8648"/>
<image href="art/hs-valley.webp" x="0" y="-25" width="${HW}" height="270" preserveAspectRatio="xMidYMid slice"/>
<rect width="${HW}" height="${HH}" fill="url(#hglow)"/>
<g class="hriver"><path class="flow" d="M[REDACTED-PAN] ${HH}" stroke="#eaf8fc" stroke-width="1.2" fill="none" stroke-dasharray="3 16" opacity=".55"/></g>
<g class="hbridge" transform="translate(318 146) rotate(-8)"><rect x="-15" y="-5" width="30" height="10" rx="1.5" fill="#8a6238" stroke="#4a3018" stroke-width=".8"/><path d="M-10 -5 V5 M-5 -5 V5 M0 -5 V5 M5 -5 V5 M10 -5 V5" stroke="#5e3f20" stroke-width=".7"/><path d="M-15 -5 H15 M-15 5 H15" stroke="#3a2512" stroke-width="1.4"/></g>
<g fill="none" stroke-linecap="round"><path d="M180 ${HH} C176 200 186 176 180 150 M180 150 C140 140 110 150 20 146 M180 150 C220 142 260 150 302 147 M180 150 C176 130 182 112 180 92" stroke="#7a5c38" stroke-width="15" opacity=".55"/>
<path d="M180 ${HH} C176 200 186 176 180 150 M180 150 C140 140 110 150 20 146 M180 150 C220 142 260 150 302 147 M180 150 C176 130 182 112 180 92" stroke="url(#hdirt)" stroke-width="12"/></g>
<rect width="${HW}" height="${HH}" fill="url(#hvig)"/>
</svg>`;
function hamletScene(full = false) {
  const scene = el('div', { class: 'hscene' });
  scene.innerHTML = HAM_BG();
  const pic = (name, x, y, w, cls = '') => el('img', { class: 'hpic ' + cls, src: `art/${name}.webp`, alt: '', style: pct(x, y, w) });
  // The far edge: pines, and the old houses that were here before you.
  // The far pines and hills are in Eric's painting (dtr-14) now.
  scene.append(pic('hs-cottage2', 150, 92, 34), pic('hs-cottage1', 180, 88, 40, 'smoky'), pic('hs-cottage3', 212, 94, 34));
  scene.append(el('span', { class: 'puff', style: pct(184, 54, 6) }), el('span', { class: 'puff p2', style: pct(184, 54, 6) }));
  for (const [x, y, w] of [[20, 140, 30], [24, 228, 30], [118, 104, 20]]) scene.append(pic(x > 200 ? 'hs-tree2' : 'hs-tree', x, y, w));
  scene.append(pic('hs-plaza', 180, 172, 74));
  // The lots, from the back of the valley to the front, so nearer ones stand in front.
  const order = Object.keys(BUILDINGS).sort((a, b) => LOTS[a][1] - LOTS[b][1]);
  for (const k of order) {
    const [x, y, art] = LOTS[k], b = BUILDINGS[k], lv = HAM.built[k] || 0, ok = canBuy(HAM, k);
    const kids = [];
    if (lv) {
      const w = 44 + lv * 9;
      kids.push(el('img', { class: 'lotart', src: `art/${art}.webp`, alt: '', style: `width:${(w / 70) * 100}%` }));
      if (lv >= b.levels.length) kids.push(el('span', { class: 'pennant' }));
    } else kids.push(el('img', { class: 'lotart plot', src: 'art/hs-plot1.webp', alt: '' }));
    kids.push(el('span', { class: 'badge' + (lv ? '' : ' faint') }, [icon(k)]));
    kids.push(el('span', { class: 'pips' }, b.levels.map((_, i) => el('i', { class: i < lv ? 'on' : '' }))));
    if (ok) kids.push(el('span', { class: 'can', text: lv ? 'Upgrade' : 'Build' }));
    scene.append(el('button', {
      class: 'lot' + (lv ? ' built' : '') + (ok ? ' afford' : '') + (hamPick === k ? ' picked' : ''),
      style: pct(x, y, 70), 'aria-label': `${b.name}, ${lv ? `level ${lv} of ${b.levels.length}` : 'not built yet'}`,
      on: () => { hamPick = k; sound.play('ham-' + k); showHamlet(); },
    }, kids));
  }
  if (!full) scene.append(el('button', { class: 'hzoom', 'aria-label': 'See the hamlet full screen', text: '\u2922', on: (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); showHamletView(); } }));
  return scene;
}
// The hamlet scene alone, as big as the screen allows; a phone held upright shows it on its side.
function showHamletView() {
  const old = document.getElementById('hview'); if (old) old.remove();
  const port = window.innerHeight > window.innerWidth * 1.15;
  const v = el('div', { id: 'hview', class: port ? 'port' : '' });
  const close = () => { v.remove(); removeEventListener('keydown', esc); sound.bed(null); };
  sound.bed('ambience/farmyard');
  const esc = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', esc);
  const sc = hamletScene(true);
  sc.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.lot')) setTimeout(close, 0); }, true);
  v.append(sc, el('button', { class: 'dclose hclose', 'aria-label': 'Close', text: '\u00D7', on: close }));
  document.body.append(v);
}
// The card for the lot that was tapped: what it does now, what the next level adds, and its price.
function hamletCard(k) {
  const b = BUILDINGS[k], lv = HAM.built[k] || 0, n = nextLevel(HAM, k), ok = canBuy(HAM, k);
  return el('div', { class: 'hcard' }, [
    el('div', { class: 'hhead' }, [icon(k), el('span', { class: 'otext' }, [
      el('span', { class: 'oname', text: b.name }),
      el('span', { class: 'pips big' }, b.levels.map((_, i) => el('i', { class: i < lv ? 'on' : '' }))),
    ])]),
    // One text block of a set height (three lines), so the card never changes size from lot to lot.
    el('p', { class: 'oblurb hfixed' }, [
      el('span', { text: lv ? `Now: ${b.levels[lv - 1].blurb}. ` : 'Not built yet. ' }),
      el('span', { text: n ? `${lv ? 'Next' : 'Builds'}: ${n.blurb}.` : 'Fully built.' }),
    ]),
    ...(n ? [
      el('button', { class: 'btn gold' + (ok ? '' : ' off'), ...(ok ? {} : { disabled: 'true' }), on: () => { if (buy(HAM, k)) { store.set(HAMLET_KEY, HAM); sound.fromEvents([{ type: 'upgrade' }]); showHamlet(); } } }, [
        el('span', { text: lv ? 'Upgrade' : 'Build' }), el('span', { class: 'ocost', text: ok ? `${n.cost} crowns` : `${n.cost}, need ${n.cost - HAM.chest} more` }),
      ]),
    ] : [el('button', { class: 'btn gold off', disabled: 'true' }, [el('span', { text: 'Fully built' })])]),
  ]);
}
// The year's road: the four seasons in a row, each with its boss and the best stars won there.
const SEASON_BOSS = ['breck', 'greatauger', 'dreid', 'vile'];
function yearRoad() {
  const stars = HAM.stars || [0, 0, 0, 0];
  const far = HAM.best ? HAM.best.season + (HAM.best.won ? 1 : 0) : 0;
  const total = stars.reduce((a, b) => a + b, 0);
  return el('div', { class: 'yearroad' }, [
    el('p', { class: 'yhead', text: `The year's road · ${total} of ${SEASONS.length * 3} stars` }),
    el('p', { class: 'ysub', text: 'Tap a season to open it on the map.' }),
    el('div', { class: 'ystops' }, SEASONS.map((sn, i) => {
      const seen = i <= far || stars[i] > 0;
      return el(seen ? 'button' : 'div', { class: 'ystop' + (seen ? '' : ' locked') + (stars[i] ? ' held' : ''), ...(seen ? { 'aria-label': `Open ${sn.name} on the map`, on: () => { mapPick = `s${i}`; showMap(showHamlet); } } : {}) }, [
        seen ? el('img', { class: 'ypic', src: `art/pt-${SEASON_BOSS[i]}.webp`, alt: '' }) : el('span', { class: 'ypic unknown', text: '?' }),
        el('p', { class: 'yname', text: sn.name }),
        el('p', { class: 'ystars', 'aria-label': `${stars[i] || 0} of 3 stars` }, [0, 1, 2].map((j) => el('span', { class: j < (stars[i] || 0) ? 'on' : 'off', text: '★' }))),
      ]);
    })),
  ]);
}

// Play one season again, for stars: what it starts with and what it brings home.
function showReplayCard(i) {
  const sn = SEASONS[i];
  const boss = ENEMIES[SEASON_BOSS[i]];
  const best = (HAM.stars || [])[i] || 0;
  overlay.replaceChildren(el('div', { class: 'panel' }, [
    el('p', { class: 'kicker', text: 'Play a season again' }),
    el('h1', { text: sn.name }),
    el('img', { class: 'replaypic', src: `art/pt-${SEASON_BOSS[i]}.webp`, alt: '' }),
    el('p', { class: 'narr', text: `Five waves, and ${boss.name.replace(/^The /, 'the ')} at the end. Your best here: ${best} of 3 stars.` }),
    el('p', { class: 'stats', text: i
      ? `You start with ${START_CROWNS() + REPLAY_CROWNS[i]} crowns and every tower known. Stars count toward the year's road; the hamlet gets half of what the season earns.`
      : `You start as a year does. Stars count toward the year's road; the hamlet gets half of what the season earns.` }),
    el('div', { class: 'stack' }, [
      el('button', { class: 'primary', text: `Play ${sn.name}`, on: () => startReplay(i) }),
      el('button', { class: 'link', text: 'Back to the hamlet', on: showHamlet }),
    ]),
  ]));
  overlay.hidden = false;
}
const START_CROWNS = () => newGame({ mode: 'season', perks: perksNow(), diff: chosenDiff(), hero: HERO }).crowns;
function startReplay(i, challenge) {
  S = newReplay(i, { perks: perksNow(), diff: chosenDiff(), hero: HERO, challenge });
  logRunStart();
  store.set(RUN_KEY, null);
  lastSave = '';
  selected = null;
  setPaused(false);
  overlay.hidden = true;
  bgKey = '';
  renderSheet();
  persist();
}

function showHamlet() {
  const mid = midYear();
  if (!mid) { inRun = false; sound.music('hamlet'); }
  const snap = savedRun();
  if (!hamPick || !BUILDINGS[hamPick]) hamPick = Object.keys(BUILDINGS).find((k) => canBuy(HAM, k)) || Object.keys(BUILDINGS).find((k) => nextLevel(HAM, k)) || 'counting';
  const chip = (img, label, on, badge) => el('button', { class: 'hchip', text: label, on, ...(badge ? { 'data-badge': badge } : {}) }, [el('img', { src: `art/${img.includes('.') ? img : img + '.webp'}`, alt: '' })]);
  const pts = pointsOf(HAM);
  overlay.replaceChildren(dialog({
    cls: 'hamlet', kicker: mid ? `${seasonOf(S).name}, wave ${S.wave + 1}` : 'Between runs', title: 'The hamlet', close: mid ? backToField : showTitle,
    body: [
      el('div', { class: 'hgrid' }, [
        el('div', { class: 'hleft' }, [hamletScene(), yearRoad()]),
        el('div', { class: 'hright' }, [
          el('div', { class: 'hstatus' }, [
            el('div', { class: 'chest' }, [el('span', { class: 'dot coin' }), el('b', { text: String(HAM.chest) }), el('span', { text: ' crowns' })]),
            el('button', { class: 'hlevelbtn' + (pts > 0 ? ' glow' : ''), 'aria-label': 'Open the talents', on: () => showTalents(showHamlet) }, [levelBar('mini')]),
          ]),
          hamletCard(hamPick),
          el('div', { class: 'hchips' }, [
            chip('ui-md-talents', 'Talents', () => showTalents(showHamlet), pts > 0 ? String(pts) : ''),
            chip('ui-md-map', 'Map', () => showMap(showHamlet)),
            ...(mid ? [] : [chip(`pt-${HERO}`, 'Hero', () => openHeroes(showHamlet))]),
            chip('ui-md-towers', 'Tree', () => showTree(showHamlet)),
            ...(mid ? [] : [chip('ui-md-tales', 'Tales', () => showTales())]),
            chip('ui-md-music', 'Music', () => showJukebox(showHamlet)),
            chip('ui-md-ledger', 'Ledger', () => showLedger(showHamlet)),
            chip('ui-md-deeds', `Deeds ${Object.keys(HAM.deeds || {}).length}/${DEEDS.length}`, showDeeds),
            chip('ui-md-gear', 'Settings', () => showSettings(showHamlet)),
            ...(installPrompt && !standalone() && !mid ? [chip('hs-cottage1', 'Install', async () => {
              const p = installPrompt; installPrompt = null;
              try { await p.prompt(); } catch { /* the browser said no */ }
              showHamlet();
            })] : []),
          ]),
        ]),
      ]),
    ],
    foot: mid ? [
      el('p', { class: 'small midnote', text: 'Talents count from the next wave. Buildings help from your next year.' }),
      el('button', { class: 'primary go', text: 'Back to the field', on: backToField }),
    ] : [
      diffRow(() => showHamlet()),
      el('div', { class: 'frow' }, [
        ...(snap ? [el('button', { class: 'primary go', text: `Carry on: ${runLabel(snap)}`, on: () => carryOn(snap) })] : []),
        el('button', { class: snap ? 'ghost' : 'primary go', text: snap ? 'New year' : 'Begin a new year', on: () => beginYear(showHamlet) }),
      ]),
    ],
  }));
  overlay.hidden = false;
}

// Gentle, Steady or Hard, for the next year. The choice is kept for the year after too.
function diffRow(after) {
  const now = chosenDiff();
  return el('div', { class: 'diffs' }, [
    el('div', { class: 'row' }, Object.entries(DIFFS).map(([k, d]) => el('button', { class: 'diff' + (k === now ? ' on' : ''), 'aria-pressed': String(k === now), text: d.name, on: () => {
      store.set(DIFF_KEY, k);
      after(k);
    } }))),
    el('p', { class: 'small', text: DIFFS[now].blurb }),
  ]);
}

// Every deed, done or still to do.
function showDeeds() {
  sound.play('book');
  overlay.replaceChildren(
    dialog({ kicker: 'The hamlet remembers', title: 'Deeds', close: showHamlet, foot: [el('button', { class: 'primary', text: 'Back to the hamlet', on: showHamlet })], body: [
      el('div', { class: 'deeds' }, DEEDS.map((d) => {
        const done = !!(HAM.deeds || {})[d.id];
        return el('div', { class: 'deed' + (done ? ' done' : '') }, [
          el('span', { class: 'mark', text: done ? '✓' : '·' }),
          el('span', { class: 'otext' }, [el('span', { class: 'oname', text: d.name }), el('span', { class: 'oblurb', text: d.blurb })]),
        ]);
      })),
    ] }),
  );
  overlay.hidden = false;
}

// The playtest log: one line per wave of the current or last run, to paste into a message.
const LOG_KEY = 'dtr-log';
let runLog = Array.isArray(store.get(LOG_KEY)) ? store.get(LOG_KEY) : [];
let waveStart = null;
let logCopied = false, logShown = false;
const towerMix = () => {
  const n = {};
  for (const t of S.towers) { const k = TOWERS[t.kind].name + (t.level > 1 ? ' ' + t.level : ''); n[k] = (n[k] || 0) + 1; }
  return Object.entries(n).map(([k, v]) => `${v} ${k}`).join(', ') || 'none';
};
function logLine(text) {
  runLog.push(text);
  if (runLog.length > 400) runLog = runLog.slice(-400);
  store.set(LOG_KEY, runLog);
}
function logRunStart() {
  runLog = [];
  const built = Object.entries(HAM.built || {}).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ') || 'nothing';
  logLine(`Defend the Realm v${VERSION} · ${diffOf(S).name} · hamlet: ${built} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`);
}
function logWaveStart() {
  waveStart = { embers: S.embers, crowns: S.crowns, killed: S.killed, spawned: S.spawned, speed };
  logLine(`${seasonOf(S).name} w${S.wave + 1}: sent with ${S.crowns} crowns, ${S.embers} embers · ${towerMix()}`);
}
function logWaveEnd(how) {
  const w = waveStart || { embers: S.embers, crowns: S.crowns, killed: S.killed, spawned: S.spawned, speed };
  logLine(`  ${how}: lost ${w.embers - S.embers} embers, turned back ${S.killed - w.killed} of ${S.spawned - w.spawned}, crowns now ${S.crowns}, top speed ${Math.max(w.speed, speed)}x`);
  waveStart = null;
}
const runLogText = () => (runLog.length ? runLog.join('\n') : 'No waves played yet.');
async function copyLog(back) {
  let ok = false;
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(runLogText()); ok = true; } } catch { /* not allowed here */ }
  logCopied = ok; logShown = !ok; // where copying isn't allowed, show the log to select by hand
  showSettings(back);
}

// Settings: sound, buzz, tips, and erasing everything. `back` is the screen to go back to.
let eraseArmed = false;
// Settings: grouped like a game's, with switches and sliders. Opens from the title, the hamlet
// and the gear in play (which pauses the game while it's open).
function showSettings(back) {
  const sw = (label, sub, on, flip) => el('button', { class: 'srow switch' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(on), on: () => { flip(); showSettings(back); } }, [
    el('span', { class: 'stext' }, [el('span', { class: 'oname', text: label }), ...(sub ? [el('span', { class: 'ssub', text: sub })] : [])]),
    el('span', { class: 'knob' }),
  ]);
  const slider = (label, value, set) => {
    const input = el('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(value * 100)), 'aria-label': label });
    const out = el('span', { class: 'sval', text: Math.round(value * 100) + '%' });
    if (input.addEventListener) input.addEventListener('input', () => { const v = Number(input.value) / 100; out.textContent = input.value + '%'; set(v); });
    return el('label', { class: 'srow slider' }, [el('span', { class: 'stext' }, [el('span', { class: 'oname', text: label })]), input, out]);
  };
  const vols = sound.volumes();
  const saveVol = () => store.set(VOL_KEY, sound.volumes());
  const tipsLeft = !TIPS.off && Object.keys(TIP_TEXT).some((k) => !TIPS.seen[k]);
  const group = (title, rows) => el('section', { class: 'sgroup' }, [el('p', { class: 'shead', text: title }), ...rows]);
  settingsBack = back;
  const done = () => { eraseArmed = false; logCopied = false; logShown = false; saveNote = ''; back(); };
  overlay.replaceChildren(
    dialog({ cls: 'settingspanel', kicker: `Alpha v${VERSION}`, title: 'Settings', close: done, foot: [el('button', { class: 'primary', text: 'Done', on: done })], body: [
      el('div', { class: 'settings' }, [
        group('Sound', [
          sw('Sound', null, !sound.isMuted(), () => { sound.unlock(); setSound(sound.isMuted()); }),
          slider('Effects', vols.fx, (v) => { sound.setVolumes(v, NaN); saveVol(); sound.play('coin'); }),
          slider('Music', vols.music, (v) => { sound.setVolumes(NaN, v); saveVol(); }),
          ...(sound.hasMusic() ? [] : [el('p', { class: 'ssub note', text: 'No music yet: the tracks are still to come.' })]),
        ]),
        group('Play', [
          sw('Tips', 'Short hints at the edge of the field', tipsLeft, () => {
            if (tipsLeft) TIPS.off = true; else TIPS = { seen: {}, off: false, coached: TIPS.coached };
            store.set(TIPS_KEY, TIPS);
          }),
          sw('Buzz when the hearth is hit', 'On phones that can', buzzOn, () => { buzzOn = !buzzOn; store.set(BUZZ_KEY, buzzOn); }),
          sw("Every foe's life bar", 'Off: point at or tap a foe to see it', barsAll, () => { barsAll = !barsAll; store.set(BARS_KEY, barsAll); }),
          sw('Story scenes', 'Ouldeon\'s scenes between seasons, the first time each comes', storyOn, () => { storyOn = !storyOn; store.set(STORY_KEY, storyOn); }),
          sw('Voices', VOICED.size ? 'Spoken lines in the story scenes' : 'Spoken lines in the story scenes (none recorded yet)', voiceOn, () => { voiceOn = !voiceOn; store.set(VOICE_KEY, voiceOn); if (!voiceOn) sound.stopVoice(); }),
          el('button', { class: 'srow', on: () => { TIPS.coached = false; TIPS.off = false; delete TIPS.seen.send; store.set(TIPS_KEY, TIPS); showSettings(back); } }, [
            el('span', { class: 'stext' }, [el('span', { class: 'oname', text: 'Show the guide again' }), el('span', { class: 'ssub', text: TIPS.coached ? 'It walks you through your next first wave' : 'It will show on your next first wave' })]),
            el('span', { class: 'chev', text: '›' }),
          ]),
        ]),
        group('Playtest', [
          sw('Unlock everything', 'Every hero rank, tower, map place and tale, for testing. Your saved progress stays as it is.', PLAYTEST, () => { PLAYTEST = !PLAYTEST; store.set(PLAYTEST_KEY, PLAYTEST); syncRanks(); if (!S.towers.length && !S.wave && !S.season) S.unlocked = { ...S.unlocked, ...unlockAll() }; }),
          sw('Sharpness check', 'Shows screen numbers and a stripe test over the field, for a screenshot', DIAG, () => { DIAG = !DIAG; }),
          // A screen check for playtesting sharpness: what the field is drawn at against what shows.
          el('p', { class: 'ssub note', text: `Screen: ${window.devicePixelRatio || 1}x pixels, zoom ${((window.visualViewport && window.visualViewport.scale) || 1).toFixed(2)}, field drawn at ${canvas.width}×${canvas.height} for ${vw}×${vh} on screen (${(canvas.width / Math.max(1, vw)).toFixed(2)}x). Build v${VERSION}.` }),
          el('p', { class: 'ssub note', text: (() => { try { const b = JSON.parse(localStorage.getItem(BOOTS_KEY) || '[]'); const e = localStorage.getItem('dtr-lasterr'); return 'Page starts: ' + b.slice(-4).map((x) => `${new Date(x.at).toTimeString().slice(0, 8)} ${x.w}×${x.h}${x.gap !== null ? ' (' + x.gap + 's after play)' : ''}`).join(', ') + (e ? `. Last error: ${e}` : ''); } catch { return ''; } })() }),
          el('button', { class: 'srow', on: () => copyLog(back) }, [
            el('span', { class: 'stext' }, [el('span', { class: 'oname', text: 'Copy playtest log' }), el('span', { class: 'ssub', text: 'Every wave of your recent runs, to paste to Claude' })]),
            el('span', { class: 'chev', text: logCopied ? 'Copied' : '›' }),
          ]),
          ...(logShown ? [el('textarea', { class: 'logbox', readonly: 'readonly', 'aria-label': 'Playtest log' }, [runLogText()])] : []),
        ]),
        group('Saved progress', [
          el('button', { class: 'danger' + (eraseArmed ? ' armed' : ''), text: eraseArmed ? 'Tap again to erase the hamlet, deeds and saved run' : 'Erase all progress', on: () => {
            if (!eraseArmed) { eraseArmed = true; showSettings(back); return; }
            eraseArmed = false;
            for (const k of [HAMLET_KEY, RUN_KEY, TIPS_KEY, LOG_KEY]) store.set(k, null);
            HAM = newHamlet(); TIPS = { seen: {}, off: false }; syncRanks();
            restart(); store.set(RUN_KEY, null); lastSave = ''; showTitle();
          } }),
          el('button', { class: 'srow', on: exportSave }, [
            el('span', { class: 'stext' }, [el('span', { class: 'oname', text: 'Save to a file' }), el('span', { class: 'ssub', text: saveNote || 'Your hamlet, deeds, heroes and any year in hand, to open on another device' })]),
            el('span', { class: 'chev', text: '›' }),
          ]),
          el('button', { class: 'srow', on: pickSaveFile }, [
            el('span', { class: 'stext' }, [el('span', { class: 'oname', text: 'Load from a file' }), el('span', { class: 'ssub', text: 'Takes a save file from another device. You see what it holds before anything changes.' })]),
            el('span', { class: 'chev', text: '›' }),
          ]),
          el('p', { class: 'ssub note', text: 'Progress is kept in this browser. Save to a file to move it to another device.' }),
        ]),
      ]),
    ] }),
  );
  overlay.hidden = false;
}
// ---------- moving progress to another device (v0.55, Eric 24 Dec) ----------
// A save file is plain JSON: which game it is, its format, the build and time it was made, and the
// saved keys as they stand in this browser. Loading one checks every part, shows what it holds,
// and replaces this device's progress only after a second tap.
const SAVE_FORMAT = 1, SAVE_GAME = 'defend-the-realm';
const SAVE_KEYS = ['dtr-bars', 'dtr-hamlet', 'dtr-run', 'dtr-hero', 'dtr-diff', 'dtr-tips', 'dtr-story', 'dtr-voices', 'dtr-sound', 'dtr-vol', 'dtr-buzz', 'dtr-log', 'dtr-playtest'];
let saveNote = '';
function saveFileText() {
  const data = {};
  for (const k of SAVE_KEYS) { try { const v = localStorage.getItem(k); if (v !== null) data[k] = JSON.parse(v); } catch { /* skip a broken key */ } }
  return JSON.stringify({ game: SAVE_GAME, format: SAVE_FORMAT, build: VERSION, at: new Date().toISOString(), data }, null, 1);
}
async function exportSave() {
  const text = saveFileText();
  const name = `defend-the-realm-save-${new Date().toISOString().slice(0, 10)}.json`;
  let shared = false;
  try {
    // On an iPhone or iPad this opens the share sheet: Save to Files, AirDrop, Mail and the rest.
    if (typeof File !== 'undefined' && navigator.canShare) {
      const file = new File([text], name, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Defend the Realm save' }); shared = true; }
    }
  } catch (e) { if (e && e.name === 'AbortError') { saveNote = 'Not saved: the share was closed.'; refreshSettings(); return; } }
  if (!shared) {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = el('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  saveNote = `Saved as ${name}.`;
  refreshSettings();
}
let settingsBack = null;
const refreshSettings = () => { if (settingsBack && !overlay.hidden) showSettings(settingsBack); };
function pickSaveFile() {
  const input = el('input', { type: 'file', accept: '.json,application/json,text/plain', style: 'display:none' });
  input.addEventListener('change', () => {
    const f = input.files && input.files[0];
    input.remove();
    if (!f) return;
    if (f.size > 2e6) { loadProblem('That file is too big to be a Defend the Realm save.'); return; }
    const r = new FileReader();
    r.onload = () => checkSave(String(r.result || ''));
    r.onerror = () => loadProblem('That file could not be read.');
    r.readAsText(f);
  });
  document.body.append(input);
  input.click();
}
// Every part of a save is checked before anything is written; any doubt and nothing changes.
function readSave(text) {
  let o;
  try { o = JSON.parse(text); } catch { return { error: 'That file is not a save file.' }; }
  if (!o || typeof o !== 'object' || o.game !== SAVE_GAME) return { error: 'That file is not a Defend the Realm save.' };
  if (o.format !== SAVE_FORMAT) return { error: 'That save was made by a newer or older build than this one can read.' };
  if (!o.data || typeof o.data !== 'object') return { error: 'That save has nothing in it.' };
  const data = {};
  for (const [k, v] of Object.entries(o.data)) if (SAVE_KEYS.includes(k)) data[k] = v;
  if (data['dtr-hamlet'] !== undefined) {
    if (!data['dtr-hamlet'] || data['dtr-hamlet'].v !== 1) return { error: 'The hamlet in that save could not be read.' };
    data['dtr-hamlet'] = cleanHamlet(data['dtr-hamlet']);
  }
  if (data['dtr-run'] !== undefined && data['dtr-run'] !== null && !restore(JSON.parse(JSON.stringify(data['dtr-run'])))) delete data['dtr-run']; // a year that won't load is left out
  if (data['dtr-hero'] !== undefined && !HEROES[data['dtr-hero']]) delete data['dtr-hero'];
  if (data['dtr-diff'] !== undefined && !DIFFS[data['dtr-diff']]) delete data['dtr-diff'];
  if (!Object.keys(data).length) return { error: 'That save has nothing in it.' };
  return { data, build: typeof o.build === 'string' ? o.build.slice(0, 20) : '', at: typeof o.at === 'string' ? o.at : '' };
}
function loadProblem(msg) {
  overlay.replaceChildren(dialog({ cls: 'loadpanel', title: 'Load from a file', close: () => showSettings(settingsBack || showTitle), body: [el('p', { class: 'gnote', text: msg }), el('p', { class: 'small', text: 'Nothing on this device has changed.' })], foot: [el('button', { class: 'primary', text: 'Back to settings', on: () => showSettings(settingsBack || showTitle) })] }));
  overlay.hidden = false;
}
function checkSave(text) {
  const got = readSave(text);
  if (got.error) { loadProblem(got.error); return; }
  const H = got.data['dtr-hamlet'];
  const when = got.at && !Number.isNaN(Date.parse(got.at)) ? new Date(got.at).toLocaleString() : 'an unknown time';
  const run = got.data['dtr-run'];
  const lines = [
    `Saved ${when}${got.build ? `, by build ${got.build}` : ''}.`,
    H ? `Hamlet level ${levelOf(H).lv}, ${H.renown || 0} renown, ${H.runs || 0} ${H.runs === 1 ? 'year' : 'years'} begun, ${H.years || 0} held, ${Object.keys(H.deeds || {}).length} deeds.` : 'No hamlet in this save.',
    run ? `A year in hand: ${(() => { try { return runLabel(run); } catch { return SEASONS[Math.min(run.season || 0, SEASONS.length - 1)].name; } })()}.` : 'No year in hand.',
  ];
  const back = () => showSettings(settingsBack || showTitle);
  overlay.replaceChildren(dialog({ cls: 'loadpanel', kicker: 'Load from a file', title: 'Replace this device\'s progress?', close: back, body: [
    ...lines.map((t) => el('p', { class: 'gnote', text: t })),
    el('p', { class: 'small warn', text: 'Everything saved on this device, the hamlet and any year in hand included, is replaced by what is in the file. This can\'t be undone, so save this device to a file first if you might want it back.' }),
  ], foot: [el('div', { class: 'frow' }, [
    el('button', { class: 'ghost', text: 'Keep mine', on: back }),
    el('button', { class: 'danger', text: 'Replace with the file', on: () => {
      for (const k of SAVE_KEYS) store.set(k, null);
      for (const [k, v] of Object.entries(got.data)) store.set(k, v);
      store.set('dtr-live', null);
      location.reload();
    } }),
  ])] }));
  overlay.hidden = false;
}

// The gear in play: settings over a paused game, and back to it after.
const gearBtn = document.getElementById('gear');
if (gearBtn) gearBtn.addEventListener('click', () => {
  if (!overlay.hidden) return;
  const was = paused;
  setPaused(true);
  showSettings(() => { overlay.hidden = true; setPaused(was); renderSheet(); });
});

// If something goes wrong mid-game, say so and offer the last save, rather than freezing.
let crashed = false;
function showCrash(err) {
  if (crashed) return;
  crashed = true;
  try { console.error('Defend the Realm crashed:', err); } catch { /* no console */ }
  overlay.replaceChildren(
    el('div', { class: 'panel' }, [
      el('p', { class: 'kicker', text: 'Something went wrong' }),
      el('h1', { text: 'The road went dark' }),
      el('p', { class: 'narr', text: 'The game hit an error it could not get past. Your run was saved at the start of this wave, and your hamlet is safe.' }),
      el('p', { class: 'small', text: String((err && err.message) || err).slice(0, 160) }),
      el('button', { class: 'primary', text: 'Go back to the last save', on: () => { try { location.reload(); } catch { /* nothing to do */ } } }),
    ]),
  );
  overlay.hidden = false;
}

// The title card: carry on a saved run, or begin.
// The title screen stands on Eric's painting (dtr-05), with the name over its sky.
const overlaySwap = overlay.replaceChildren.bind(overlay);
// A dialog that redraws itself (a switch flipped, a button armed) keeps its scroll place, so a
// second tap lands where the first one was; any new screen also drops the title and scene looks.
overlay.replaceChildren = (...kids) => {
  const q = (sel) => (overlay.querySelector ? overlay.querySelector(sel) : null);
  const oldBody = q('.dbody'), oldTitle = q('.dhead h1');
  const keep = oldBody && oldTitle ? { title: oldTitle.textContent, top: oldBody.scrollTop } : null;
  if (overlay.classList && overlay.classList.toggle) { overlay.classList.toggle('titlescreen', false); overlay.classList.toggle('scenescreen', false); overlay.classList.toggle('v42', false); }
  overlaySwap(...kids);
  // A new screen always starts at the top: a story scene after a long card was opening scrolled
  // down, with Skip and close above the window (Eric, 21 Dec).
  if (!keep) overlay.scrollTop = 0;
  const newBody = q('.dbody'), newTitle = q('.dhead h1');
  if (keep && newBody && newTitle && newTitle.textContent === keep.title) newBody.scrollTop = keep.top;
  fitSoon();
};
// Everything fits the window (Eric, 21 Dec: no scrolling to reach a button). A card or a 'fit'
// dialog that is taller than the room it has is drawn smaller, down to two thirds, so its pinned
// buttons always show; only a dialog that is a long list by nature still scrolls.
let fitQueued = false;
function fitSoon() {
  if (fitQueued || typeof requestAnimationFrame !== 'function') return;
  fitQueued = true;
  requestAnimationFrame(() => { fitQueued = false; fitOverlay(); });
}
function fitOverlay() {
  if (!overlay.querySelector || overlay.hidden) return;
  const dlg = overlay.querySelector(':scope > .panel.dlg.fit');
  if (dlg) {
    const b = dlg.querySelector('.dbody');
    if (!b) return;
    b.style.zoom = '';
    const need = b.scrollHeight, room = b.clientHeight;
    if (need > room + 2) b.style.zoom = String(Math.max(0.62, (room / need) * 0.98));
    return;
  }
  const pnl = overlay.querySelector(':scope > .panel:not(.dlg)');
  if (pnl && !overlay.classList.contains('titlescreen') && !overlay.classList.contains('scenescreen')) {
    pnl.style.zoom = '';
    const cs = getComputedStyle(overlay), room = overlay.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const need = pnl.getBoundingClientRect().height;
    if (need > room + 2) pnl.style.zoom = String(Math.max(0.62, (room / need) * 0.98));
  }
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', fitSoon);

// ---------- dialogs ----------
// Full-screen dialogs share one frame: a close button in the top left, the title, a body that
// fits the screen (it scrolls only if it must), and the action buttons pinned along the bottom.
function dialog({ cls = '', kicker, title, close, body, foot = [] }) {
  return el('div', { class: `panel dlg ${cls}` }, [
    el('div', { class: 'dhead' }, [
      el('button', { class: 'dclose', 'aria-label': 'Close', text: '✕', on: close }),
      ...(kicker ? [el('p', { class: 'kicker', text: kicker })] : []),
      el('h1', { text: title }),
    ]),
    el('div', { class: 'dbody' }, body),
    ...(foot.length ? [el('div', { class: 'dfoot' }, foot)] : []),
  ]);
}

// ---------- story scenes ----------
// A scene plays over the title painting, tinted for its season: a speaker's portrait and words in a
// box along the bottom, one line at a time. A tap shows the whole line, the next tap the next line.
// Each scene plays the first time it comes up (Settings can turn that off); the hamlet's Tales replay them.
const STORY_KEY = 'dtr-story';
const VOICE_KEY = 'dtr-voices';
let voiceOn = store.get(VOICE_KEY) !== false;
let storyOn = store.get(STORY_KEY) !== false;
const taleSeen = (id) => !!(HAM.tales || {})[id];
// Which music a scene plays: a hero's own theme when meeting that hero or hearing them after a season,
// Ouldeon's theme for his season scenes, the horns when the year holds. Never over a wave.
function sceneMusic(id) {
  const has = (n) => !!sound.TRACKS[n];
  if (id.startsWith('meet-') && has('hero-' + id.slice(5))) return 'hero-' + id.slice(5);
  if (id === 'yearheld' && has('triumph')) return 'triumph';
  if (/^held\d$/.test(id) && has('hero-' + HERO)) return 'hero-' + HERO;
  if (has('ouldeon')) return 'ouldeon';
  return 'title';
}
function scene(id, then, force = false) {
  const sc = SCENES[id];
  if (!sc || (!force && (!storyOn || taleSeen(id) || (S.mode !== 'season' && !sc.hero) || (S.replay !== undefined && !sc.stage && !sc.hero)))) { then(); return; }
  (HAM.tales ||= {})[id] = true;
  store.set(HAMLET_KEY, HAM);
  sound.music(sceneMusic(id));
  sound.setDuck('scene');
  // After a season holds, the hero you chose has a last word (Erwin already speaks in these).
  const lines = sc.lines.map((l, n) => [l[0], l[1], voiceKey(id, n)]);
  const heldAt = id === 'yearheld' ? 3 : /^held\d$/.test(id) ? Number(id.slice(4)) : -1;
  const hk = S.hero ? S.hero.kind : HERO;
  if (heldAt >= 0 && HELD_LINES[hk] && HELD_LINES[hk][heldAt]) lines.push([hk, HELD_LINES[hk][heldAt], heldKey(heldAt, hk)]);
  const midAt = /^mid\d$/.test(id) ? Number(id.slice(3)) : -1; // halfway scenes: the chosen hero's side story
  if (midAt >= 0 && HERO_MID[hk] && HERO_MID[hk][midAt]) lines.push([hk, HERO_MID[hk][midAt], midKey(midAt, hk)]);
  let i = 0, shown = 0, timer = 0;
  const box = el('div', { class: 'sbox' });
  const finish = () => { clearInterval(timer); sound.stopVoice(); sound.setDuck(null); document.removeEventListener('keydown', onKey); overlay.classList.remove('scenescreen', 'sfade'); then(); };
  const draw = () => {
    started = true;
    const [who, text, vk] = lines[i], sp = SPEAKERS[who];
    clearInterval(timer);
    shown = 0;
    const words = el('p', { class: 'sline' });
    box.replaceChildren(
      el('img', { class: 'spic', src: `art/${sp.pic}.webp`, alt: '' }),
      el('div', { class: 'stext' }, [el('p', { class: 'swho', text: sp.name }), words, el('p', { class: 'snext', text: i < lines.length - 1 ? 'Tap to go on' : 'Tap to begin' })]),
    );
    box.setAttribute('data-who', who);
    // A voiced line plays while its words type out; the music drops under it.
    if (voiceOn && VOICED.has(vk)) sound.voice(`voice/${vk}.mp3`); else sound.stopVoice();
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof setInterval !== 'function') { words.textContent = text; shown = text.length; return; }
    timer = setInterval(() => { shown = Math.min(text.length, shown + 2); words.textContent = text.slice(0, shown); if (shown >= text.length) clearInterval(timer); }, 28);
  };
  let started = false;
  const next = () => {
    if (!started) { draw(); return; }
    const text = lines[i][1];
    if (shown < text.length) { clearInterval(timer); shown = text.length; box.querySelector && (box.querySelector('.sline').textContent = text); return; }
    if (i >= lines.length - 1) { finish(); return; }
    i++; sound.play('tap'); draw();
  };
  const onKey = (e) => { if (e.key === 'Escape') finish(); else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); } };
  if (document.addEventListener) document.addEventListener('keydown', onKey);
  overlay.replaceChildren(
    el('div', { class: 'sback look-' + sc.look }),
    ...(sc.look === 'snow' ? [embers('snowfall')] : [embers()]),
    el('div', { class: 'stitle' }, [el('p', { class: 'kicker', text: sc.kicker }), el('h1', { text: sc.title })]),
    el('button', { class: 'dclose', 'aria-label': 'Skip the scene', text: '✕', on: finish }),
    el('button', { class: 'sskip', text: 'Skip', on: finish }),
    el('button', { class: 'stap', 'aria-label': 'Next line', on: next }, [box]),
  );
  // From the field, the scene comes in slowly: the field dims, the painting fades up, the title
  // settles, and only then does the first line begin (Eric: the cut from a won wave was abrupt).
  const fromField = overlay.hidden;
  if (overlay.classList && overlay.classList.add) { overlay.classList.remove('titlescreen', 'sfade'); overlay.classList.add('scenescreen'); if (fromField) overlay.classList.add('sfade'); }
  overlay.hidden = false;
  if (fromField && typeof setTimeout === 'function') {
    box.replaceChildren();
    setTimeout(() => { if (!started && overlay.classList.contains && overlay.classList.contains('scenescreen')) draw(); }, 1500);
  } else draw();
}
// The hamlet's list of tales: every scene seen so far, to play again.
function showTales(back = showHamlet) {
  sound.play('book');
  overlay.replaceChildren(dialog({
    cls: 'talespanel', kicker: 'Told by the hearth', title: 'Tales', close: back,
    body: [el('div', { class: 'tales' }, TALE_ORDER.map((id) => {
      const sc = SCENES[id], seen = PLAYTEST || taleSeen(id);
      return el(seen ? 'button' : 'div', { class: 'tale' + (seen ? '' : ' locked'), ...(seen ? { on: () => scene(id, showTales, true) } : {}) }, [
        el('span', { class: 'tpic look-' + sc.look, ...(STAGE_ART[id] && seen ? { style: `background:url(art/${STAGE_ART[id]}.webp) center/cover` } : {}) }),
        el('span', { class: 'otext' }, [el('span', { class: 'kick', text: sc.kicker }), el('span', { class: 'oname', text: seen ? sc.title : 'Not yet told' })]),
        el('span', { class: 'chev', text: seen ? '▶' : '' }),
      ]);
    }))],
    foot: [el('button', { class: 'primary', text: back === showHamlet ? 'Back to the hamlet' : 'Back', on: back })],
  }));
  overlay.hidden = false;
}

// ---------- the jukebox ----------
// Every piece of Eric's music, to play by itself (Eric, 20 Dec). Where each one plays in the game is
// Claude's own note. Leaving puts back the music of the screen you return to.
const JUKEBOX = [
  ['hamlet', 'Still Burning Strong', 'The title, the hamlet and the quiet between waves', 'hs-cottage2'],
  ['battle-s0', "It's Only a Game", 'Waves in Greenrise and Ironmonth', 'tw-watch3a'],
  ['battle-s1', 'Survival Not Victory', "Waves in Goldturn, at Dove's Landing and the Holdfast", 'tw-ballista3a'],
  ['battle-s3', 'The Battle of Anchorhead', 'Waves in Deepcold and the Long Night', 'pt-vile'],
  ['hero-erwin', "Erwin's Ember", 'Erwin Teluron', 'pt-erwin'],
  ['hero-gideon', "Gideon's Childhood", 'Gideon Castell', 'pt-gideon'],
  ['hero-simonus', 'Timeless Resonance', 'Simonus', 'pt-simonus'],
  ['hero-pike', 'Pike\u2019s Half-Inch', 'Pike Daggert', 'pt-pike'],
  ['hero-fox', 'The Fox', 'The Fox', 'pt-fox'],
  ['hero-eryss', 'The Princess', 'Eryss', 'pt-eryss'],
  ['ouldeon', 'Ouldeon Theme', "Ouldeon's tales", 'pt-ouldeon'],
  ['triumph', 'Soaring Horns of Destiny', 'A whole year held', 'ic-crown'],
  ['lush', 'A Lush Place', 'Quiet moments', 'hs-tree'],
];
let jukeOn = null;
function showJukebox(back = showHamlet) {
  const leave = () => { jukeOn = null; back(); };
  const pick = JUKEBOX.find((t) => t[0] === jukeOn);
  overlay.replaceChildren(dialog({
    cls: 'jukepanel', kicker: 'By the hearth', title: 'The music', close: leave,
    body: [
      el('div', { class: 'jnow' + (pick ? ' on' : '') }, [
        el('span', { class: 'jdisc' }, [el('img', { src: pick ? `art/${pick[3]}.webp` : 'art/ui-md-music.webp', alt: '' })]),
        el('div', { class: 'jtext' }, [
          el('p', { class: 'kick', text: pick ? 'Now playing' : 'The jukebox' }),
          el('p', { class: 'otitle', text: pick ? pick[1] : 'Pick a song' }),
          el('p', { class: 'small', text: pick ? pick[2] : "Every song in the game, by Eric. Tap one to hear it." }),
        ]),
      ]),
      el('div', { class: 'jlist' }, JUKEBOX.filter((t) => sound.TRACKS[t[0]]).map(([k, name, where, img]) => el('button', { class: 'jrow' + (jukeOn === k ? ' on' : ''), 'aria-pressed': String(jukeOn === k), on: () => {
        jukeOn = jukeOn === k ? null : k;
        sound.music(jukeOn || 'title', { fromStart: true });
        showJukebox(back);
      } }, [
        el('img', { class: 'jpic', src: `art/${img.includes('.') ? img : img + '.webp'}`, alt: '' }),
        el('span', { class: 'jname' }, [el('b', { text: name }), el('span', { text: where })]),
        el('span', { class: 'jplay', 'aria-hidden': 'true', text: jukeOn === k ? '❚❚' : '▶' }),
      ]))),
    ],
    foot: [el('button', { class: 'primary', text: 'Back', on: leave })],
  }));
  overlay.hidden = false;
}

// ---------- the campaign map ----------
// The Far Reach as a map: the year's road through its four seasons, each with a stage off to the side.
// Tap a place to read it; the buttons along the bottom play it, or play it as a challenge.
// Placed on Eric's painted map (sheet 8): the square painting fills the tall map, its sides cropped.
const MAP_AT = { hamlet: [182, 466], s0: [128, 404], doves: [42, 340], saltmere: [52, 440], s1: [170, 290], bridge: [272, 276], ruins: [262, 360], s2: [206, 206], holdfast: [74, 150], greyveil: [300, 170], s3: [138, 92], anchorhead: [232, 54] };
const SEASON_BLURB = [
  'Spring, and the Processed walk out of the gray east. Lord Breck follows the smell of a profit.',
  'The fields turn gold and the sky fills with Augers. The great brown one answers to Vile.',
  'Dreid walks the road in gold, with stone golems at either side.',
  'Snow, and something five hundred feet tall coming down the valley.',
];
let mapPick = null;
// Eric's painted medallions for the hero stages (sheet 10); other places show their boss.
const STAGE_ART = { saltmere: 'st-saltmere', ruins: 'st-ruins', greyveil: 'st-greyveil' };
const placeArt = (p) => (p.kind === 'stage' && STAGE_ART[p.id] ? STAGE_ART[p.id] : `pt-${p.boss}`);
function mapPlaces() {
  const stars = HAM.stars || [0, 0, 0, 0];
  const far = HAM.best ? HAM.best.season + (HAM.best.won ? 1 : 0) : 0;
  const out = [];
  SEASONS.forEach((sn, i) => {
    out.push({ id: `s${i}`, kind: 'season', i, name: sn.name, boss: SEASON_BOSS[i], open: PLAYTEST || i <= far || stars[i] > 0, stars: stars[i] || 0, blurb: SEASON_BLURB[i] });
    for (const st of STAGE_ORDER.filter((k) => STAGES[k].after === i)) out.push({ id: st, kind: 'stage', i, name: STAGES[st].name, boss: STAGES[st].boss, stars: (HAM.stageStars || {})[st] || 0, blurb: STAGES[st].blurb, rule: STAGES[st].rule, after: SEASONS[i].name, open: PLAYTEST || stars[i] > 0 });
  });
  return out;
}
function showMap(back = showHamlet, opts = {}) {
  const mid = midYear() || !!opts.fork;
  const here = mid ? (S.stage || 's' + S.season) : null;
  // The year so far: the hamlet, then each season or side road taken (v0.51, Eric 21 Dec).
  const route = mid ? ['hamlet', ...(S.route && S.route.length ? (S.route[0] === 's0' ? S.route : ['s0', ...S.route]) : ['s0'])] : [];
  const forks = opts.fork || [];
  const forkIds = forks.map((w) => (w === 'main' ? 's' + (S.season + 1) : w));
  const places = mapPlaces().map((p) => (route.includes(p.id) || forkIds.includes(p.id) || p.id === here ? { ...p, open: true } : p));
  if (forkIds.length && !showMap.kept) mapPick = forkIds[0];
  else if (here && !showMap.kept) mapPick = here;
  showMap.kept = !!here;
  if (!mapPick || !places.find((p) => p.id === mapPick)) mapPick = (places.filter((p) => p.open).pop() || places[0]).id;
  const pick = places.find((p) => p.id === mapPick);
  const badge = (p, c) => !!(HAM.badges || {})[`${p.kind === 'stage' ? p.id : 's' + p.i}:${c}`];
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs = {}, kids = []) => { const n = document.createElementNS ? document.createElementNS(NS, tag) : document.createElement(tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); for (const k of kids) n.append(k); return n; };
  const line = (a, b, cls) => { const [x1, y1] = MAP_AT[a], [x2, y2] = MAP_AT[b]; const mx = (x1 + x2) / 2 + (y2 - y1) * 0.15, my = (y1 + y2) / 2 - (x2 - x1) * 0.15; return sv('path', { d: `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`, class: cls }); };
  const svg = sv('svg', { viewBox: '0 0 360 520', class: 'mapsvg', role: 'img', 'aria-label': 'Map of the Far Reach' });
  // the land
  svg.append(
    sv('rect', { x: 0, y: 0, width: 360, height: 520, class: 'mparch' }),
    sv('image', { href: 'art/dtr-map.webp', x: -80, y: 0, width: 520, height: 520, preserveAspectRatio: 'xMidYMid slice' }),
    sv('rect', { x: 0, y: 0, width: 360, height: 520, class: 'mveil' }),
  );
  // the roads
  svg.append(line('hamlet', 's0', 'mroad'), line('s0', 's1', 'mroad'), line('s1', 's2', 'mroad'), line('s2', 's3', 'mroad'));
  for (const k of STAGE_ORDER) if (MAP_AT[k]) svg.append(line('s' + STAGES[k].after, k, 'mside'));
  // the road taken this year, bold, and the ways ahead at a fork, glowing
  for (let i = 1; i < route.length; i++) if (MAP_AT[route[i - 1]] && MAP_AT[route[i]]) svg.append(line(route[i - 1], route[i], 'mtaken'));
  for (const f of forkIds) if (MAP_AT[here] && MAP_AT[f]) svg.append(line(here, f, 'mforkway'));
  // the hamlet
  const [hx, hy] = MAP_AT.hamlet;
  svg.append(sv('circle', { cx: hx, cy: hy, r: 12, class: 'mhome' }), sv('text', { x: hx + 18, y: hy + 4, class: 'mlabel' }, ['Your hamlet']));
  // the places
  for (const p of places) {
    const [x, y] = MAP_AT[p.id], r = p.kind === 'season' ? 24 : 18;
    const g = sv('g', { class: `mnode ${p.kind}${p.open || p.id === here ? '' : ' shut'}${mapPick === p.id ? ' on' : ''}${p.id === here ? ' here' : ''}${forkIds.includes(p.id) ? ' forkopt' : ''}`, tabindex: '0', role: 'button', 'aria-label': `${p.name}${p.open ? `, ${p.stars} of 3 stars` : ', not open yet'}` });
    const clip = `clip-${p.id}`;
    g.append(sv('clipPath', { id: clip }, [sv('circle', { cx: x, cy: y, r: r - 2 })]));
    g.append(sv('circle', { cx: x, cy: y, r: r + 3, class: 'mring' }));
    if (p.open) g.append(sv('image', { href: `art/${placeArt(p)}.webp`, x: x - r, y: y - r, width: r * 2, height: r * 2, 'clip-path': `url(#${clip})`, preserveAspectRatio: 'xMidYMid slice' }));
    else g.append(sv('text', { x, y: y + 6, class: 'mq' }, ['?']));
    g.append(sv('text', { x, y: y + r + 14, class: 'mname' }, [p.name]));
    if (p.open) g.append(sv('text', { x, y: y + r + 26, class: 'mstars' }, ['★'.repeat(p.stars) + '☆'.repeat(3 - p.stars)]));
    for (const [j, c] of ['heroic', 'iron'].entries()) if (badge(p, c)) g.append(sv('circle', { cx: x + r - 2 + j * 0, cy: y - r + 2 + j * 12, r: 5, class: 'mbadge ' + c }));
    const go = () => { mapPick = p.id; showMap.kept = true; showMap(back, opts); };
    if (g.addEventListener) { g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(); }); }
    svg.append(g);
  }
  const savedYear = !!savedRun();
  const canChallenge = pick.open && pick.stars > 0;
  const play = (c) => { if (pick.kind === 'season') startReplay(pick.i, c); else startStage(pick.id, c); };
  overlay.replaceChildren(dialog({
    cls: 'mappanel', kicker: 'The Far Reach', title: 'The campaign map', close: back,
    body: [el('div', { class: 'tmain' }, [
      el('div', { class: 'mapbox' }, [svg]),
      el('div', { class: 'tcard mapcard' }, [
        el('div', { class: 'tchead' }, [
          pick.open ? el('img', { class: 'oicon mappic', src: `art/${placeArt(pick)}.webp`, alt: '' }) : el('span', { class: 'oicon mappic q', text: '?' }),
          el('div', {}, [el('p', { class: 'kick', text: pick.id === here ? 'You are here' : forkIds.includes(pick.id) ? 'A way ahead' : pick.kind === 'season' ? `Season ${pick.i + 1} of 4` : `Side road after ${pick.after}` }), el('p', { class: 'otitle', text: pick.name })]),
        ]),
        el('p', { class: 'oblurb', text: pick.open ? pick.blurb : pick.kind === 'season' ? 'Reach this season in a year to open it here.' : `Hold ${pick.after} once to open this stage.` }),
        ...(pick.rule && pick.open ? [el('p', { class: 'mrule', text: pick.rule })] : []),
        ...(pick.open ? [el('p', { class: 'mbest' }, [
          el('span', { class: 'mst', text: '★'.repeat(pick.stars) + '☆'.repeat(3 - pick.stars) }),
          el('span', { class: 'mbadges' }, ['heroic', 'iron'].map((c) => el('span', { class: 'mb ' + c + (badge(pick, c) ? ' got' : ''), text: `${CHALLENGES[c].name} ${badge(pick, c) ? '✓' : '·'}` }))),
        ])] : []),
        ...(pick.open ? [el('p', { class: 'small', text: canChallenge ? `Heroic: ${CHALLENGES.heroic.blurb} Iron: ${CHALLENGES.iron.blurb} The first win of each brings 30 renown.` : 'Win stars here once to open the Heroic and Iron challenges.' })] : []),
        ...(pick.open && savedYear && !mid && !opts.fork ? [el('p', { class: 'small warn', text: 'Playing here ends the year you have saved.' })] : []),
      ]),
    ])],
    foot: opts.fork ? [
      el('p', { class: 'small midnote', text: forkIds.includes(pick.id) ? `${pick.name} is one of the ways ahead.` : here === pick.id ? 'You are here.' : 'The glowing places are the ways ahead.' }),
      el('button', { class: 'primary go', text: 'Back to the fork', on: back }),
    ] : mid ? [
      el('p', { class: 'small midnote', text: here === pick.id ? `You are here: wave ${S.wave + 1} of ${waves()}, on ${DIFFS[S.diff] ? DIFFS[S.diff].name : 'Steady'}.` : route.includes(pick.id) ? 'Held earlier this year.' : 'Play a place from the map between years.' }),
      el('div', { class: 'frow' }, [
        el('button', { class: 'ghost', text: 'Hamlet', on: () => { showMap.kept = false; showHamlet(); } }),
        el('button', { class: 'primary go', text: 'Back to the field', on: backToField }),
      ]),
    ] : pick.open ? [
      el('button', { class: 'primary go', text: pick.kind === 'season' ? `Play ${pick.name}` : 'Play this stage', on: () => play() }),
      ...['heroic', 'iron'].map((c) => el('button', { class: 'ghost chal' + (canChallenge ? '' : ' off'), ...(canChallenge ? {} : { disabled: 'true' }), text: CHALLENGES[c].name, on: () => play(c) })),
    ] : [el('button', { class: 'primary', text: 'Back', on: back })],
  }));
  overlay.hidden = false;
}
function startStage(id, challenge) {
  S = newStage(id, { perks: perksNow(), diff: chosenDiff(), hero: challenge === 'iron' ? undefined : HERO, challenge });
  logRunStart();
  store.set(RUN_KEY, null);
  lastSave = '';
  selected = null;
  setPaused(false);
  bgKey = '';
  scene(id, () => { overlay.hidden = true; renderSheet(); persist(); });
}

// ---------- heroes ----------
// Pick the hero in two steps (Eric, 20 Dec): tap a face to look (their theme plays and they speak a
// line), then commit with the button. A new year starts here with nobody chosen, so the player always
// picks. Their numbers and skills are drafts.
let heroPeek = null;
let heroHeard = null; // the hero whose pick line last played, so a second tap on the same face is quiet
function heroSpeak(k) {
  if (heroHeard === k || !voiceOn) { heroHeard = k; return; }
  heroHeard = k;
  const key = VOICED.has(pickKey(k)) ? pickKey(k) : barkKey(k, 'move', 0);
  if (VOICED.has(key)) sound.voice(`voice/${key}.mp3`);
}
// Until the pick line is recorded, the hero says (and shows) their first road line instead.
const heroLine = (k) => (!VOICED.has(pickKey(k)) && BARKS[k] && VOICED.has(barkKey(k, 'move', 0)) ? BARKS[k].move[0] : HERO_PICK[k]);
const heroTheme = (k) => (sound.TRACKS['hero-' + k] ? 'hero-' + k : 'title');
// then: given when a new year waits on the pick; it runs once the hero is committed.
function showHeroes(back, then = null) {
  const fresh = !S.towers.length && !S.wave && !S.season && S.phase === 'prep' && !S.night;
  if (heroPeek === null && !then) heroPeek = HERO;
  const look = heroPeek, lookOpen = look && heroOpen(look);
  const commit = () => {
    if (!lookOpen) return;
    const k = look;
    HERO = k; store.set(HERO_KEY, k); heroPeek = null; heroHeard = null;
    if (!then && fresh && S.mode === 'season') S.hero = makeHero(S, k); // a run that hasn't begun takes the new hero now
    sound.stopVoice();
    // The first time a hero is chosen, their scene plays (Tales replays it).
    scene('meet-' + k, then || back);
  };
  const peek = (k) => { heroPeek = k; showHeroes(back, then); if (heroOpen(k)) heroSpeak(k); };
  const fact = (label, value, max) => el('div', { class: 'hfact' }, [el('span', { class: 'hfl', text: label }), el('span', { class: 'hfbar' }, [el('span', { style: `width:${Math.min(100, (100 * value) / max)}%` })])]);
  // A hero's lasting rank: pips, a bar toward the next, and what the next brings.
  const rankLine = (k) => {
    const r = heroRank(k), xp = heroXp(k), next = HERO_RANKS[r];
    const lo = HERO_RANKS[r - 1].xp, pct = next ? Math.min(100, (100 * (xp - lo)) / (next.xp - lo)) : 100;
    return el('div', { class: 'hrank' }, [
      el('span', { class: 'hrpips', 'aria-label': `${HERO_RANKS[r - 1].name} of ${HERO_RANKS.length}` }, HERO_RANKS.map((_, i) => el('i', { class: i < r ? 'on' : '' }))),
      el('span', { class: 'hrname', text: HERO_RANKS[r - 1].name }),
      el('span', { class: 'hrbar' }, [el('span', { style: `width:${pct}%` })]),
      el('span', { class: 'hrnext', text: next ? `Next, ${next.text.charAt(0).toLowerCase() + next.text.slice(1)}` : 'Fully ranked' }),
    ]);
  };
  const card = (k) => {
    if (!k) {
      return el('div', { class: 'herocard empty' }, [
        el('div', { class: 'hpic hq', text: '?' }),
        el('div', { class: 'hbody' }, [el('p', { class: 'kick', text: 'A new year' }), el('p', { class: 'otitle', text: 'Who walks the road with you?' }), el('p', { class: 'oblurb', text: 'Tap a face to meet them. Nobody is chosen until you say so.' })]),
      ]);
    }
    const d = HEROES[k];
    if (!heroOpen(k)) {
      return el('div', { class: 'herocard locked', 'aria-label': `${d.name}: joins once ${SEASONS[HERO_JOINS[k]].name} is held` }, [
        el('img', { class: 'hpic', src: `art/pt-${k}.webp`, alt: '' }),
        el('div', { class: 'hbody' }, [el('p', { class: 'kick', text: d.title }), el('p', { class: 'otitle', text: d.name }), el('p', { class: 'oblurb', text: `Joins you once ${SEASONS[HERO_JOINS[k]].name} is held.` })]),
      ]);
    }
    return el('div', { class: 'herocard on' }, [
      el('img', { class: 'hpic', src: `art/pt-${k}.webp`, alt: '' }),
      el('div', { class: 'hbody' }, [
        el('p', { class: 'kick', text: d.title }),
        el('p', { class: 'otitle', text: d.name }),
        el('p', { class: 'hsay', text: `“${heroLine(k)}”` }),
        el('p', { class: 'oblurb', text: d.blurb }),
        fact('Life', d.hp, 210), fact('Strength', d.sheet.str, 10), fact('Agility', d.sheet.agi, 10), fact('Lore', d.sheet.lore, 10),
        el('p', { class: 'hskill' }, [el('b', { text: d.skill.name + ': ' }), el('span', { text: d.skill.blurb + '.' })]),
        rankLine(k),
      ]),
      ...(HERO === k && !then ? [el('span', { class: 'hchosen', text: 'Chosen' })] : []),
    ]);
  };
  const name = lookOpen ? heroFirst(look) : '';
  overlay.replaceChildren(dialog({
    cls: 'heropanel fit', kicker: then ? 'Before the year begins' : 'Who stands on the road with you', title: 'Choose your hero', close: back,
    body: [
      // A row of faces to pick from, and the one you're looking at under it: no scrolling, even with six.
      el('div', { class: 'heropick' }, HERO_ORDER.map((k) => {
        const open = heroOpen(k), on = look === k;
        return el('button', { class: 'hpick' + (on ? ' on' : '') + (open ? '' : ' locked'), 'aria-pressed': String(on), 'aria-label': open ? HEROES[k].name : `${HEROES[k].name}: joins once ${SEASONS[HERO_JOINS[k]].name} is held`, on: () => peek(k) }, [
          el('img', { src: `art/pt-${k}.webp`, alt: '' }),
          el('span', { class: 'hpn', text: heroFirst(k) }),
          el('span', { class: 'hpr', text: ['I', 'II', 'III', 'IV', 'V'][heroRank(k) - 1] }),
          ...(open ? [] : [el('span', { class: 'hlock', text: '🔒' })]),
        ]);
      })),
      el('div', { class: 'herocards' }, [card(look)]),
      ...(then ? [] : [el('p', { class: 'small', text: fresh || S.mode !== 'season' ? 'Your choice counts from this run on.' : 'Your choice counts from the next year you begin; this one keeps its hero.' })]),
    ],
    foot: [...(lookOpen && SHEETS[look] ? [el('button', { class: 'ghost sheetbtn', text: 'Character sheet', on: () => showSheet(look, () => showHeroes(back, then)) })] : []), lookOpen
      ? el('button', { class: 'primary go', text: then ? `Begin with ${name}` : (HERO === look ? `Go with ${name}` : `Choose ${name}`), on: commit })
      : el('button', { class: 'primary', disabled: 'true', text: look ? 'Not yet joined' : 'Tap a hero to meet them' })],
  }));
  overlay.hidden = false;
  // The hero you're looking at plays their own theme, where Eric has made one; never over a wave.
  if (S.phase !== 'wave') sound.music(lookOpen ? heroTheme(look) : 'title');
}
// The hero's full sheet from the Heroes of Wellon ledger in the Wellon library: figure, scores, gear, tale.
function showSheet(k, back) {
  const h = SHEETS[k], d = HEROES[k];
  const mod = (v) => { const m = Math.floor((v - 10) / 2); return (m >= 0 ? '+' : '') + m; };
  overlay.replaceChildren(dialog({
    cls: 'sheetpanel fit', kicker: h.title, title: d.name, close: back,
    body: [el('div', { class: 'csheet', 'data-tab': 'sheet' }, [
      el('div', { class: 'cstabs' }, [['sheet', 'Sheet'], ['tale', 'Tale']].map(([t, label]) => el('button', { class: 'cstab' + (t === 'sheet' ? ' on' : ''), text: label, on: (ev) => { const box = ev.currentTarget.closest('.csheet'); box.dataset.tab = t; box.querySelectorAll('.cstabs button').forEach((b) => b.classList.toggle('on', b === ev.currentTarget)); fitSoon(); } }))),
      el('div', { class: 'csfig' }, [el('img', { src: `art/hf-${k}.webp`, alt: '' })]),
      el('div', { class: 'cscol cssheetcol' }, [
        el('p', { class: 'csquote', text: `“${h.quote}”` }),
        el('div', { class: 'csscores' }, ABILITY_NAMES.map(([id, label]) => el('div', { class: 'csscore' }, [el('span', { class: 'csl', text: label }), el('b', { text: String(h.scores[id]) }), el('span', { class: 'csm', text: mod(h.scores[id]) })]))),
        el('dl', { class: 'csfacts' }, h.facts.flatMap(([a, b]) => [el('dt', { text: a }), el('dd', { text: b })])),
        el('p', { class: 'cshead', text: 'Gear' }), el('ul', { class: 'csgear' }, h.gear.map((g) => el('li', { text: g }))),
      ]),
      el('div', { class: 'cscol cstalecol' }, [
        el('p', { class: 'cshead', text: 'Tale' }), ...h.tale.map((t) => el('p', { class: 'cstale', text: t })),
        ...(h.looks ? [el('p', { class: 'cshead', text: 'Looks' }), el('p', { class: 'cstale', text: h.looks })] : []),
        el('dl', { class: 'csfacts', }, h.traits.flatMap(([a, b]) => [el('dt', { text: a }), el('dd', { text: b })])),
      ]),
    ])],
    foot: [el('div', { class: 'frow' }, [el('button', { class: 'primary go', text: 'Back to the heroes', on: back }), el('button', { class: 'ghost', text: 'Wellon library', on: toLibrary })])],
  }));
  overlay.hidden = false;
  fitSoon();
}
// A new year always opens on the hero screen with nobody picked.
// The last hero you chose is shown and speaks, but nobody is committed until you say so.
function beginYear(back) { openHeroes(back, restart); }
// Opening the hero screen from elsewhere: the last-chosen hero is shown and says their line
// (Eric, 20 Dec), even at a new year, where they still have to be chosen again.
function openHeroes(back, then = null) {
  heroPeek = heroChosen() && heroOpen(HERO) ? HERO : null; heroHeard = null;
  showHeroes(back, then);
  if (heroPeek) heroSpeak(heroPeek);
}

// ---------- the growth tree ----------
// Every tower's path in one view: built, upgraded, then one of two masters. Tap a step to read it.
let treePick = null;
// Crowns spent to reach a step of the tree: the build, the upgrade, the master path and its mastery.
function treeTotal(stepOf, p) {
  const steps = p.step <= 1 ? [0, 1].slice(0, p.step + 1) : p.step <= 3 ? [0, 1, p.step] : [0, 1, p.step - 2, p.step];
  return steps.reduce((n, k) => n + stepOf(p.kind, k).cost, 0);
}
function showTree(back) {
  const kinds = Object.keys(TOWERS);
  if (!treePick || !TOWERS[treePick.kind]) treePick = { kind: 'watch', step: 0 };
  const stepOf = (kind, step) => {
    const d = TOWERS[kind];
    if (step === 0) return { name: d.name, cost: d.cost, blurb: d.blurb, art: kind, t: { kind, level: 1 }, label: 'Build' };
    if (step === 1) return { name: d.upgrade.name, cost: d.upgrade.cost, blurb: d.upgrade.blurb, art: kind + '2', t: { kind, level: 2 }, label: 'Upgrade' };
    if (step >= 4) {
      const m = d.masters[step - 4];
      return { name: `Mastery: ${m.name}`, cost: Math.round(m.cost * MASTERY.share), blurb: MASTERY.blurb, art: `${kind}3${step === 4 ? 'a' : 'b'}`, t: { kind, level: 4, path: step - 4 }, label: 'Mastery', mastery: true };
    }
    const m = d.masters[step - 2];
    return { name: m.name, cost: Math.round(m.cost * MASTER_COST), blurb: m.blurb, art: `${kind}3${step === 2 ? 'a' : 'b'}`, t: { kind, level: 3, path: step - 2 }, label: `Master, path ${step === 2 ? 'one' : 'two'}` };
  };
  const mnode = (kind, step) => {
    const st = stepOf(kind, step), on = treePick.kind === kind && treePick.step === step;
    return el('button', { class: 'tmast' + (on ? ' on' : ''), 'aria-label': `${st.name}, ${st.cost} crowns`, 'aria-pressed': String(on), on: () => { treePick = { kind, step }; showTree(back); } }, [
      el('img', { class: 'tstar', src: 'art/ui-md-mastery.webp', alt: 'Mastery' }),
      el('span', { class: 'tcost' }, [el('img', { class: 'coin', src: 'art/ic-crown.webp', alt: '' }), el('span', { text: String(st.cost) })]),
    ]);
  };
  const pickKind = (kind) => { if (treePick.kind !== kind) treePick = { kind, step: 0 }; showTree(back); };
  const node = (kind, step) => {
    const st = stepOf(kind, step), on = treePick.kind === kind && treePick.step === step;
    return el('button', { class: 'tnode' + (step > 1 ? ' master' : '') + (on ? ' on' : ''), 'aria-label': `${st.name}, ${st.cost} crowns`, 'aria-pressed': String(on), on: () => { treePick = { kind, step }; showTree(back); } }, [
      el('span', { class: 'tpic' }, [icon(st.art)]),
      el('span', { class: 'tname', text: st.name }),
      el('span', { class: 'tcost' }, [el('img', { class: 'coin', src: 'art/ic-crown.webp', alt: '' }), el('span', { text: String(st.cost) })]),
    ]);
  };
  const col = (kind) => el('div', { class: 'tcol' + (treePick.kind === kind ? ' on' : '') }, [
    el('button', { class: 'tkind', text: TOWERS[kind].name, on: () => pickKind(kind) }),
    node(kind, 0),
    el('span', { class: 'tline' }),
    node(kind, 1),
    el('span', { class: 'tline' }),
    el('span', { class: 'tfork' }),
    el('div', { class: 'tmasters' }, [node(kind, 2), node(kind, 3)]),
    el('div', { class: 'tmasteries' }, [mnode(kind, 4), mnode(kind, 5)]),
  ]);
  const st = stepOf(treePick.kind, treePick.step);
  const before = treePick.step === 0 ? null : stats(treePick.step === 1 ? { kind: treePick.kind, level: 1 } : treePick.step >= 4 ? { kind: treePick.kind, level: 3, path: treePick.step - 4 } : { kind: treePick.kind, level: 2 }, null);
  const how = POSTED[treePick.kind] ? 'Its men hold the nearest road in reach; bosses and fliers pass them.' : PASSIVE[treePick.kind] ? 'Shoots nothing; it helps what is near it.' : AIMED[treePick.kind] ? 'Can be told what to aim at.' : 'Hits everything near it at once.';
  overlay.replaceChildren(dialog({
    cls: 'treepanel', kicker: 'How every tower grows', title: 'The growth tree', close: back,
    body: [
      // On a phone: one tower's tree at a time, picked from this row.
      el('div', { class: 'tchips' }, kinds.map((k) => el('button', { class: 'tchip' + (treePick.kind === k ? ' on' : ''), 'aria-label': TOWERS[k].name, 'aria-pressed': String(treePick.kind === k), on: () => pickKind(k) }, [icon(k)]))),
      el('div', { class: 'tmain' }, [
        el('div', { class: 'tree' }, kinds.map(col)),
        el('div', { class: 'tcard' }, [
          el('div', { class: 'tchead' }, [icon(st.art), el('div', {}, [el('p', { class: 'kick', text: st.label }), el('p', { class: 'otitle', text: st.name })]), el('span', { class: 'price' }, [el('img', { class: 'coin', src: 'art/ic-crown.webp', alt: '' }), el('span', { text: String(st.cost) })])]),
          el('p', { class: 'oblurb', text: `${st.blurb}.${treePick.step === 0 ? ' ' + how : st.mastery ? ' Mastery opens from Ironmonth on, on top of either master.' : treePick.step > 1 ? ` Masters open ${MASTER_FROM ? 'from Goldturn on' : 'any time'}, and the choice is for good.` : ''}` }),
          statBars(treePick.kind, before, stats(st.t, null)),
          // The chosen tower's whole path, to step through without hunting in the trees.
          el('ul', { class: 'tpath' }, [
            ...[0, 1, 2, 3, 4, 5].map((k) => {
              const x = stepOf(treePick.kind, k);
              return el('li', {}, [el('button', { class: treePick.step === k ? 'on' : '', 'aria-pressed': String(treePick.step === k), on: () => { treePick = { kind: treePick.kind, step: k }; showTree(back); } }, [
                el('span', {}, [el('span', { class: 'k', text: ['Build', 'Upgrade', 'Path one', 'Path two', 'Mastery', 'Mastery'][k] }), el('span', { text: x.name.replace(/^Mastery: /, '') })]),
                el('span', { class: 'p' }, [el('img', { class: 'coin', src: 'art/ic-crown.webp', alt: '' }), el('span', { text: String(x.cost) })]),
              ])]);
            }),
            el('li', { class: 'ptotal', text: `To this step in all: ${treeTotal(stepOf, treePick)} crowns` }),
          ]),
        ]),
      ]),
    ],
    foot: [el('button', { class: 'primary', text: 'Done', on: back })],
  }));
  overlay.hidden = false;
}

// ---------- the hamlet's level and talents ----------
function levelBar(cls = '') {
  const L = levelOf(HAM), pts = pointsOf(HAM);
  return el('div', { class: 'hlevel ' + cls }, [
    el('span', { class: 'hbadge' }, [el('b', { text: String(L.lv) })]),
    el('div', { class: 'hlbody' }, [
      el('p', { class: 'hltext', text: cls === 'mini' ? (L.lv >= MAX_LEVEL ? `Level ${L.lv}, the highest` : `Level ${L.lv} · ${L.into}/${L.need} renown`) : L.lv >= MAX_LEVEL ? `Hamlet level ${L.lv}, the highest` : `Hamlet level ${L.lv} · ${L.into} of ${L.need} renown to the next` }),
      el('span', { class: 'hlbar' }, [el('span', { style: `width:${L.need ? (100 * L.into) / L.need : 100}%` })]),
    ]),
    ...(pts > 0 && cls !== 'mini' ? [el('span', { class: 'hpts', text: `${pts} to spend` })] : []),
  ]);
}
let talPick = null;
function showTalents(back = showHamlet) {
  if (!talPick || !TALENTS[talPick]) talPick = Object.keys(TALENTS).find((k) => canLearn(HAM, k)) || 'sharp';
  const pts = pointsOf(HAM);
  const rank = (k) => (HAM.talents || {})[k] || 0;
  const above = (k) => Object.keys(TALENTS).find((j) => TALENTS[j].branch === TALENTS[k].branch && TALENTS[j].tier === TALENTS[k].tier - 1);
  const open = (k) => TALENTS[k].tier === 0 || rank(above(k)) > 0;
  // One branch at a time, as a ladder of big rows with their effects in words, under a row of branch
  // tabs (Eric, 20 Dec: less cramped, and room for more): a new branch is one more tab.
  const branch = TALENTS[talPick].branch;
  const ofBranch = (id) => Object.keys(TALENTS).filter((k) => TALENTS[k].branch === id);
  const node = (k) => {
    const t = TALENTS[k], r = rank(k);
    const shut = !(open(k) && !(forkOf(k) && rank(forkOf(k))));
    const cls = ['tl', t.special ? 'special' : '', r ? 'have' : '', r >= t.max ? 'full' : '', shut ? 'shut' : '', canLearn(HAM, k) ? 'can' : '', talPick === k ? 'on' : ''].filter(Boolean).join(' ');
    return el('button', { class: cls, 'aria-label': `${t.name}, ${r} of ${t.max}`, 'aria-pressed': String(talPick === k), on: () => { talPick = k; showTalents(back); } }, [
      el('span', { class: 'tlpic' }, [el('img', { src: `art/${t.icon}.webp`, alt: '' })]),
      el('span', { class: 'tltext' }, [
        el('span', { class: 'tlname', text: t.name }),
        el('span', { class: 'tleff', text: cap1(t.blurb(Math.max(1, r))) }),
        el('span', { class: 'talpips' }, Array.from({ length: t.max }, (_, i) => el('i', { class: i < r ? 'f' : '' }))),
      ]),
    ]);
  };
  const tiers = [...new Set(ofBranch(branch).map((k) => TALENTS[k].tier))].sort((x, y) => x - y);
  const ladder = el('div', { class: 'tladder' }, tiers.map((tier) => {
    const row = ofBranch(branch).filter((k) => TALENTS[k].tier === tier);
    const lit = row.some((k) => rank(k));
    return el('div', { class: 'trung' + (row.length > 1 ? ' fork' : '') + (lit ? ' lit' : '') }, row.length > 1
      ? [el('p', { class: 'tforkhead', text: 'Pick one' }), el('div', { class: 'tforkpair' }, [node(row[0]), el('span', { class: 'tor', text: 'or' }), node(row[1])])]
      : [node(row[0])]);
  }));
  const tabs = el('div', { class: 'ttabs', role: 'tablist' }, BRANCHES.map((b) => {
    const ks = ofBranch(b.id), got = ks.reduce((n, k) => n + rank(k), 0), max = ks.reduce((n, k) => n + (forkOf(k) && ks.indexOf(forkOf(k)) < ks.indexOf(k) ? 0 : TALENTS[k].max), 0);
    const can = ks.some((k) => canLearn(HAM, k));
    const first = ks.find((k) => TALENTS[k].tier === 0) || ks[0];
    return el('button', { class: 'ttab' + (b.id === branch ? ' on' : '') + (can ? ' can' : ''), role: 'tab', 'aria-selected': String(b.id === branch), on: () => { talPick = ks.find((k) => canLearn(HAM, k)) || first; showTalents(back); } }, [
      el('img', { src: `art/${TALENTS[first].icon}.webp`, alt: '' }),
      el('span', { class: 'ttn', text: b.name }),
      el('span', { class: 'ttc', text: `${got}/${max}` }),
    ]);
  }));
  const t = TALENTS[talPick], r = rank(talPick), can = canLearn(HAM, talPick);
  const taken = forkOf(talPick) && rank(forkOf(talPick)) > 0;
  const why = can ? '' : r >= t.max ? 'Learned in full.' : taken ? `You chose ${TALENTS[forkOf(talPick)].name} on this fork. Take all back to choose again.` : !open(talPick) ? `Learn ${TALENTS[above(talPick)].name} first.` : 'No points left. Each season you hold brings one, and so does each level of renown.';
  const bInfo = BRANCHES.find((b) => b.id === t.branch);
  overlay.replaceChildren(dialog({
    cls: 'talentpanel v41', kicker: 'The hamlet grows', title: 'Talents', close: back,
    body: [
      levelBar(),
      tabs,
      el('div', { class: 'tmain' }, [
        ladder,
        el('div', { class: 'tcard' }, [
          el('div', { class: 'tchead' }, [el('span', { class: 'tlpic big' + (t.special ? ' special' : '') }, [el('img', { src: `art/${t.icon}.webp`, alt: '' })]), el('div', {}, [el('p', { class: 'kick', text: `${bInfo.name}${t.special ? ' · special' : ''} · ${r} of ${t.max}` }), el('p', { class: 'otitle', text: t.name })])]),
          el('p', { class: 'oblurb', text: r ? `Now: ${t.blurb(r)}.${r < t.max ? ` Next: ${t.blurb(r + 1)}.` : ''}` : `${t.blurb(1)}.` }),
          ...(why ? [el('p', { class: 'ohint', text: why })] : []),
        ]),
      ]),
    ],
    foot: [
      el('button', { class: 'primary' + (can ? ' go' : ' off'), ...(can ? {} : { disabled: 'true' }), text: can ? `Learn ${t.name}` : `${pts} ${pts === 1 ? 'point' : 'points'} to spend`, on: () => { if (learn(HAM, talPick)) { store.set(HAMLET_KEY, HAM); sound.fromEvents([{ type: 'upgrade' }]); showTalents(back); } } }),
      ...(Object.keys(HAM.talents || {}).length ? [el('button', { class: 'quiet', text: 'Take all back', on: () => { unlearnAll(HAM); store.set(HAMLET_KEY, HAM); showTalents(back); } })] : []),
    ],
  }));
  overlay.hidden = false;
}

// Embers drifting up the title painting.
function embers(kind = '') {
  return el('div', { class: 'embers ' + kind, 'aria-hidden': 'true' }, Array.from({ length: 18 }, (_, i) => el('i', { style: `left:${(i * 53) % 100}%;animation-delay:${-((i * 7) % 11)}s;animation-duration:${8 + (i % 5) * 2}s;--dx:${((i % 7) - 3) * 14}px` })));
}

// The title: the painting, the name, and the two choices that start a year (who stands with you,
// and where the road goes) as large framed medallions around a gold Begin. The rest are small round
// buttons along the bottom (Eric, 20 Dec: an inviting game, not a website).
const heroChosen = () => HERO_ORDER.includes(store.get(HERO_KEY));
function showTitle() {
  inRun = false;
  const snap = savedRun();
  const L = levelOf(HAM), pts = pointsOf(HAM);
  const stars = HAM.stars || [0, 0, 0, 0];
  const chosen = heroChosen();
  const medal = (cls, img, kick, name, sub, on, label) => el('button', { class: 'tmedal ' + cls, 'aria-label': label, on }, [
    el('span', { class: 'tmring' }, img ? [el('img', { src: `art/${img.includes('.') ? img : img + '.webp'}`, alt: '' })] : [el('span', { class: 'tmq', text: '?' })]),
    el('span', { class: 'tmkick', text: kick }),
    el('span', { class: 'tmname', text: name }),
    el('span', { class: 'tmsub', text: sub }),
  ]);
  const round = (img, label, on, badge) => el('button', { class: 'tround', 'aria-label': label, on, ...(badge ? { 'data-badge': badge } : {}) }, [
    el('span', { class: 'trpic' }, [el('img', { src: `art/${img.includes('.') ? img : img + '.webp'}`, alt: '' })]),
    el('span', { class: 'trname', text: label }),
  ]);
  const begin = () => {
    if (snap) { carryOn(snap); return; }
    if (!chosen) { beginYear(showTitle); return; } // the first year: meet the heroes first
    restart();
  };
  overlay.replaceChildren(
    embers(),
    el('div', { class: 'titlehead' }, [
      el('p', { class: 'kicker', text: 'A Tale from Wellon' }),
      el('h1', { text: 'Defend the Realm' }),
      el('span', { class: 'rule', 'aria-hidden': 'true' }),
      el('p', { class: 'tagline', text: snap ? `${runLabel(snap)}. The hearth is waiting.` : 'Greenrise has come, and so has the Wither.' }),
    ]),
    el('div', { class: 'tstart' }, [
      el('div', { class: 'tchoices' }, [
        medal('hero' + (chosen ? '' : ' empty'), chosen ? `pt-${HERO}` : '', 'Your hero', chosen ? heroFirst(HERO) : 'Choose a hero', chosen ? 'Tap to change' : 'Tap to meet them', () => openHeroes(showTitle), chosen ? `Your hero: ${HEROES[HERO].name}. Tap to change.` : 'Choose your hero'),
        el('div', { class: 'tcenter' }, [
          el('button', { class: 'primary go tbegin', on: begin }, [
            el('span', { class: 'tbmain', text: snap ? 'Carry on' : 'Begin' }),
            el('span', { class: 'tbsub', text: snap ? runLabel(snap) : `${SEASONS[0].name} · ${DIFFS[chosenDiff()].name}` }),
          ]),
          ...(snap ? [] : [diffRow((k) => { setDiff(S, k); showTitle(); })]),
        ]),
        ...(MODE === 'season' ? [medal('map', 'dtr-map', 'The campaign', 'The Far Reach', `${stars.reduce((a2, b2) => a2 + b2, 0)} of 12 stars`, () => showMap(showTitle), 'Open the campaign map')] : []),
      ]),
    ]),
    el('div', { class: 'trow' }, [
      ...(MODE === 'season' ? [round('ui-md-hamlet', 'Hamlet', showHamlet, pts > 0 ? `${pts}` : `Lv ${L.lv}`)] : []),
      round('ui-md-towers', 'Towers', () => showTree(showTitle)),
      round('ui-md-tales', 'Tales', () => showTales(showTitle)),
      round('ui-md-music', 'Music', () => showJukebox(showTitle)),
      round('ui-md-gear', 'Settings', () => showSettings(showTitle)),
      round('ui-md-ledger', 'Library', toLibrary),
    ]),
    ...(HAM.runs ? [el('p', { class: 'records', text: [...records(HAM).slice(0, 2), `Furthest: ${HAM.best ? `${SEASONS[HAM.best.season].name}${HAM.best.won ? ' held' : `, wave ${HAM.best.wave + 1}`}` : 'none yet'}`].join(' · ') })] : []),
    el('p', { class: 'version', text: `Alpha v${VERSION}` }),
  );
  if (overlay.classList && overlay.classList.toggle) { overlay.classList.toggle('titlescreen', true); overlay.classList.toggle('v42', true); }
  overlay.hidden = false;
  sound.music('title');
}
// Before the title: every picture the game uses is fetched and decoded behind a short loading
// screen, so nothing pops in later (Eric, 21 Dec). The list is the offline list in sw.js. The
// loading screen shows only if loading takes more than a moment, and never holds the game more
// than 12 seconds. After the title, the first songs and the voices follow quietly in the background.
async function bootLoad() {
  // The fonts come first (index.html asks for them before anything else), so every word on the
  // loading screen and the title is drawn in its own letters from the start.
  const fontsIn = (async () => {
    try {
      if (!document.fonts || !document.fonts.load) return;
      await Promise.race([Promise.all(['400 40px Fell', '400 20px Lilita', '700 16px Nunito', '800 16px Nunito'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 1500))]);
    } catch { /* fonts are nice, not needed */ }
  })();
  let list = [];
  try { const t = await (await fetch('sw.js', { cache: 'no-cache' })).text(); list = [...t.matchAll(/'\.\/(art\/[^']+\.(?:webp|svg|png))'/g)].map((m) => m[1]); } catch { await fontsIn; return; }
  if (!list.length) { await fontsIn; return; }
  // The painting goes first too, so the loading screen opens on it rather than on a blank.
  const paint = (typeof matchMedia === 'function' && matchMedia('(max-width: 700px)').matches) ? 'art/title-sm.webp' : 'art/title.webp';
  const sayings = ['Lighting the hearth', 'Mending the palisade', 'Fletching the arrows', 'Mustering the militia', 'Counting the crowns', 'Sending word to the heroes', 'Watching the road'];
  const note = el('p', { class: 'bnote', text: sayings[0] + '…' });
  const pct = el('span', { class: 'bpct', text: '0%' });
  const box = el('div', { id: 'boot' }, [
    el('div', { class: 'bpaint', style: `background-image:url(${paint})` }),
    el('div', { class: 'bshade' }),
    embers(),
    el('div', { class: 'bplate' }, [
      el('p', { class: 'bkick', text: 'A Tale from Wellon' }),
      el('h1', { text: 'Defend the Realm' }),
      el('span', { class: 'brule', 'aria-hidden': 'true' }),
      el('div', { class: 'bbar' }, [el('span', {}, [el('img', { class: 'bflame', src: 'art/fx-flame.webp', alt: '' })])]),
      el('div', { class: 'bfoot' }, [note, pct]),
    ]),
  ]);
  let said = 0;
  const sayTimer = setInterval(() => { said = (said + 1) % sayings.length; note.textContent = sayings[said] + '…'; note.classList.remove('bswap'); void note.offsetWidth; note.classList.add('bswap'); }, 1800);
  await Promise.race([fontsIn, new Promise((r) => setTimeout(r, 400))]);
  await Promise.race([new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = paint; }), new Promise((r) => setTimeout(r, 300))]);
  let shownAt = 0;
  const shown = setTimeout(() => { document.body.append(box); shownAt = Date.now(); }, 120);
  let done = 0;
  const bar = box.querySelector('.bbar span');
  const one = (src) => new Promise((res) => {
    const im = new Image();
    const fin = () => { done++; const v = Math.round((100 * done) / list.length); if (bar) bar.style.width = `${v}%`; pct.textContent = `${v}%`; res(); };
    im.onload = () => { (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(fin); };
    im.onerror = fin;
    im.src = src;
  });
  const queue = [...list];
  const worker = async () => { while (queue.length) await one(queue.shift()); };
  await Promise.race([Promise.all(Array.from({ length: 8 }, worker)), new Promise((r) => setTimeout(r, 12000))]);
  await fontsIn;
  clearTimeout(shown);
  // Once it has appeared, it stays long enough to be seen rather than flashing past.
  if (shownAt) await new Promise((r) => setTimeout(r, Math.max(0, 900 - (Date.now() - shownAt))));
  clearInterval(sayTimer);
  if (box.parentNode) { box.classList.add('out'); setTimeout(() => box.remove(), 450); }
  bgKey = ''; // the ground is drawn again with every picture in hand
  // In the background, one at a time: the calm song, the first wave's song, then every voice line.
  setTimeout(async () => {
    const later = [sound.CALM, ...new Set(Object.values(sound.TRACKS))].slice(0, 3).concat([...VOICED].map((k) => `voice/${k}.mp3`));
    for (const u of later) { try { await fetch(u); } catch { /* offline; it streams when needed */ } }
  }, 3000);
}
const canBoot = typeof window !== 'undefined' && window.location && /^https?:$/.test(window.location.protocol || '') && typeof fetch === 'function' && typeof Image !== 'undefined' && typeof document !== 'undefined' && document.body && typeof document.body.append === 'function';
function firstScreen() {
  const snap = wasLive() ? savedRun() : null;
  if (snap) carryOn(snap); else showTitle();
}
if (canBoot) bootLoad().catch(() => {}).finally(firstScreen); else firstScreen();

// ---------- drawing ----------

// ---------- art ----------
// Reused from Boneyard Harvest through the shared art kit (wellon-art-kit/export/art).
// Towers, foes and bosses are Eric's own sheets (dtr-01 to dtr-03); code draws a foe only until its picture loads.
const ART = {}, SRCBM = {};
for (const n of ['gr-spring', 'gr-ash', 'hs-road', 'hs-plot1', 'hs-pine', 'hs-pine2', 'hs-tree', 'hs-tree2',
  'hs-cottage1', 'hs-cottage2', 'hs-cottage3', 'hs-plaza', 'hs-lm-flame', 'ic-raider', 'ic-r-watchman',
  'tw-watch', 'tw-watch2', 'tw-signal', 'tw-signal2', 'tw-ballista', 'tw-ballista2', 'dtr-hearth', 'dtr-gate',
  'tw-forge', 'tw-forge2', 'tw-cairn', 'tw-cairn2', 'tw-lamp', 'tw-lamp2',
  'tw-watch3a', 'tw-watch3b', 'tw-signal3a', 'tw-signal3b', 'tw-ballista3a', 'tw-ballista3b', 'tw-forge3a', 'tw-forge3b', 'tw-cairn3a', 'tw-cairn3b', 'tw-lamp3a', 'tw-lamp3b', 'tw-garrison', 'tw-garrison2', 'tw-garrison3a', 'tw-garrison3b',
  'ui-ring-gold', 'fg-erwin', 'fg-erwin-act', 'fg-erwin-walk', 'fg-gideon', 'fg-gideon-act', 'fg-simonus', 'fg-simonus-act', 'fg-pike', 'fg-pike-act', 'fg-fox', 'fg-fox-act', 'fg-eryss', 'fg-eryss-act', 'fg-hound', 'fg-mender', 'fg-ironclad',
  'fg-processed', 'fg-soldier', 'fg-deserter', 'fg-auger', 'fg-greatauger', 'fg-golem', 'fg-breck', 'fg-dreid', 'fg-vile', 'fg-militia',
  'pt-breck', 'pt-greatauger', 'pt-dreid', 'pt-vile', 'ic-sk-broadside', 'ui-upmark', 'ui-pennant', 'fx-snow', 'fx-wardring', 'fg-gideon-walk', 'fg-simonus-walk', 'gdx-spring', 'gdx-summer', 'gdx-autumn', 'gdx-winter', 'fx-puff', 'fx-wisp', 'fx-flame', 'fx-sparks', 'fx-fireburst', 'fx-chips', 'fx-feathers', 'fx-ghost', 'fx-tuft', 'fx-tuft-dry', 'fx-pebbles', 'fx-frost', 'fx-stun', 'fx-heal', 'fx-arrow', 'fx-bolt', 'pt-erwin', 'pt-gideon', 'pt-simonus', 'pt-pike', 'pt-fox', 'pt-eryss', 'ic-f-chest', 'ic-crown', 'fx-crow', 'fx-crow-fly', 'fx-strongbox', 'fx-mound', 'fx-burst', 'fx-ward', 'fx-ward-crack', 'fx-loot', 'fx-warcry', 'ui-tapring', 'ui-combo', 'cb-burning', 'cb-marked', 'cb-chant', 'cb-tempered', 'cb-spotters']) {
  if (typeof Image === 'undefined') break;
  const img = new Image();
  img.onload = () => { bgKey = ''; }; // redraw the ground once its pictures arrive
  img.src = `art/${n}.webp`;
  ART[n] = img;
  // The same picture decoded again straight from its file, at full size, for the exact-pixel copies
  // below. Safari on iPhone may keep a picture decoded at a smaller size once it has been drawn
  // small, and every later copy made from it is then soft; a bitmap made from the file never is.
  // Fetched only when a picture is first drawn the exact way (see wantSource), to keep memory low:
  // Safari on iPhone reloads the page when it runs short, as when the phone turns (Eric, 21 Dec).
}
const SRCWANT = new Set();
function wantSource(n) {
  if (SRCWANT.has(n) || typeof fetch !== 'function' || typeof createImageBitmap !== 'function' || !ART[n]) return;
  SRCWANT.add(n);
  fetch(ART[n].src).then((r) => r.blob()).then((b) => createImageBitmap(b)).then((bm) => { SRCBM[n] = bm; bgKey = ''; }).catch(() => {});
}
const ready = (n) => ART[n] && ART[n].complete && ART[n].naturalWidth > 0;
// Pictures much bigger than the size they're drawn at come out soft or grainy, mostly on
// phones (Safari scales in one step). So each picture is halved in steps, once, down to near
// the pixels it fills on this screen, and that smaller copy is what gets drawn.
// Sharp pictures on every screen (Eric's iPhone, 21 Dec): the browser is never asked to shrink a
// picture. Each one is resampled here, once, to the exact device pixels it covers (an area average,
// which keeps detail without the softening Safari adds when it scales), then copied pixel for pixel.
const PREP = new Map(), SRCPX = new Map();
var PREP_READY = true; // resize() runs once before this point, when there is nothing to clear
let prepBudget = 16, blitN = [0, 0]; // exact-pixel draws and ordinary draws in the last frame // new sizes made per frame at most, so a pulsing picture can't stall a frame
function srcPixels(n) {
  let p = SRCPX.get(n);
  if (p) return p;
  const bmp = SRCBM[n];
  if (!bmp) return null; // not decoded from its file yet: drawn the ordinary way meanwhile
  const w = bmp.width, h = bmp.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
  p = { w, h, d: g.getImageData(0, 0, w, h).data };
  SRCPX.set(n, p);
  c.width = c.height = 0;
  // Its pixels are kept; the bitmap itself is let go, so each picture is held once, not twice.
  try { bmp.close && bmp.close(); } catch { /* fine */ }
  SRCBM[n] = true;
  return p;
}
// Weights of source cells covering each destination cell along one axis.
function spans(sn, dn) {
  const r = sn / dn, out = [];
  for (let i = 0; i < dn; i++) {
    const a = i * r, b = a + r, list = [];
    for (let s = Math.floor(a); s < Math.min(sn, Math.ceil(b)); s++) { const wgt = Math.min(b, s + 1) - Math.max(a, s); if (wgt > 0) list.push(s, wgt / r); }
    out.push(list);
  }
  return out;
}
function resampleTo(src, dw, dh) {
  const { w: sw, h: sh, d } = src, xs = spans(sw, dw), ys = spans(sh, dh);
  const mid = new Float32Array(dw * sh * 4); // horizontal pass, premultiplied
  for (let y = 0; y < sh; y++) for (let x = 0; x < dw; x++) {
    const L = xs[x]; let r = 0, g = 0, b = 0, a = 0;
    for (let k = 0; k < L.length; k += 2) { const i = (y * sw + L[k]) * 4, wa = L[k + 1] * d[i + 3]; r += d[i] * wa; g += d[i + 1] * wa; b += d[i + 2] * wa; a += wa; }
    const o = (y * dw + x) * 4; mid[o] = r; mid[o + 1] = g; mid[o + 2] = b; mid[o + 3] = a;
  }
  const out = new ImageData(dw, dh), q = out.data;
  for (let y = 0; y < dh; y++) { const L = ys[y]; for (let x = 0; x < dw; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let k = 0; k < L.length; k += 2) { const i = (L[k] * dw + x) * 4, wt = L[k + 1]; r += mid[i] * wt; g += mid[i + 1] * wt; b += mid[i + 2] * wt; a += mid[i + 3] * wt; }
    const o = (y * dw + x) * 4;
    if (a > 0) { q[o] = r / a; q[o + 1] = g / a; q[o + 2] = b / a; q[o + 3] = a; }
  } }
  return out;
}
function dropPrep(key) {
  const b = PREP.get(key);
  PREP.delete(key);
  try { if (b && b.close) b.close(); } catch { /* fine */ }
}
// When the screen changes size (the phone turns), every exact copy is for the old size: let them all go.
function clearPrep() { for (const k of [...PREP.keys()]) dropPrep(k); }
function prepared(n, dw, dh) {
  const key = n + '@' + dw + 'x' + dh;
  let c = PREP.get(key);
  if (c !== undefined) return c;
  if (!SRCBM[n]) { wantSource(n); return null; }
  if (prepBudget <= 0) return null;
  prepBudget--;
  // The result becomes an ImageBitmap, which the browser keeps ready on the graphics side; a canvas
  // filled from pixel data would be copied up again on every frame. Until it's ready the picture is
  // drawn the ordinary way, and the ground is redrawn once it arrives.
  PREP.set(key, null);
  while (PREP.size > 260) dropPrep(PREP.keys().next().value);
  try {
    const out = resampleTo(srcPixels(n), dw, dh);
    if (typeof createImageBitmap === 'function') {
      createImageBitmap(out).then((bm) => { if (PREP.has(key)) { PREP.set(key, bm); bgKey = ''; } else bm.close && bm.close(); }).catch(() => {});
    } else {
      const cv = document.createElement('canvas'); cv.width = dw; cv.height = dh;
      cv.getContext('2d').putImageData(out, 0, 0); PREP.set(key, cv);
      return cv;
    }
  } catch { /* drawn the ordinary way */ }
  return null;
}
// Draws picture n over the box (x, y, w, h) in the target's current units. Where the box lands on
// the screen without a turn or slant, the picture is made at exactly that many device pixels and
// set on whole pixels; otherwise the browser draws it as usual.
function blit(c, n, x, y, w, h, fx = 1) {
  const img = ART[n];
  const m = c.getTransform && typeof ImageData !== 'undefined' && !(typeof window !== 'undefined' && window.__noblit) ? c.getTransform() : null;
  if (m && Math.abs(m.b) < 1e-6 && Math.abs(m.c) < 1e-6 && (fx === 1 || fx === -1)) {
    const ax = Math.abs(m.a), ay = Math.abs(m.d);
    const dw = Math.max(1, Math.round(w * ax)), dh = Math.max(1, Math.round(h * ay));
    if (dw < img.naturalWidth && dh < img.naturalHeight && dw <= 1024) {
      const bm = prepared(n, dw, dh);
      if (bm) {
        const x0 = m.a * x + m.e, x1 = m.a * (x + w) + m.e, y0 = m.d * y + m.f, y1 = m.d * (y + h) + m.f;
        const L = Math.round(Math.min(x0, x1)), T = Math.round(Math.min(y0, y1));
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
        if (fx === -1) { c.translate(L + dw, T); c.scale(-1, 1); c.drawImage(bm, 0, 0); } else c.drawImage(bm, L, T);
        c.restore();
        blitN[0]++;
        return;
      }
    }
  }
  blitN[1]++;
  const sm = mip(n, img, w * (m ? Math.abs(m.a) : dpr * scale));
  if (fx !== 1) { c.save(); c.translate(x + w / 2, 0); c.scale(fx, 1); c.drawImage(sm, -w / 2, y, w, h); c.restore(); }
  else c.drawImage(sm, x, y, w, h);
}
const MIPS = new Map();
function mip(n, img, px) {
  const nw = img.naturalWidth || img.width;
  if (!nw || px <= 0 || nw < px * 1.6) return img;
  const want = Math.max(16, Math.ceil(px / 16) * 16), key = n + '@' + want;
  let c = MIPS.get(key);
  if (c !== undefined) return c || img;
  try {
    let src = img, w = nw, h = img.naturalHeight || img.height;
    while (w / 2 >= want) {
      const t = document.createElement('canvas'); t.width = Math.round(w / 2); t.height = Math.round(h / 2);
      const g = t.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(src, 0, 0, t.width, t.height); src = t; w = t.width; h = t.height;
    }
    c = src === img ? null : src;
  } catch { c = null; }
  if (MIPS.size > 600) MIPS.clear();
  MIPS.set(key, c);
  return c || img;
}
function sprite(n, x, y, w, flip = false) {
  if (!ready(n)) return false;
  const img0 = ART[n];
  const h = w * img0.naturalHeight / img0.naturalWidth;
  const fx = typeof flip === 'number' ? flip : flip ? -1 : 1;
  blit(ctx, n, x - w / 2, y - h, w, h, fx); // x is the center, y the feet
  return true;
}

// The ground, road, trees and Wither are drawn once into their own screen-sized canvas,
// and again only when the road, the wave or the screen changes. The ground runs past the
// board to every edge of the screen, with the forest closing in beyond the squares.
let bg = null;
let bgKey = '';
const hash = (c, r) => ((c * 73856093) ^ (r * 19349663)) >>> 0;
// The part of the world the screen shows, in world units.
function seenWorld() {
  const a = toWorld(0, 0), b = toWorld(vw, vh);
  return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) };
}
// The road's center line, from off the screen's edge past the gate to the hearth.
function roadPoints() {
  return [[W + 900, cellCenter(...GATE)[1]], ...S.road.map(([c, r]) => cellCenter(c, r))];
}
// The road with its corners rounded, so it bends like a worn track rather than a grid.
function roadPath(target, pts) {
  target.beginPath();
  target.moveTo(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++) target.arcTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 13);
  target.lineTo(...pts[pts.length - 1]);
}
function drawBackground() {
  const want = [S.road.length, S.fork ? S.fork.i + '-' + S.fork.j : '', S.season, S.stage || '', S.wave, S.phase === 'road', vw, vh, dpr, scale, offX, offY, turned, [...S.spots].join(';')].join('|');
  if (want === bgKey && bg) return;
  bgKey = want;
  prepBudget = 1e9; // the ground is drawn once and kept, so every picture on it is made exactly
  bg = bg || document.createElement('canvas');
  bg.width = canvas.width; bg.height = canvas.height;
  const g = bg.getContext('2d');
  g.imageSmoothingQuality = 'high';
  const saved = shakeNow; shakeNow = 0;
  setWorld(g);
  const v = seenWorld();
  const X0 = v.x0 - 20, Y0 = v.y0 - 20, X1 = v.x1 + 20, Y1 = v.y1 + 20;
  const tile = (name, size, target = g) => {
    if (!ready(name)) return false;
    // One pattern fill, not a grid of separate pictures: separate pictures leave a hairline seam
    // where their soft edges meet (Eric saw thin grid lines between towers, 20 Dec).
    // The tile is made at the exact device pixels one tile covers, so the pattern is laid one tile
    // pixel to one screen pixel and the browser never shrinks it.
    const img = ART[name], px = Math.round(size * scale * dpr);
    const src = px < img.naturalWidth ? prepared(name, px, px) || img : img, sw = src === img ? img.naturalWidth : px;
    const pat = target.createPattern(src, 'repeat');
    if (pat && pat.setTransform && typeof DOMMatrix !== 'undefined') {
      pat.setTransform(new DOMMatrix().scale(size / sw));
      target.save(); target.fillStyle = pat; target.fillRect(X0, Y0, X1 - X0, Y1 - Y0); target.restore();
      return true;
    }
    for (let y = Math.floor(Y0 / size) * size; y < Y1; y += size) for (let x = Math.floor(X0 / size) * size; x < X1; x += size) target.drawImage(img, x, y, size + 0.6, size + 0.6);
    return true;
  };
  const fill = (style, target = g) => { target.fillStyle = style; target.fillRect(X0, Y0, X1 - X0, Y1 - Y0); };
  if (!tile('gr-spring', 128)) fill('#4a5a32');
  fill('rgba(30,22,14,0.18)'); // a little darker, so pieces stand out

  // Each season colors the grass: gold in Goldturn, iron gray in Ironmonth, snow in Deepcold.
  const TINT = [null, ['#e8b25a', 0.45], ['#9aa3ad', 0.55], ['#b9c6d6', 0.5]][S.season];
  if (TINT) {
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = TINT[1];
    fill(TINT[0]); g.restore();
  }
  if (S.season === 3) fill('rgba(236,241,246,0.38)');

  // The Wither greys the east side, and creeps further each wave. Past the gate it is all ash.
  const reach = Math.min(200, 70 + S.wave * 25 + S.season * 30);
  if (ready('gr-ash')) {
    const t = document.createElement('canvas');
    t.width = bg.width; t.height = bg.height;
    const tg = t.getContext('2d');
    setWorld(tg);
    tile('gr-ash', 128, tg);
    tg.globalCompositeOperation = 'destination-in';
    const grad = tg.createLinearGradient(W, 0, W - reach - 60, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.95)');
    grad.addColorStop(reach / (reach + 60), 'rgba(0,0,0,0.55)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    fill(grad, tg);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(t, 0, 0); g.restore();
  }

  // At a fork both ways' worn edges go down first and both ways' dirt over them, so one way's
  // shadow never lies across the other where they meet (Eric, 26 Dec).
  if (g.getTransform && g.getTransform() && typeof document !== 'undefined' && document.createElement && roadTilesReady()) {
    drawRoadTiles(g);
    drawRoad(g, roadPoints(), 'tufts', S.fork ? S.fork.alt.pts : null);
    if (S.fork) drawRoad(g, S.fork.alt.pts, 'tufts', roadPoints());
  } else if (S.fork) {
    const main = roadPoints(), alt = S.fork.alt.pts;
    drawRoad(g, main, 'edge'); drawRoad(g, alt, 'edge');
    drawRoad(g, alt, 'top', main); drawRoad(g, main, 'top', alt);
  } else drawRoad(g);

  // Trees on a few squares that hold nothing else, cottages by the hearth, and the forest
  // closing in thick beyond the board's squares.
  const busy = new Set([...S.roadSet, ...S.spots, ...S.extraLeft.map(([c, r]) => key(c, r)), ...(S.season ? [] : SEASON_SPOTS.map(([c, r]) => key(c, r))), key(...HEARTH)]);
  const near = (c, r) => Math.abs(c - HEARTH[0]) + Math.abs(r - HEARTH[1]);
  const trees = ['hs-pine', 'hs-pine2', 'hs-tree', 'hs-tree2'];
  const pieces = [];
  const c0 = Math.floor(X0 / CELL) - 1, c1 = Math.ceil(X1 / CELL) + 1;
  const r0 = Math.floor((Y0 - TOP) / CELL) - 1, r1 = Math.ceil((Y1 - TOP) / CELL) + 1;
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const h = hash(c + 50, r + 50);
    const [x, y] = cellCenter(c, r);
    const onBoard = c >= 0 && c < COLS && r >= 0 && r < ROWS;
    if (onBoard) {
      if (busy.has(key(c, r)) || S.phase === 'road') continue;
      if (near(c, r) <= 2 && h % 2 === 0) pieces.push([`hs-cottage${1 + (h % 3)}`, x, y + 14, 36]);
      else if (h % 5 === 0) pieces.push([trees[h % 4], x + (h % 9) - 4, y + 16, 30]);
      continue;
    }
    // Off the board: keep the road's way out past the gate clear.
    if (Math.abs(r - GATE[1]) <= 0 && c >= COLS) continue;
    const out = Math.max(c < 0 ? -c : c >= COLS ? c - COLS + 1 : 0, r < 0 ? -r : r >= ROWS ? r - ROWS + 1 : 0);
    if (h % 7 < (out > 1 ? 5 : 3)) pieces.push([trees[h % 4], x + (h % 13) - 6, y + 12 + ((h >>> 5) % 9), 28 + (h % 7)]);
    if (out > 1 && (h >>> 3) % 3 === 0) pieces.push([trees[(h >>> 7) % 4], x + ((h >>> 4) % 15) - 7 - 14, y - 4, 26 + (h % 5)]);
  }
  // Nearer the bottom of the screen is nearer the eye, so it's drawn last.
  pieces.sort((a, b) => (turned ? a[1] - b[1] : a[2] - b[2]));
  for (const [n, x, y, w] of pieces) {
    if (!ready(n)) continue;
    const img = ART[n];
    const h = w * img.naturalHeight / img.naturalWidth;
    upright(x, y, () => blit(g, n, x - w / 2, y - h, w, h), g);
  }
  shakeNow = saved;
}

// The road as a worn dirt track: a soft verge, a dark edge, the dirt itself with two wheel
// ruts, a lighter crown, and small stones and grass tufts along its sides.
// A seamless tile of packed earth: soft blotches, fine grit and small pebbles, in the browns of
// Boneyard Harvest's road picture. Made once (512 px), then laid one tile pixel to one screen pixel.
// The painted road ground by season (sheet 12): its grooves lean about 27 degrees up from level.
const GROUND = ['gdx-spring', 'gdx-summer', 'gdx-autumn', 'gdx-winter'], ROAD_W = 22.5;
let dirtTex = null, dirtUrl = '';
// The same dirt as a small picture, for the hamlet's paths.
function dirtURL() {
  if (dirtUrl) return dirtUrl;
  const t = dirtTexture();
  try { dirtUrl = t && t.toDataURL ? t.toDataURL('image/jpeg', 0.85) : 'art/hs-road.webp'; } catch { dirtUrl = 'art/hs-road.webp'; }
  return dirtUrl;
}
function dirtTexture() {
  if (dirtTex !== null) return dirtTex || null;
  dirtTex = false;
  if (typeof document === 'undefined' || !document.createElement) return null;
  const N = 512, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext && cv.getContext('2d');
  if (!g || !g.createImageData) return null;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // value noise that wraps at the tile's edge, so the tiles meet without a seam
  const layer = (cells) => { const v = Array.from({ length: cells * cells }, rnd); return (x, y) => {
    const fx = (x / N) * cells, fy = (y / N) * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const at = (i, j) => v[((j % cells) + cells) % cells * cells + (((i % cells) + cells) % cells)];
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return (at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx) * (1 - sy) + (at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx) * sy;
  }; };
  const big = layer(4), mid = layer(12), fine = layer(48);
  const img = g.createImageData(N, N), d = img && img.data;
  if (!d) return null;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const n = 0.5 * big(x, y) + 0.3 * mid(x, y) + 0.2 * fine(x, y), grit = (rnd() - 0.5) * 22;
    const k = (n - 0.5) * 60 + grit, i = (y * N + x) * 4;
    d[i] = 150 + k; d[i + 1] = 116 + k * 0.92; d[i + 2] = 82 + k * 0.8; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // pebbles: a dark underside, a lit top, some wrapped across the edges
  for (let p = 0; p < 260; p++) {
    const x = rnd() * N, y = rnd() * N, r = 1.2 + rnd() * rnd() * 5, tone = 150 + rnd() * 60;
    for (const [ox, oy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) {
      g.fillStyle = 'rgba(40,28,16,0.45)'; g.beginPath(); g.ellipse(x + ox + 0.6, y + oy + 0.9, r * 1.15, r * 0.8, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = `rgb(${tone},${tone * 0.9 | 0},${tone * 0.76 | 0})`; g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.7, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,245,225,0.35)'; g.beginPath(); g.ellipse(x + ox - r * 0.3, y + oy - r * 0.3, r * 0.45, r * 0.3, 0, 0, Math.PI * 2); g.fill();
    }
  }
  dirtTex = cv;
  return cv;
}
// ---------- painted road tiles (v0.57, Eric 27 Dec: "a good tile based system for all road types and
// connections and joint types including seasons", transparent PNGs laid over the ground) ----------
// Each road square is one tile: a straight, a corner, a T (where a fork leaves or rejoins), a
// crossroads or an end, turned to fit. The art is painted for one way round (straights run left to
// right; a corner joins the right and bottom edges; a T joins left, right and bottom; an end opens to
// the right) and lit from straight above, so it can be turned. Each season has its own set of eight:
// three straights, two corners, a T, a crossroads and an end. Files: art/rd-<set>-<piece>.webp, set gr, gd, ir, dc, or sn-fair, sn-snow, cb-fair, cb-snow.
// Until all eight of a season's pieces are here, the road is drawn as before.
const RT_SEASONS = ['gr', 'gd', 'ir', 'dc'];
const RT_PIECES = ['st1', 'st2', 'st3', 'cn1', 'cn2', 'tj', 'x4', 'end'];
const RT_DIRS = { E: [1, 0], S: [0, 1], W: [-1, 0], N: [0, -1] };
const RT_TURN = ['E', 'S', 'W', 'N']; // a quarter turn clockwise takes each to the next
// v0.57 (Eric, 27 Dec): stone roads for the better roads and cobbles for towns. Each comes in a fair
// set and a snow set (Deepcold). The campaign's places pick their kind (Claude's draft): the towns and
// the castle are cobbled, the bridge, the Holdfast and the old forestman ruins are stone, the rest dirt.
const RT_KIND = { doves: 'cb', saltmere: 'cb', greyveil: 'cb', bridge: 'sn', holdfast: 'sn', ruins: 'sn' };
const rtSeason = () => RT_SEASONS[Math.min(3, Math.max(0, S.season || 0))];
// The sets to try, best first: the place's own kind, then the season's dirt.
function rtSets() {
  const se = rtSeason(), kind = S.stage && RT_KIND[S.stage];
  return kind ? [`${kind}-${se === 'dc' ? 'snow' : 'fair'}`, se] : [se];
}
let rtSet = null; // the set being drawn with
const RT_LOADED = new Set();
function rtWant(n) {
  if (ART[n] || typeof Image === 'undefined') return;
  const img = new Image();
  img.onload = () => { bgKey = ''; };
  img.onerror = () => { img.failed = true; };
  img.src = `art/${n}.webp`;
  ART[n] = img;
}
function roadTilesReady() {
  if (typeof window !== 'undefined' && /[?&]oldroad\b/.test(location.search || '')) return false;
  for (const set of rtSets()) {
    if (RT_LOADED.has(set)) { rtSet = set; return true; }
    let all = true;
    for (const p of RT_PIECES) { const n = `rd-${set}-${p}`; rtWant(n); if (!ready(n)) all = false; }
    if (all) { RT_LOADED.add(set); rtSet = set; return true; }
  }
  return false;
}
// Which sides of each road square lead on: from the road's own order, the fork's far way and the gate.
function roadLinks() {
  const links = new Map();
  const add = (c, r, d) => { const k = key(c, r); if (!links.has(k)) links.set(k, { c, r, d: new Set() }); if (d) links.get(k).d.add(d); };
  const join = (a, b) => {
    const dc = b[0] - a[0], dr = b[1] - a[1];
    const da = Object.keys(RT_DIRS).find((k) => RT_DIRS[k][0] === dc && RT_DIRS[k][1] === dr);
    if (!da) return; // not neighbours
    add(a[0], a[1], da); add(b[0], b[1], RT_TURN[(RT_TURN.indexOf(da) + 2) % 4]);
  };
  const road = S.road;
  if (!road.length) return links;
  add(road[0][0], road[0][1], 'E'); // the road comes in past the gate from the east
  for (let i = 1; i < road.length; i++) join(road[i - 1], road[i]);
  if (road.length === 1) add(road[0][0], road[0][1]);
  if (S.fork) {
    const way = [road[S.fork.i], ...S.fork.cells, road[S.fork.j]];
    for (let i = 1; i < way.length; i++) join(way[i - 1], way[i]);
  }
  return links;
}
// The piece and its quarter turns (clockwise) for a square that leads on to the sides in set d.
function rtPiece(d, c, r) {
  const has = (x) => d.has(x), n = d.size, h = hash(c, r);
  const turnOf = (base) => RT_TURN.indexOf(base);
  if (n >= 4) return { p: 'x4', q: h % 4 };
  if (n === 3) { const miss = RT_TURN.find((x) => !has(x)); return { p: 'tj', q: (RT_TURN.indexOf(miss) + 1) % 4 }; } // the T's open side is N when unturned
  if (n === 2) {
    if ((has('E') && has('W')) || (has('N') && has('S'))) return { p: ['st1', 'st2', 'st3'][h % 3], q: (has('E') ? 0 : 1) + ((h >> 3) & 1) * 2 };
    for (let q = 0; q < 4; q++) if (has(RT_TURN[q]) && has(RT_TURN[(q + 1) % 4])) return { p: h & 4 ? 'cn2' : 'cn1', q }; // E+S turned q times
  }
  const one = [...d][0] || 'E';
  return { p: 'end', q: turnOf(one) };
}
// The mask a tile is cut to, in its own unturned frame: the road's exact line, so the painted edges
// always meet the next tile's at the middle of each side whatever the painting does near its border.
function rtMaskPath(m, p, C) {
  const H = C / 2;
  m.beginPath();
  if (p === 'cn1' || p === 'cn2') { m.moveTo(C + 2, H); m.lineTo(C, H); m.arc(C, C, H, -Math.PI / 2, -Math.PI, true); m.lineTo(H, C + 2); return; }
  if (p === 'end') { m.moveTo(C + 2, H); m.lineTo(H, H); return; }
  m.moveTo(-2, H); m.lineTo(C + 2, H); // straights, T and crossroads run across
  if (p === 'tj' || p === 'x4') { m.moveTo(H, H); m.lineTo(H, C + 2); }
  if (p === 'x4') { m.moveTo(H, H); m.lineTo(H, -2); }
}
const RT_CUT = new Map();
// One road square as it will sit on the screen, made at its exact device pixels: the painted tile,
// turned, then cut to the road's shape with a soft edge.
function rtTile(n, p, q, flip, L, w, h) {
  const k = `${n}|${q}|${flip}|${L.join(',')}|${w}x${h}`;
  if (RT_CUT.has(k)) return RT_CUT.get(k);
  const img = ART[n];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const m = cv.getContext('2d');
  if (!m) return null;
  const C = CELL;
  const local = () => {
    m.setTransform(L[0], L[1], L[2], L[3], L[4], L[5]);
    m.translate(C / 2, C / 2); m.rotate((q * Math.PI) / 2); if (flip) m.scale(1, -1); m.translate(-C / 2, -C / 2);
  };
  // the cut: three widths of the road's line, soft at the very edge
  local();
  m.lineJoin = 'round'; m.lineCap = p === 'end' ? 'round' : 'butt'; m.strokeStyle = '#fff';
  rtMaskPath(m, p, C);
  for (const [wd, a] of [[0.76, 0.22], [0.7, 0.5], [0.64, 1]]) { m.globalAlpha = a; m.lineWidth = C * wd; m.stroke(); }
  m.globalAlpha = 1;
  // the painting, through the cut
  m.globalCompositeOperation = 'source-in';
  const dw = Math.round(Math.hypot(L[0], L[1]) * C);
  const bm = dw < img.naturalWidth ? prepared(n, dw, dw) : null;
  m.imageSmoothingEnabled = true; m.imageSmoothingQuality = 'high';
  m.drawImage(bm || mip(n, img, dw), 0, 0, C, C);
  m.globalCompositeOperation = 'source-over';
  if (!bm && dw < img.naturalWidth) return cv; // not kept: made again once the exact copy arrives
  RT_CUT.set(k, cv);
  while (RT_CUT.size > 400) RT_CUT.delete(RT_CUT.keys().next().value);
  return cv;
}
function drawRoadTiles(g) {
  const se = rtSet || rtSeason(), M = g.getTransform();
  const cells = [...roadLinks().values()];
  // Past the gate the road runs on off the board, straight, for as far as the screen shows.
  const [gc, gr] = S.road[0] || GATE;
  if (S.road.length) for (let c = gc + 1; c <= gc + 6; c++) cells.push({ c, r: gr, d: new Set(['E', 'W']) });
  for (const { c, r, d } of cells) {
    const { p, q } = rtPiece(d, c, r);
    const n = `rd-${se}-${p}`;
    if (!ready(n)) continue;
    const x = c * CELL, y = TOP + r * CELL;
    // where the square lands in device pixels, snapped to whole pixels so neighbours meet exactly
    const pts = [[x, y], [x + CELL, y], [x, y + CELL], [x + CELL, y + CELL]].map(([u, v]) => [M.a * u + M.c * v + M.e, M.b * u + M.d * v + M.f]);
    const L0 = Math.round(Math.min(...pts.map((t) => t[0]))), T0 = Math.round(Math.min(...pts.map((t) => t[1])));
    const R0 = Math.round(Math.max(...pts.map((t) => t[0]))), B0 = Math.round(Math.max(...pts.map((t) => t[1])));
    const w = R0 - L0, h = B0 - T0;
    if (w < 1 || h < 1 || R0 < -w || L0 > g.canvas.width + w) continue;
    // the square's own frame inside its little canvas
    const ox = M.a * x + M.c * y + M.e - L0, oy = M.b * x + M.d * y + M.f - T0;
    const flip = p.startsWith('st') && (hash(r, c) & 2) ? 1 : 0;
    const tile = rtTile(n, p, q, flip, [M.a, M.b, M.c, M.d, ox, oy], w, h);
    if (!tile) continue;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(tile, L0, T0); g.restore();
  }
}
// Is (x, y) within r of the road through pts?
function nearRoad(x, y, pts, r) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < r) return true;
  }
  return false;
}
// part: 'edge' (the worn earth round it), 'top' (the dirt, tufts and stones), 'tufts' (only the tufts and
// stones, for the painted tiles) or all. avoid: another
// way's points, whose dirt this way's tufts and stones keep off.
function drawRoad(g, pts = roadPoints(), part = 'all', avoid = null) {
  if (pts.length < 2) return;
  const stroke = (w, style, alpha = 1) => {
    g.save(); g.globalAlpha = alpha;
    g.lineCap = 'round'; g.lineJoin = 'round';
    roadPath(g, pts);
    g.lineWidth = w; g.strokeStyle = style; g.stroke();
    g.restore();
  };
  let tile = null;
  if (part !== 'tufts') {
  let dirt = C.road;
  // The dirt is drawn in code at the screen's own pixel size, so it stays sharp at any zoom (Eric,
  // 20 Dec: the old 128-pixel picture was stretched several times over and looked blurry).
  const tex = dirtTexture();
  if (tex && g.createPattern) {
    const pat = g.createPattern(tex, 'repeat');
    if (pat && pat.setTransform && typeof DOMMatrix !== 'undefined') {
      pat.setTransform(new DOMMatrix().scale(1 / (scale * dpr)).rotate(17));
      dirt = pat;
    }
  } else if (ready('hs-road') && g.createPattern) {
    const pat = g.createPattern(ART['hs-road'], 'repeat');
    if (pat && pat.setTransform && typeof DOMMatrix !== 'undefined') {
      pat.setTransform(new DOMMatrix().scale(110 / ART['hs-road'].naturalWidth).rotate(17));
      dirt = pat;
    }
  }
  // Worn earth fading into the grass, then a faint darker lip, then the dirt.
  if (part !== 'top') {
    stroke(32, 'rgba(120,96,62,0.16)');
    stroke(27.5, 'rgba(104,82,52,0.30)');
    stroke(24, 'rgba(48,34,20,0.28)');
  }
  if (part === 'edge') return;
  // Eric's painted ground for the season (sheet 12), its cart grooves turned to run along each straight
  // stretch of road; the corners take the grain of the stretch before them.
  const ground = GROUND[Math.min(3, S.season || 0)];
  tile = ready(ground) && g.createPattern && typeof DOMMatrix !== 'undefined' ? ART[ground] : null;
  if (tile) {
    // Eric's painted road (sheet 12), straightened into a strip whose ruts run its length (kit
    // tools/strip.py), and laid along each straight stretch like boards end to end (Eric, 20 Dec: the
    // square tiles looked stretched). The corners are filled from the same strip.
    // The strip is made at the exact device pixels of the road's width, so it is laid without the
    // browser shrinking it (that's what made the field soft on Eric's iPhone).
    const rh = Math.round(ROAD_W * scale * dpr), rw = Math.round(tile.naturalWidth * rh / tile.naturalHeight);
    const strip = rh < tile.naturalHeight ? prepared(ground, rw, rh) : null;
    const k = ROAD_W / (strip ? rh : tile.naturalHeight);
    const along = (ax, ay, deg, rep) => { const pat = g.createPattern(strip || tile, rep); pat.setTransform(new DOMMatrix().translate(ax, ay).rotate(deg).translate(0, -ROAD_W / 2).scale(k)); return pat; };
    const runs = [];
    for (let i = 1; i < pts.length; i++) {
      const deg = Math.round((Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) * 180) / Math.PI);
      const last = runs[runs.length - 1];
      if (last && last.deg === deg) last.to = i; else runs.push({ from: i - 1, to: i, deg });
    }
    stroke(ROAD_W, runs.length ? along(pts[runs[0].from][0], pts[runs[0].from][1], runs[0].deg + 45, 'repeat') : C.road);
    g.save(); g.lineCap = 'butt';
    for (const r of runs) {
      const [ax, ay] = pts[r.from], [bx, by] = pts[r.to], len = Math.hypot(bx - ax, by - ay);
      if (len < 1) continue;
      const cut = (q) => (q === 0 || q === pts.length - 1 ? 0 : 13) / len; // stop where the corner's curve begins
      const t0 = cut(r.from), t1 = 1 - cut(r.to);
      if (t1 <= t0) continue;
      const pat = along(ax, ay, r.deg, 'repeat-x');
      g.beginPath(); g.moveTo(ax + (bx - ax) * t0, ay + (by - ay) * t0); g.lineTo(ax + (bx - ax) * t1, ay + (by - ay) * t1);
      g.lineWidth = ROAD_W; g.strokeStyle = pat; g.stroke();
      // The ends fade into the corner over a few steps, so a stretch and its corner meet without a
      // hard seam (Eric, 21 Dec).
      const fade = 4 / len;
      for (const [from, dir] of [[t0, -1], [t1, 1]]) {
        if ((dir < 0 && t0 === 0) || (dir > 0 && t1 === 1)) continue;
        for (let k2 = 0; k2 < 3; k2++) {
          const a0 = from + dir * fade * k2, a1 = from + dir * fade * (k2 + 1);
          g.globalAlpha = 0.7 - 0.22 * k2;
          g.beginPath(); g.moveTo(ax + (bx - ax) * a0, ay + (by - ay) * a0); g.lineTo(ax + (bx - ax) * a1, ay + (by - ay) * a1); g.stroke();
        }
        g.globalAlpha = 1;
      }
    }
    g.restore();
    // Packed earth, not pale sand: the whole road warmed and darkened a little, its edges darker
    // still and its middle worn lighter, so it sits down in the grass (Eric, 21 Dec).
    stroke(ROAD_W, 'rgba(92,62,34,0.26)');
    stroke(ROAD_W - 7, 'rgba(255,238,205,0.07)');
    stroke(ROAD_W - 12, 'rgba(255,238,205,0.05)');
  } else {
    stroke(22.5, dirt);
    stroke(22.5, 'rgba(60,42,24,0.10)');
    // Two faint wheel ruts, and a lighter crown down the middle where feet go.
    stroke(13, 'rgba(52,36,20,0.14)');
    stroke(10.5, dirt);
    stroke(6, 'rgba(255,236,205,0.07)');
  }
  }
  // Stones and tufts, placed the same way every time from the road's own squares.
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay);
    if (len > 200) continue; // the long stretch off screen past the gate
    const nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let s = 0; s < len; s += 6) {
      const h = hash(i * 31 + s, 977);
      if (h % 3) continue;
      const side = h & 16 ? 1 : -1;
      const along = s / len, x = ax + (bx - ax) * along, y = ay + (by - ay) * along;
      if (avoid && nearRoad(x + nx * side * 14, y + ny * side * 14, avoid, ROAD_W / 2 + 4)) continue;
      // Eric's painted tufts (sheet 11) at the road's edge, so the edge isn't a ruled line, and now and
      // then a few pebbles; both stand upright whichever way the board lies. Drawn in code only until
      // the pictures load.
      const tuftArt = S.season === 0 ? 'fx-tuft' : S.season < 3 ? 'fx-tuft-dry' : null;
      if ((h >>> 2) % 4) {
        if (h % 2) continue; // half as many as the old drawn ones: each painted tuft is fuller
        const off = side * (15 + (h % 3)), tx = x + nx * off, ty = y + ny * off, w = 6 + ((h >>> 5) % 3); // in the grass beside the road, never on its edge
        if (tuftArt && ready(tuftArt)) { const im = ART[tuftArt], hh = (w * im.naturalHeight) / im.naturalWidth; upright(tx, ty, () => g.drawImage(im, (h & 32 ? tx + w / 2 : tx - w / 2), ty - hh + 2, h & 32 ? -w : w, hh), g); continue; }
        if (S.season === 3) continue;
        g.strokeStyle = S.season ? 'rgba(150,130,70,0.85)' : 'rgba(96,120,58,0.9)';
        g.lineWidth = 1.1; g.lineCap = 'round';
        g.beginPath();
        for (let k = -1; k <= 1; k++) { g.moveTo(tx + k * 1.4, ty + 2); g.lineTo(tx + k * 2.8 + ((h >>> 4) % 3 - 1), ty - 3.2 - (k === 0 ? 1.4 : 0)); }
        g.stroke();
      } else if (!tile) {
        // a small stone, darker below and lit on top (the painted ground has its own)
        const off = side * (3 + ((h >>> 6) % 8)), px = x + nx * off, py = y + ny * off, rr = 0.7 + ((h >>> 9) % 3) * 0.35;
        g.fillStyle = 'rgba(30,22,14,0.55)'; g.beginPath(); g.ellipse(px, py + 0.4, rr * 1.2, rr * 0.8, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(196,180,150,0.75)'; g.beginPath(); g.ellipse(px - 0.2, py - 0.2, rr, rr * 0.65, 0, 0, Math.PI * 2); g.fill();
      } else if ((h >>> 7) % 5 === 0 && ready('fx-pebbles')) {
        const off = side * (12 + (h % 3)), px = x + nx * off, py = y + ny * off, w = 6;
        upright(px, py, () => g.drawImage(ART['fx-pebbles'], px - w / 2, py - w * 0.6, w, w * 0.8), g);
      }
    }
  }
}

const C = {
  ground: '#2b2721', speck: '#3a342c', road: '#4f483e', roadEdge: '#3b352d', roadMid: '#5a5246',
  ring: 'rgba(233,223,200,0.35)', ringSel: '#e9dfc8', bone: '#e9dfc8', boneDark: '#b9ad92',
  pine: '#9a7148', ember: '#e08a3a', emberCore: '#ffd08a', proc: '#8c8f88', procDark: '#5d605a',
  text: '#f4ead6', hp: '#c0563f', hpBack: 'rgba(0,0,0,0.45)', stun: '#7fb2e6', chips: '#7fb2e6',
};

function drawGrid() {
  ctx.strokeStyle = 'rgba(233,223,200,0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 0; c <= COLS; c++) { ctx.moveTo(c * CELL, TOP); ctx.lineTo(c * CELL, TOP + ROWS * CELL); }
  for (let r = 0; r <= ROWS; r++) { ctx.moveTo(0, TOP + r * CELL); ctx.lineTo(W, TOP + r * CELL); }
  ctx.stroke();
}

// Lit squares the road can grow into, and the gate.
function drawRoadChoices(t) {
  if (S.phase !== 'road') return;
  const glow = 0.5 + 0.5 * Math.sin(t * 5);
  for (const [c, r] of nextCells(S)) {
    ctx.fillStyle = `rgba(233,223,200,${0.12 + 0.12 * glow})`;
    ctx.fillRect(c * CELL + 3, TOP + r * CELL + 3, CELL - 6, CELL - 6);
    ctx.strokeStyle = C.ringSel; ctx.lineWidth = 1.5;
    ctx.strokeRect(c * CELL + 3, TOP + r * CELL + 3, CELL - 6, CELL - 6);
  }
}

function drawGate() {
  const [x, y] = cellCenter(...GATE);
  if (sprite('dtr-gate', x + 2, y + 18, 44)) return;
  ctx.fillStyle = C.pine;
  ctx.fillRect(x + 10, y - 20, 5, 40);
  ctx.fillRect(x + 10, y - 20, 14, 4);
  ctx.fillRect(x + 10, y + 16, 14, 4);
}

function drawHearth(t) {
  const [x, y] = cellCenter(...HEARTH);
  const glow = 0.6 + 0.4 * Math.sin(t * 3);
  const g = ctx.createRadialGradient(x, y, 2, x, y, 40);
  g.addColorStop(0, `rgba(255,190,110,${0.55 * glow})`);
  g.addColorStop(1, 'rgba(255,140,60,0)');
  if (ready('dtr-hearth')) {
    sprite('dtr-hearth', x, y + 16, 46);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 40, 0, Math.PI * 2); ctx.fill();
    return;
  }
  sprite('hs-plaza', x, y + 16, 40);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, 40, 0, Math.PI * 2); ctx.fill();
  if (sprite('hs-lm-flame', x, y + 8 + glow, 26 + glow * 3)) return;
  ctx.fillStyle = C.pine;
  ctx.fillRect(x - 16, y - 6, 32, 14);
  ctx.fillStyle = C.ember;
  ctx.beginPath(); ctx.arc(x, y - 4, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.emberCore;
  ctx.beginPath(); ctx.arc(x, y - 5, 4 + glow * 1.5, 0, Math.PI * 2); ctx.fill();
}

// Widths in board units, from each piece's width on the sheet (0.125 units per sheet pixel),
// so a tower and its upgrade keep the scale they were painted at.
const TOWER_W = { 'tw-watch': 37.8, 'tw-watch2': 37.8, 'tw-signal': 36.9, 'tw-signal2': 37.8, 'tw-ballista': 44.9, 'tw-ballista2': 47.6,
  'tw-forge': 43, 'tw-forge2': 45.5, 'tw-cairn': 39, 'tw-cairn2': 43, 'tw-lamp': 30.5, 'tw-lamp2': 31.8,
  // Sheet 4: the master forms (a and b for the two paths) and the garrison, a touch larger.
  'tw-watch3a': 45.0, 'tw-watch3b': 38.8, 'tw-signal3a': 43.8, 'tw-signal3b': 36.7, 'tw-ballista3a': 50.5, 'tw-ballista3b': 51.4, 'tw-forge3a': 52.6, 'tw-forge3b': 50.9, 'tw-cairn3a': 51.6, 'tw-cairn3b': 55.8, 'tw-lamp3a': 34.0, 'tw-lamp3b': 36.5, 'tw-garrison': 43.8, 'tw-garrison2': 51.5, 'tw-garrison3a': 51.5, 'tw-garrison3b': 51.4 };

// A small round badge with an up arrow, beside a tower's shoulder.
function drawUpMark(x, y, ready) {
  // Eric's painted token (sheet 13): full and glowing when affordable, faded when not.
  if (ART['ui-upmark'] && ART['ui-upmark'].complete && ART['ui-upmark'].naturalWidth) { fxArt('ui-upmark', x, y, ready ? 15 : 12, ready ? 1 : 0.45); return; }
  ctx.save();
  ctx.globalAlpha = ready ? 1 : 0.45;
  ctx.fillStyle = ready ? '#e0b44c' : '#4a4238';
  ctx.strokeStyle = ready ? '#6b4b12' : '#2b2520';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = ready ? '#3a2710' : '#cfc3ae';
  ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y + 1); ctx.lineTo(x + 1.5, y + 1); ctx.lineTo(x + 1.5, y + 4);
  ctx.lineTo(x - 1.5, y + 4); ctx.lineTo(x - 1.5, y + 1); ctx.lineTo(x - 4, y + 1); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// A master tower keeps its upgraded picture and flies a small gold pennant from its left shoulder.
function drawPennant(t, w) {
  const x = t.x - w * 0.42, top = t.y - 24, wave = Math.sin(performance.now() / 260 + t.c) * 1.5;
  if (ready('ui-pennant')) { const sway = 1 + 0.06 * Math.sin(performance.now() / 260 + t.c); fxArt('ui-pennant', x + 4, top + 5, 15, 1, 0, sway); return; }
  ctx.strokeStyle = '#3b2a1c'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x, top + 16); ctx.lineTo(x, top - 2); ctx.stroke();
  ctx.fillStyle = t.path ? '#c0563f' : '#e0b44c'; ctx.strokeStyle = t.path ? '#5e2419' : '#7a5a1c'; ctx.lineWidth = 1; // gold for the first path, red for the second
  ctx.beginPath(); ctx.moveTo(x + 1, top - 2); ctx.quadraticCurveTo(x + 6, top + wave, x + 11, top + 2 + wave); ctx.lineTo(x + 1, top + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
}

// The garrison has no painted tower yet: a cottage from the hamlet set with a red banner over it.
function drawGarrison(t, s) {
  const art = t.level > 1 ? 'hs-cottage2' : 'hs-cottage1';
  if (!ready(art)) return false;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(t.x, t.y + 14, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  sprite(art, t.x, t.y + 17, 40 * s);
  const x = t.x - 16, top = t.y - 18, wave = Math.sin(performance.now() / 300 + t.c) * 1.2;
  ctx.strokeStyle = '#3b2a1c'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x, top + 14); ctx.lineTo(x, top - 4); ctx.stroke();
  ctx.fillStyle = '#a8443a'; ctx.strokeStyle = '#5e2419'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x, top - 4); ctx.lineTo(x + 9, top - 3 + wave); ctx.lineTo(x + 9, top + 4 + wave); ctx.lineTo(x, top + 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (t.level > 2) drawPennant(t, 40);
  return true;
}
// Erwin Teluron, drawn in code until his figurine is painted: a tall smith in a leather apron,
// hammer in one hand and the ember glowing in the other. A gold ring under him marks the hero.
function heroWant(h) {
  const held = S.enemies.find((e) => !e.dead && e.heldBy === h && e.held);
  const tg = held || (h.faceAt && S.time - h.faceAt.t < 1.5 ? h.faceAt : null);
  if (tg) { const d = screenX(tg.x, tg.y) - screenX(h.x, h.y); return Math.abs(d) > 2 ? Math.sign(d) : 0; }
  return 0;
}
function drawHero() {
  const h = S.hero;
  if (!h) return;
  const hs = heroStats(h, S);
  if (aiming === 'hero' || (h.hp > 0 && S.time < (h.skillUntil || 0))) {
    ctx.fillStyle = 'rgba(240,180,80,0.07)'; ctx.strokeStyle = 'rgba(240,190,90,0.45)'; ctx.lineWidth = 1.2;
    ctx.setLineDash(aiming === 'hero' ? [5, 5] : []);
    ctx.beginPath(); ctx.arc(h.x, h.y, hs.reach, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
  }
  if (h.hp <= 0) {
    const [hx, hy] = cellCenter(...HEARTH);
    upright(hx, hy, () => {
      ctx.fillStyle = 'rgba(20,14,10,0.7)'; ctx.beginPath(); ctx.arc(hx + 18, hy - 18, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f0c060'; ctx.font = 'bold 9px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.ceil(h.down)), hx + 18, hy - 17.5);
    });
    return;
  }
  const x = h.x, y = h.y + 6;
  if (h.loosed > 0) h.loosed = Math.max(0, h.loosed - 1 / 60);
  const bob = h.walking ? Math.abs(Math.sin(S.time * 10)) * 1.5 : 0;
  const swing = h.swing ? Math.sin(h.swing * 9) : 0;
  const lit = S.time < (h.skillUntil || 0);
  // Stood upright about the hero's own spot on the road, so the feet sit on the road's middle
  // whichever way the board lies (the +6 is a step down the screen, not along the board).
  upright(h.x, h.y, () => {
    ctx.save();
    ctx.translate(x, y - bob);
    // Walking: faces the way it goes. Standing and fighting: faces the foe it strikes (h.face is set in
    // board terms, so it is turned into screen terms when the board lies on its side).
    const fk = facing(h, screenX(h.x, h.y), h.walking ? 0 : heroWant(h));
    ctx.scale(1.2 * fk, 1.2); // a head taller than the militia: he is over six and a half feet
    // the ring at his feet
    ctx.strokeStyle = lit ? 'rgba(255,170,60,0.95)' : 'rgba(240,196,90,0.85)'; ctx.lineWidth = 1.6;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(0, bob, 11, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    drawFigure(h.kind, swing, bob, h);
    ctx.restore();
    if (lit) for (let i = 0; i < 4; i++) {
      const a = S.time * 3 + i * 1.6, r = 12 + 4 * Math.sin(S.time * 7 + i);
      ctx.fillStyle = 'rgba(255,190,80,0.8)'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y - 16 + Math.sin(a) * r * 0.6, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    // life and level
    if (h.hp < hs.maxhp) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 10, y - 44, 20, 3.5);
      ctx.fillStyle = '#e0b44c'; ctx.fillRect(x - 10, y - 44, 20 * h.hp / hs.maxhp, 3.5);
    }
    ctx.fillStyle = '#2a1b12'; ctx.strokeStyle = '#e0b44c'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x + 11, y - 36, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f3dfa6'; ctx.font = 'bold 7px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(hs.lv), x + 11, y - 35.6);
  });
}
// A hero's figure, drawn about the origin (feet at 0, bob): the figurine if its picture has
// loaded, else drawn in code.
const FIG_W = { erwin: 31, gideon: 29, simonus: 29, pike: 30, fox: 31, eryss: 29 };
function drawFigure(kind, swing, bob, h) {
  // The painted figurines (Eric's sheets 6 and 7): the action pose while striking, shooting or
  // using a skill, Erwin's walk while he moves, else the standing pose.
  const acting = (h && (h.loosed > 0 || S.time < (h.skillUntil || 0))) || Math.abs(swing) > 0.35;
  const pose = acting && ready('fg-' + kind + '-act') ? '-act' : h && h.walking && ready('fg-' + kind + '-walk') ? '-walk' : '';
  if (sprite('fg-' + kind + pose, 0, bob + 3, FIG_W[kind] || 30)) return;
  if (kind === 'gideon') { drawGideon(swing, bob, h); return; }
  if (FIGURES[kind]) { FIGURES[kind](swing, bob, h); return; }

      // legs
      ctx.fillStyle = '#3a2a1e'; ctx.fillRect(-4.5, -9, 3.5, 9); ctx.fillRect(1, -9, 3.5, 9);
      // body and apron
      ctx.fillStyle = '#c9a77c'; ctx.beginPath(); ctx.roundRect(-7, -25, 14, 17, 4); ctx.fill();
      ctx.fillStyle = '#5a3a24'; ctx.beginPath(); ctx.roundRect(-5.5, -21, 11, 14, 2); ctx.fill();
      ctx.strokeStyle = '#2c1d12'; ctx.lineWidth = 0.8; ctx.stroke();
      // head, hair and beard
      ctx.fillStyle = '#d8a479'; ctx.beginPath(); ctx.arc(0, -29.5, 4.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a3020'; ctx.beginPath(); ctx.arc(0, -31, 4.9, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4, -29); ctx.quadraticCurveTo(0, -21.5, 4, -29); ctx.fill();
      // ember in the left hand
      const glow = 0.6 + 0.4 * Math.sin(S.time * 5);
      ctx.fillStyle = `rgba(255,150,50,${0.35 * glow})`; ctx.beginPath(); ctx.arc(-9, -15, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.arc(-9, -15, 2.2, 0, Math.PI * 2); ctx.fill();
      // hammer in the right hand
      ctx.save(); ctx.translate(7, -18); ctx.rotate(-0.5 + swing * 0.9);
      ctx.fillStyle = '#6b4a2c'; ctx.fillRect(-1, -13, 2.2, 15);
      ctx.fillStyle = '#9aa2a8'; ctx.fillRect(-4.5, -16, 9, 5);
      ctx.fillStyle = '#5d646a'; ctx.fillRect(-4.5, -12, 9, 1.2);
      ctx.restore();
    }
// Gideon Castell in code until his figurine exists: a lean forestman in a moss-green hooded cloak,
// the oaken longbow in his hand, drawn when he shoots.
function drawGideon(swing, bob, h) {
  ctx.fillStyle = '#3a2e22'; ctx.fillRect(-4, -9, 3, 9); ctx.fillRect(1, -9, 3, 9); // legs
  ctx.fillStyle = '#4f6a3a'; ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(-5, -25); ctx.lineTo(5, -25); ctx.lineTo(7, -6); ctx.closePath(); ctx.fill(); // cloak
  ctx.strokeStyle = '#2c3a20'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.fillStyle = '#7a5a36'; ctx.fillRect(-5, -15, 10, 2); // belt
  ctx.fillStyle = '#d2a07a'; ctx.beginPath(); ctx.arc(0, -28.5, 4.2, 0, Math.PI * 2); ctx.fill(); // face
  ctx.fillStyle = '#3f5530'; ctx.beginPath(); ctx.arc(0, -29.5, 5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); // hood
  const draw = h.loosed > 0 ? 1 : 0.4;
  ctx.strokeStyle = '#8a6236'; ctx.lineWidth = 1.8; // the oaken longbow
  ctx.beginPath(); ctx.arc(8, -17, 11, -Math.PI / 2 - 0.9, Math.PI / 2 + 0.9 - Math.PI, true); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,230,200,.8)'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(8 + Math.cos(-Math.PI / 2 - 0.9) * 11, -17 + Math.sin(-Math.PI / 2 - 0.9) * 11); ctx.lineTo(8 - 4 * draw, -17); ctx.lineTo(8 + Math.cos(Math.PI / 2 + 0.9 - Math.PI) * 11, -17 - Math.sin(Math.PI / 2 + 0.9 - Math.PI) * 11); ctx.stroke();
  if (swing) { ctx.strokeStyle = '#c9d0d4'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(5, -16); ctx.lineTo(13, -26 + swing * 6); ctx.stroke(); } // Thenmore
}
// Simonus, the Fox and Pike in code until their figurines exist, drawn from their Solitary Warden
// portraits: the bard in a brown traveling cloak with a lute; Pike in a wide plumed hat and a red
// coat with a cutlass; the Fox hooded in dark green, a fox mask at the belt.
const FIGURES = {
  simonus(swing, bob, h) {
    ctx.fillStyle = '#3a2e22'; ctx.fillRect(-4, -9, 3, 9); ctx.fillRect(1, -9, 3, 9);
    ctx.fillStyle = '#6a5038'; ctx.beginPath(); ctx.moveTo(-8, -5); ctx.lineTo(-5, -25); ctx.lineTo(5, -25); ctx.lineTo(8, -5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = '#d9b48c'; ctx.beginPath(); ctx.arc(0, -28.5, 4.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e1a18'; ctx.beginPath(); ctx.arc(0, -30, 4.5, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    // the lute across the chest, strummed when the song is up
    const strum = S.time < (h.skillUntil || 0) || h.swing ? Math.sin(S.time * 14) * 0.08 : 0;
    ctx.save(); ctx.translate(-1, -15); ctx.rotate(-0.6 + strum);
    ctx.fillStyle = '#a0682e'; ctx.beginPath(); ctx.ellipse(0, 3, 4.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3a1a'; ctx.beginPath(); ctx.arc(0, 3, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a4a22'; ctx.fillRect(-0.9, -10, 1.8, 9);
    ctx.restore();
    if (HEROES.simonus.song) { // a few notes drifting up
      ctx.fillStyle = 'rgba(255,230,160,0.8)'; ctx.font = 'bold 6px serif'; ctx.textAlign = 'center';
      for (let i = 0; i < 2; i++) { const k = (S.time * 0.6 + i * 0.5) % 1; ctx.globalAlpha = 1 - k; ctx.fillText('♪', 8 + i * 4, -26 - k * 14); }
      ctx.globalAlpha = 1;
    }
  },
  pike(swing, bob, h) {
    ctx.fillStyle = '#2e241c'; ctx.fillRect(-5, -9, 4, 9); ctx.fillRect(1, -9, 4, 9);
    ctx.fillStyle = '#7a2e26'; ctx.beginPath(); ctx.roundRect(-8, -25, 16, 19, 4); ctx.fill();
    ctx.strokeStyle = '#3e1612'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = '#d8c79c'; ctx.fillRect(-2, -24, 4, 8); // shirt
    ctx.fillStyle = '#c8a070'; ctx.beginPath(); ctx.arc(0, -29, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e2d6'; ctx.beginPath(); ctx.moveTo(-3, -28); ctx.quadraticCurveTo(0, -22.5, 3, -28); ctx.fill(); // gray beard
    ctx.fillStyle = '#4a2a2a'; ctx.beginPath(); ctx.ellipse(0, -32.5, 9.5, 2.4, -0.08, 0, Math.PI * 2); ctx.fill(); // the wide hat
    ctx.beginPath(); ctx.ellipse(0, -35, 5, 3.4, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#1c1414'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(3, -36); ctx.quadraticCurveTo(9, -41, 13, -37); ctx.stroke(); // plume
    ctx.save(); ctx.translate(8, -17); ctx.rotate(-0.4 + swing * 1.1); // cutlass
    ctx.strokeStyle = '#c9d0d4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -7, 1, -14); ctx.stroke();
    ctx.fillStyle = '#c9962e'; ctx.fillRect(-2, -1, 4, 2);
    ctx.restore();
  },
  // Eryss, warden of Greyveil: a dark blue gown and gray cloak, silver at the brow, a pale ward-light
  // in one hand.
  eryss(swing, bob, h) {
    ctx.fillStyle = '#2c3550'; ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(-5, -24); ctx.lineTo(5, -24); ctx.lineTo(7, 0); ctx.closePath(); ctx.fill(); // gown
    ctx.fillStyle = '#6f727a'; ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(-6, -25); ctx.lineTo(-2, -25); ctx.lineTo(-4, -2); ctx.closePath(); ctx.fill(); // cloak
    ctx.strokeStyle = '#161b2a'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = '#e0b894'; ctx.beginPath(); ctx.arc(0, -28.5, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2a22'; ctx.beginPath(); ctx.arc(0, -29.5, 4.6, Math.PI * 0.9, Math.PI * 2.1); ctx.fill(); // hair
    ctx.fillRect(-4.6, -29, 2, 7); ctx.fillRect(2.6, -29, 2, 7);
    ctx.strokeStyle = '#d8dde4'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, -29.5, 4.4, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); // silver circlet
    const glow = 0.6 + 0.4 * Math.sin(S.time * 3 + 1);
    ctx.fillStyle = `rgba(190,220,255,${0.35 * glow})`; ctx.beginPath(); ctx.arc(8, -16 - swing * 2, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eef6ff'; ctx.beginPath(); ctx.arc(8, -16 - swing * 2, 2, 0, Math.PI * 2); ctx.fill();
  },
  fox(swing, bob, h) {
    ctx.fillStyle = '#1f2420'; ctx.fillRect(-4, -9, 3, 9); ctx.fillRect(1, -9, 3, 9);
    ctx.fillStyle = '#26332a'; ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(-5, -25); ctx.lineTo(5, -25); ctx.lineTo(6, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#0e1410'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = '#d2a07a'; ctx.beginPath(); ctx.arc(0, -28.5, 4.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c241e'; ctx.beginPath(); ctx.arc(0, -29.5, 5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); // hood
    // the fox mask at the belt
    ctx.fillStyle = '#c4602a'; ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(-3, -19); ctx.lineTo(-1, -16); ctx.lineTo(1, -16); ctx.lineTo(3, -19); ctx.lineTo(4, -14); ctx.lineTo(0, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2e2c8'; ctx.beginPath(); ctx.moveTo(-2, -13); ctx.lineTo(0, -10.5); ctx.lineTo(2, -13); ctx.fill();
    // two knives, quick
    for (const sd of [-1, 1]) {
      ctx.save(); ctx.translate(sd * 7, -16); ctx.rotate(sd * (0.5 + swing * 1.3));
      ctx.strokeStyle = '#d0d6da'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -7); ctx.stroke();
      ctx.restore();
    }
  },
};
function drawPlotHint(x, y, c, r) {
  const t = performance.now() / 1000 + (c * 0.37 + r * 0.61);
  const k = 0.5 + 0.5 * Math.sin(t * 2.6);
  ctx.strokeStyle = `rgba(244,200,96,${0.25 + 0.45 * k})`; ctx.lineWidth = 1.6 + k;
  ctx.beginPath(); ctx.ellipse(x, y + 7, 13 + 3 * k, 6 + 1.5 * k, 0, 0, Math.PI * 2); ctx.stroke();
  const rise = (t * 0.6) % 1; // a spark drifting up from the plot
  ctx.fillStyle = `rgba(255,225,140,${0.8 * (1 - rise)})`;
  ctx.beginPath(); ctx.arc(x + Math.sin(t * 3) * 3, y + 4 - rise * 16, 1.6, 0, Math.PI * 2); ctx.fill();
}
// Eryss's ward on the road: a faint ring round her, and a brighter one where her skill closed it.
function drawWard() {
  const h = S.hero;
  if (h && h.hp > 0 && HEROES[h.kind].ward) {
    ctx.strokeStyle = 'rgba(170,205,250,0.28)'; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.arc(h.x, h.y, HEROES[h.kind].ward.range, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  const z = S.wardZone;
  if (z && S.time < z.until) {
    const k = 0.7 + 0.3 * Math.sin(S.time * 6);
    ctx.fillStyle = `rgba(150,195,250,${0.1 * k})`; ctx.strokeStyle = `rgba(190,220,255,${0.6 * k})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Eric's rune circle (sheet 13), turning slowly inside the ward.
    if (ready('fx-wardring')) { const im = ART['fx-wardring']; ctx.save(); ctx.globalAlpha = 0.85 * k; ctx.translate(z.x, z.y); ctx.rotate(S.time * 0.3); ctx.drawImage(im, -z.r, -z.r, z.r * 2, z.r * 2); ctx.restore(); }
  }
}
// A hero you didn't choose, on the road for a moment: fades in, strikes, says a line, fades out.
function drawCameo() {
  const c = S.cameo;
  if (!c) return;
  const a = Math.min(1, c.t / 0.35, (CAMEO.stay - c.t) / 0.5);
  upright(c.x, c.y, () => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.translate(c.x, c.y + 6);
    // Faces back up the road, toward the foes coming on.
    if (c.want === undefined) { const [bx, by] = pointAt(S, Math.max(0, c.d - 12)); const d = screenX(bx, by) - screenX(c.x, c.y); c.want = Math.abs(d) > 1 ? Math.sign(d) : 1; }
    ctx.scale(1.5 * facing(c, screenX(c.x, c.y), c.want), 1.5);
    // A warm glow under and behind them, so a cameo reads at a glance among the foes.
    const pulse = 0.75 + 0.25 * Math.sin(c.t * 5);
    const gl = ctx.createRadialGradient ? ctx.createRadialGradient(0, -14, 2, 0, -14, 30) : null;
    if (gl) { gl.addColorStop(0, `rgba(255,214,120,${0.45 * pulse})`); gl.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, -14, 30, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = `rgba(240,196,90,${0.95 * pulse})`; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 4.2, 0, 0, Math.PI * 2); ctx.stroke();
    drawFigure(c.kind, c.struck && c.t < CAMEO.strikeAt + 0.4 ? Math.sin(c.t * 12) : 0, 0, { loosed: c.t > CAMEO.strikeAt && c.t < CAMEO.strikeAt + 0.3 ? 1 : 0, skillUntil: 0, swing: 0 });
    ctx.restore();
  });
}
// A hero's spoken line: a small parchment bubble over them, held a moment, then fading.
function drawBark(tx) {
  const h = tx.cameo ? S.cameo : S.hero, ax = h ? h.x : tx.x, ay = h ? h.y : tx.y, x = ax, y = ay - 50;
  const life = tx.life || 1.8, a = Math.min(1, (life - tx.t) / 0.35, tx.t / 0.12);
  upright(ax, ay, () => { // anchored on the speaker, so the bubble sits straight over their head

    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.font = 'bold 9.5px Nunito, sans-serif';
    const mt = ctx.measureText ? ctx.measureText(tx.text) : null;
    const w = ((mt && mt.width) || tx.text.length * 5) + 12, hgt = 15;
    ctx.fillStyle = 'rgba(247,238,215,0.96)'; ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 1;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - w / 2, y - hgt, w, hgt, 7); else ctx.rect(x - w / 2, y - hgt, w, hgt); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 4, y - 0.5); ctx.lineTo(x, y + 5); ctx.lineTo(x + 4, y - 0.5); ctx.fill();
    ctx.fillStyle = '#2b2118'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(tx.text, x, y - hgt / 2 + 0.5);
    ctx.restore();
  });
}
// A cameo's card: the hero's portrait, large, sliding in at the side of the field, with what they
// said and then what they did (Eric, 20 Dec: people love these characters and want to see them).
const cameoEl = document.getElementById('cameocard');
let cameoUntil = -1, cameoOut = false, cameoKind = '';
function showCameoCard(kind, line) {
  if (!cameoEl) return;
  const d = HEROES[kind];
  cameoEl.replaceChildren(
    el('div', { class: 'ccpic' }, [el('img', { src: `art/pt-${kind}.webp`, alt: '' })]),
    el('div', { class: 'ccbody' }, [
      el('p', { class: 'cckick', text: 'Here to help' }),
      el('p', { class: 'ccname', text: d.name }),
      el('p', { class: 'ccsay', text: `“${line}”` }),
      el('p', { class: 'ccdeed', text: `${d.skill.name}…` }),
    ]),
  );
  cameoKind = kind; cameoOut = false;
  cameoEl.className = 'in ' + kind;
  cameoEl.hidden = false;
  cameoUntil = S.time + CAMEO.stay + 1.2;
}
function cameoDeed(e) {
  if (!cameoEl || cameoEl.hidden) return;
  const d = cameoEl.querySelector && cameoEl.querySelector('.ccdeed');
  if (!d) return;
  const what = e.stun && e.slow ? ', stunned and slowed the rest' : e.stun ? ', stunned the rest' : e.slow ? ', slowed the rest' : '';
  d.textContent = !e.hits ? `${HEROES[e.kind].skill.name}: the road was clear.`
    : `${HEROES[e.kind].skill.name}: struck ${e.hits} ${e.hits === 1 ? 'foe' : 'foes'}${e.felled ? `, felled ${e.felled}` : ''}${e.felled < e.hits ? what : ''}.`;
  cameoEl.className = 'in struck ' + cameoKind;
}
function tickCameoCard() {
  if (!cameoEl || cameoEl.hidden) return;
  const left = cameoUntil - S.time;
  if (left <= 0 || S.phase !== 'wave') { cameoEl.hidden = true; cameoEl.className = ''; return; }
  if (left < 0.6 && !cameoOut) { cameoOut = true; cameoEl.className = 'out ' + cameoKind; }
}
// Heroes speak now and then: when moved, on their skill, when they fall. Not every move, so it stays fresh.
const barkTurn = {};
let lastBark = -99;
const midTried = {}; // the halfway scenes already offered this session
const laterBarks = []; // lines that wait a beat: a hero's answer to a cameo, a word as a boss arrives
function barkFrom(events) {
  for (const e of events) {
    if (e.type === 'cameostrike') cameoDeed(e);
    if (e.type === 'cameo' && S.cameo && CAMEOS[e.kind]) {
      const lines = CAMEOS[e.kind], i = (barkTurn['cameo' + e.kind] = ((barkTurn['cameo' + e.kind] ?? -1) + 1) % lines.length);
      // The cameo's words go on their card at the side, with a big portrait, not in a small bubble.
      showCameoCard(e.kind, lines[i]);
      S.fx.push({ type: 'arrive', x: S.cameo.x, y: S.cameo.y, t: 0, life: 1.1 });
      // No theme for a cameo: Eric found it broke into the wave music (20 Dec). Hero themes play on
      // the hero screen, in their own scenes, and on the season's end card instead.
      const key = cameoKey(e.kind, i);
      if (voiceOn && VOICED.has(key)) { sound.stopVoice(); sound.voice(`voice/${key}.mp3`); } // a cameo's line always plays: it cuts off a passing remark rather than being skipped
      // The hero you chose answers, a beat later.
      const h0 = S.hero, R = h0 && CAMEO_REPLIES[h0.kind];
      if (R && !h0.down) {
        const own = R[e.kind];
        const j = own ? 0 : (barkTurn['reply' + h0.kind] = ((barkTurn['reply' + h0.kind] ?? -1) + 1) % R.any.length);
        laterBarks.push({ at: S.time + 2.5, text: own || R.any[j], key: replyKey(h0.kind, e.kind, j) });
      }
    }
    if (e.type === 'bossenter' && S.hero && !S.hero.down && S.boss && BOSS_LINES[S.hero.kind]) {
      const L = BOSS_LINES[S.hero.kind];
      laterBarks.push({ at: S.time + 3.2, text: L[S.boss.type] || L.any, key: bossLineKey(S.hero.kind, S.boss.type) });
    }
  }
  const h = S.hero;
  if (!h) return;
  for (let k = laterBarks.length - 1; k >= 0; k--) {
    const b = laterBarks[k];
    if (S.time < b.at) continue;
    laterBarks.splice(k, 1);
    if (h.down || S.phase !== 'wave') continue;
    lastBark = S.time;
    S.texts = S.texts.filter((t) => !t.bark);
    S.texts.push({ x: h.x, y: h.y, text: b.text, t: 0, life: 2.4, bark: true });
    if (voiceOn && VOICED.has(b.key) && !sound.speaking()) sound.voice(`voice/${b.key}.mp3`);
  }
  for (const e of events) {
    if (e.cameo) continue;
    const when = e.type === 'heromove' ? 'move' : e.type === 'heroskill' ? 'skill' : e.type === 'herodown' ? 'down' : null;
    if (!when || !BARKS[h.kind]) continue;
    if (when === 'move' && (S.time - lastBark < 8 || Math.random() < 0.4)) continue;
    const lines = BARKS[h.kind][when], i = (barkTurn[h.kind + when] = ((barkTurn[h.kind + when] ?? -1) + 1) % lines.length);
    lastBark = S.time;
    S.texts = S.texts.filter((t) => !t.bark);
    S.texts.push({ x: h.x, y: h.y, text: lines[i], t: 0, life: 1.9, bark: true });
    const key = barkKey(h.kind, when, i);
    if (voiceOn && VOICED.has(key) && !sound.speaking()) sound.voice(`voice/${key}.mp3`);
  }
}
// Its men, standing on the road at their post: side by side, facing the gate.
function drawMen() {
  for (const t of S.towers) {
    if (!POSTED[t.kind]) continue;
    if (aiming === 'rally' && rallyTower === t) { // where the men may go
      const rr = stats(t, S).range, pulse = 0.55 + 0.3 * Math.sin(performance.now() / 220);
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = `rgba(240,200,110,${pulse})`; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(t.x, t.y, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(240,200,110,0.07)'; ctx.fill(); ctx.restore();
    }
    const post = S.phase === 'wave' ? t.post : postOf(S, t);
    if (post === null || post === undefined) continue;
    const [px, py] = pointAt(S, post);
    const d = stats(t, S);
    const men = t.men || Array.from({ length: d.men }, () => ({ hp: d.mhp }));
    const [ax, ay] = pointAt(S, Math.max(0, post - 6));
    const flip = ax > px; // face the way the foes come from
    men.forEach((m, i) => {
      if (m.hp <= 0) return;
      const off = (i - (men.length - 1) / 2) * 13;
      const x = px + off * 0.7, y = py + 6 + (i % 2 ? -3 : 3);
      upright(x, y, () => {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.ellipse(x, y, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
        if (!sprite('fg-militia', x, y, 22, flip)) { ctx.fillStyle = '#a8443a'; ctx.beginPath(); ctx.arc(x, y - 7, 5, 0, Math.PI * 2); ctx.fill(); }
        if (m.hp < d.mhp) {
          ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 7, y - 30, 14, 3);
          ctx.fillStyle = '#7fbf6a'; ctx.fillRect(x - 7, y - 30, 14 * m.hp / d.mhp, 3);
        }
      });
    });
  }
}

// Mastery: a gold ring at the tower's foot and a small gold star over it.
function drawMastery(t) {
  const pulse = 0.55 + 0.25 * Math.sin(performance.now() / 400 + t.c);
  ctx.strokeStyle = `rgba(240,196,90,${pulse})`; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(t.x, t.y + 14, 19, 6, 0, 0, Math.PI * 2); ctx.stroke();
  const x = t.x - 14, y = t.y - 24;
  ctx.fillStyle = '#f0c766'; ctx.strokeStyle = '#7a5219'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.4 : 5.5, a = -Math.PI / 2 + (i * Math.PI) / 5; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
// A master tower whose ability is ready, in a wave: a gold spark on its right shoulder, gently pulsing.
function drawAbilityReady(t) {
  const k = 0.75 + 0.25 * Math.sin(performance.now() / 260 + t.r);
  const x = t.x + 14, y = t.y - 22;
  ctx.fillStyle = `rgba(255,214,120,${0.35 * k})`;
  ctx.beginPath(); ctx.arc(x, y, 8 * k, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.strokeStyle = '#7a3d0a'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const r = i % 2 ? 1.8 : 5, a = (i * Math.PI) / 4; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
function drawTower(t) {
  const p = t.pop;
  const s = p < 1 ? 1 + Math.sin(p * Math.PI) * 0.25 - (1 - p) * 0.6 : 1; // settles with a little weight
  // Pieces from Eric's first sheet (wellon-art-kit sheets/dtr-01-towers.png), drawn at one shared scale.
  // The master forms have their own pictures; until one loads, the upgraded one with a pennant stands in.
  const master = t.level > 2 ? `tw-${t.kind}3${t.path ? 'b' : 'a'}` : null;
  const art = master && ready(master) ? master : 'tw-' + t.kind + (t.level > 1 ? '2' : '');
  if (t.kind === 'garrison' && !ready(art) && drawGarrison(t, s)) return;
  if (ready(art)) {
    const w = TOWER_W[art] * s;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(t.x, t.y + 14, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (t.fired > 0 && t.kind === 'signal') { ctx.globalAlpha = 0.5; sprite(art, t.x, t.y + 17, w * 1.04); ctx.globalAlpha = 1; }
    sprite(art, t.x, t.y + 17 + (t.fired > 0 && t.kind === 'ballista' ? 1 : 0), w);
    if (t.level > 2 && art !== master) drawPennant(t, w);
    if (t.level > 3) drawMastery(t);
    if (abilityReady(S, t)) drawAbilityReady(t);
    return;
  }
  sprite('hs-plot1', t.x, t.y + 15, 38);
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 12, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (t.kind === 'watch') {
    ctx.fillStyle = C.boneDark;
    ctx.fillRect(-12, -10, 24, 22);
    ctx.fillStyle = C.bone;
    ctx.fillRect(-12, -10, 24, 18);
    ctx.fillStyle = C.pine;
    ctx.beginPath(); ctx.moveTo(-15, -10); ctx.lineTo(0, -24); ctx.lineTo(15, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b2721';
    ctx.fillRect(-3, -4, 6, 8);
    if (t.level > 1) { ctx.fillStyle = '#5d605a'; ctx.fillRect(-12, 6, 24, 4); }
  } else if (t.kind === 'ballista') {
    ctx.fillStyle = C.boneDark;
    ctx.fillRect(-11, -2, 22, 14);
    ctx.fillStyle = C.bone;
    ctx.fillRect(-11, -2, 22, 10);
    ctx.strokeStyle = C.pine; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16, -6); ctx.quadraticCurveTo(0, -18 + t.fired * 20, 16, -6); ctx.stroke();
    ctx.strokeStyle = C.bone; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -20); ctx.stroke();
    if (t.level > 1) { ctx.fillStyle = '#5d605a'; ctx.fillRect(-11, 8, 22, 4); }
  } else {
    ctx.fillStyle = C.boneDark;
    ctx.beginPath(); ctx.arc(0, 2, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.bone;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = t.fired > 0 ? C.chips : C.pine;
    ctx.beginPath(); ctx.arc(0, 0, 5 + t.fired * 20, 0, Math.PI * 2); ctx.fill();
    if (t.level > 1) { ctx.strokeStyle = '#5d605a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke(); }
  }
  ctx.restore();
}

const LOOK = {
  processed: { r: 9, body: '#8c8f88', dark: '#5d605a', eyes: '#0b0b0b' }, // gray, black eyes
  deserter: { r: 8, body: '#7a5a3a', dark: '#4e3824', eyes: '#f4ead6', sash: '#a8443a' }, // leather, red sash
  breck: { r: 15, body: '#7d2a26', dark: '#4f1a17', eyes: '#f4ead6', crown: '#e0b04a' }, // crimson, gold
  auger: { r: 8, body: '#8a6a3c', dark: '#5e4524', eyes: '#f0b43c', beak: '#d9b25a', wing: '#6e5330' }, // brown feathers, bird head
  greatauger: { r: 18, body: '#6b4a2a', dark: '#46301a', eyes: '#f0b43c', beak: '#d9b25a', wing: '#4f371f' },
  golem: { r: 11, body: '#8d8a82', dark: '#5f5c55', eyes: '#e8b25a', stone: true }, // rough gray blocks
  dreid: { r: 15, body: '#3b4150', dark: '#22262f', eyes: '#a9d3f2', hood: '#2a2f3a' }, // dark cloak, cold eyes
  vile: { r: 19, body: '#2c3138', dark: '#14171b', eyes: '#d24a3a', helm: '#5b6b78' }, // dark hydrium armor
  hound: { r: 7, body: '#6f716b', dark: '#3e403b', eyes: '#d8e05a', hound: true }, // lean gray, yellow eyes
  mender: { r: 9, body: '#8e978a', dark: '#5c6558', eyes: '#cfe8c0', hood: '#5f6b5a' }, // gray-green hood, pale eyes
  ironclad: { r: 11, body: '#3d4650', dark: '#232a31', eyes: '#d24a3a', helm: '#6a7a88' }, // hydrium plate
  shade: { r: 9, body: '#6c6488', dark: '#3e3854', eyes: '#d9c8ff', hood: '#4a4266' }, // a violet-gray hood, pale eyes (v0.54)
};
// Wither hounds: a low gray body, long head, legs going like a clock wound too tight.
function drawHound(e, t) {
  const L = LOOK.hound, r = L.r;
  const ex = turned ? e.y : e.x;
  if (e.lastX !== undefined && Math.abs(ex - e.lastX) > 0.01) e.face = ex < e.lastX ? -1 : 1;
  e.lastX = ex;
  const face = e.face || 1, run = e.stun > 0 ? 0 : Math.sin(t * 22 + e.bob);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(e.x, e.y + 6, 10, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(e.x, e.y + Math.abs(run) * -1.2); ctx.scale(face, 1);
  ctx.strokeStyle = L.dark; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, 1); ctx.lineTo(-5 - run * 3, 6); ctx.moveTo(5, 1); ctx.lineTo(5 + run * 3, 6); ctx.stroke();
  ctx.fillStyle = e.hit > 0 ? '#f4ead6' : L.body;
  ctx.beginPath(); ctx.ellipse(0, 0, r + 2, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r + 1, -3, 5, 3.2, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = L.dark;
  ctx.beginPath(); ctx.moveTo(r - 1, -6); ctx.lineTo(r + 1, -10); ctx.lineTo(r + 3, -5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-r - 1, -1); ctx.quadraticCurveTo(-r - 6, -6 + run * 2, -r - 8, -4); ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = L.eyes; ctx.beginPath(); ctx.arc(r + 3, -4, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (e.stun > 0) { ctx.strokeStyle = C.stun; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(e.x, e.y, 12, 0, Math.PI * 2); ctx.stroke(); }
  if (barFor(e)) { ctx.fillStyle = C.hpBack; ctx.fillRect(e.x - 9, e.y - 14, 18, 3); ctx.fillStyle = C.hp; ctx.fillRect(e.x - 9, e.y - 14, 18 * Math.max(0, e.hp / e.maxHp), 3); }
}

// Stone golems: a stack of rough blocks with heavy fists, slow on its feet.
function drawGolem(e, t) {
  const L = LOOK.golem;
  const r = L.r;
  const step = Math.sin(t * 5 + e.bob) * (e.stun > 0 ? 0 : 1.2);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(e.x, e.y + r + 2, r * 1.1, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(e.x, e.y);
  const stone = e.hit > 0 ? '#f4ead6' : L.body;
  const block = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); ctx.strokeStyle = L.dark; ctx.lineWidth = 1.2; ctx.strokeRect(x, y, w, h); };
  block(-7, 4 + step, 6, 8, L.dark); block(1, 4 - step, 6, 8, L.dark); // legs
  block(-r, -6, r * 2, 12, stone); // body
  block(-r - 5, -4 + step, 5, 11, stone); block(r, -4 - step, 5, 11, stone); // fists
  block(-6, -16, 12, 10, stone); // head
  ctx.strokeStyle = L.dark; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(0, 0); ctx.lineTo(-2, 5); ctx.stroke(); // a crack
  ctx.fillStyle = L.eyes;
  ctx.fillRect(-4, -12, 2.5, 2); ctx.fillRect(1.5, -12, 2.5, 2);
  if (e.stun > 0) { ctx.strokeStyle = C.stun; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -2, r + 6, 0, Math.PI * 2); ctx.stroke(); }
  if (barFor(e)) { ctx.fillStyle = C.hpBack; ctx.fillRect(-11, -24, 22, 3); ctx.fillStyle = C.hp; ctx.fillRect(-11, -24, 22 * Math.max(0, e.hp / e.maxHp), 3); }
  ctx.restore();
}

// Eric's figurines, one per foe; the Processed come as villagers or as old soldiers.
const FIG = { processed: ['fg-processed', 26], deserter: ['fg-deserter', 26], auger: ['fg-auger', 30], greatauger: ['fg-greatauger', 54],
  golem: ['fg-golem', 32], breck: ['fg-breck', 40], dreid: ['fg-dreid', 46], vile: ['fg-vile', 48],
  hound: ['fg-hound', 30], mender: ['fg-mender', 26], ironclad: ['fg-ironclad', 30] }; // the last three from Eric's sheet 7
// How each kind of foe goes: dust and a pale wisp for the Processed, feathers for Augers,
// stone chips for golems, a wide dark burst for a boss driven off.
const DEATH = { processed: ['#c8c8be', 'wisp'], deserter: ['#a5865e', 'dust'], auger: ['#8a6a3c', 'feathers'], greatauger: ['#6b4a2a', 'feathers'],
  golem: ['#8d8a82', 'stones'], breck: ['#7d2a26', 'boss'], dreid: ['#3b4150', 'boss'], vile: ['#2c3138', 'boss'],
  hound: ['#6f716b', 'dust'], mender: ['#8e978a', 'wisp'], ironclad: ['#3d4650', 'stones'] };
const DEATH_ART = { wisp: 'fx-ghost', dust: 'fx-puff', feathers: 'fx-feathers', stones: 'fx-chips', boss: 'fx-fireburst' };
function drawDeath(f, k) {
  const [col, how] = DEATH[f.kind] || ['#c8c8be', 'dust'];
  const art = DEATH_ART[how];
  if (art && ready(art)) {
    const a = 1 - k;
    if (how === 'wisp') { fxArt('fx-puff', f.x, f.y + 4, 14 + 10 * k, 0.5 * a); fxArt('fx-ghost', f.x, f.y - 8 - 26 * k, 14 + 6 * k, 0.85 * a); }
    else if (how === 'boss') { fxArt('fx-puff', f.x, f.y, 50 + 80 * k, 0.7 * a); fxArt('fx-fireburst', f.x, f.y, 30 + 90 * k, 0.8 * a, k); fxArt('fx-sparks', f.x, f.y - 10, 40 + 80 * k, a); }
    else if (how === 'feathers') fxArt('fx-feathers', f.x, f.y - 4 - 8 * k, 16 + 18 * k, a, k * 0.8);
    else if (how === 'stones') { fxArt('fx-chips', f.x, f.y, 14 + 24 * k, a); fxArt('fx-puff', f.x, f.y + 4, 12 + 14 * k, 0.4 * a); }
    else fxArt('fx-puff', f.x, f.y + 2, 12 + 20 * k, 0.75 * a);
    return;
  }
  const a = 1 - k, seed = (f.x * 7 + f.y * 13) % 6.28;
  ctx.save();
  ctx.globalAlpha = 0.45 * a; ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(f.x, f.y + 6, (f.boss ? 18 : 6) + (f.boss ? 40 : 14) * k, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = a;
  const n = f.boss ? 14 : 7;
  for (let i = 0; i < n; i++) {
    const ang = seed + (i / n) * Math.PI * 2, r = (f.boss ? 50 : 18) * k;
    const x = f.x + Math.cos(ang) * r, y = f.y + Math.sin(ang) * r * 0.6 - (how === 'feathers' ? 6 * k : 0) + (how === 'stones' ? 14 * k * k : 0);
    ctx.fillStyle = col;
    if (how === 'feathers') { ctx.beginPath(); ctx.ellipse(x, y, 4, 1.6, ang + k * 3, 0, Math.PI * 2); ctx.fill(); }
    else if (how === 'stones') ctx.fillRect(x - 2, y - 2, 4, 4);
    else { ctx.beginPath(); ctx.arc(x, y, (f.boss ? 4 : 2.2) * a + 0.5, 0, Math.PI * 2); ctx.fill(); }
  }
  if (how === 'wisp') { // a pale wisp rising: what was taken, let go
    ctx.globalAlpha = 0.6 * a; ctx.fillStyle = '#eef2f4';
    ctx.beginPath(); ctx.ellipse(f.x, f.y - 6 - 26 * k, 3 + 2 * k, 6 + 4 * k, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// A white silhouette of a sprite, made once, for the flash when a foe is struck.
function flashOf(n) {
  const key = n + '#flash';
  if (ART[key]) return key;
  const img = ART[n];
  if (typeof document === 'undefined' || !document.createElement) return n;
  const c = document.createElement('canvas');
  if (!c.getContext) return n;
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d');
  if (!g) return n;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = '#fff6e0'; g.fillRect(0, 0, c.width, c.height);
  c.complete = true; c.naturalWidth = img.naturalWidth; c.naturalHeight = img.naturalHeight;
  ART[key] = c;
  return key;
}

// Which way a piece faces on screen (Eric, 20 Dec: every piece faces the way it moves). The
// pictures face right as painted; a piece moving left is mirrored, and a change of direction turns it
// over about a fifth of a second, squeezing through edge-on like a figurine spun on its base.
// sx is where the piece is across the screen now; want, if given, forces a side (1 right, -1 left).
const NATIVE_LEFT = { dreid: true }; // pictures painted facing left
function facing(o, sx, want = 0, art = '') {
  const now = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
  if (o._fsx !== undefined && Math.abs(sx - o._fsx) > 0.02) o._fwant = sx < o._fsx ? -1 : 1;
  o._fsx = sx;
  if (want) o._fwant = want;
  const goal = o._fwant || 1;
  const dt = Math.min(0.1, Math.max(0, now - (o._ft || now)));
  o._ft = now;
  o._fk = o._fk === undefined ? goal : o._fk + Math.sign(goal - o._fk) * Math.min(Math.abs(goal - o._fk), dt * 10);
  const k = Math.abs(o._fk) < 0.12 ? 0.12 * Math.sign(o._fk || goal) : o._fk;
  return NATIVE_LEFT[art] ? -k : k;
}
// A painted effect (Eric's sheet 11) centred on x, y: w wide, faded by a, turned by rot (radians).
// Returns false until its picture has loaded, so the drawn stand-in can show instead.
function fxArt(n, x, y, w, a = 1, rot = 0, flipX = 1) {
  if (!ready(n) || a <= 0) return false;
  const im = ART[n], h = (w * im.naturalHeight) / im.naturalWidth;
  ctx.save(); ctx.globalAlpha *= Math.min(1, a); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flipX !== 1) ctx.scale(flipX, 1);
  ctx.drawImage(mip(n, im, w * dpr * scale), -w / 2, -h / 2, w, h); ctx.restore();
  return true;
}
const screenX = (x, y) => (turned ? y : x); // across the screen, whichever way the board lies
function figure(e, t) {
  const f = FIG[e.type];
  if (!f) return false;
  const n = e.type === 'processed' && Math.floor(e.bob * 10) % 3 === 1 ? 'fg-soldier' : f[0];
  if (!ready(n)) return false;
  const boss = ENEMIES[e.type].boss, w = f[1];
  const bob = Math.sin(t * (boss ? 4 : e.type === 'golem' ? 3 : 9) + e.bob) * (e.stun > 0 ? 0 : 1.3);
  const lift = e.air > 0 ? (boss ? 18 : 14) : 0;
  const fk = facing(e, screenX(e.x, e.y), 0, e.type);
  const foot = e.y + w * 0.42;
  ctx.fillStyle = lift ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(e.x, foot - 2, w * 0.34, w * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  const squash = e.hit > 0 ? 1 - e.hit * 0.6 : 1; // a little squash when struck
  sprite(n, e.x, foot + bob - lift, w * (2 - squash), fk);
  if (e.hit > 0) { ctx.globalAlpha = Math.min(1, e.hit / 0.12) * 0.75; sprite(flashOf(n), e.x, foot + bob - lift, w * (2 - squash), fk); ctx.globalAlpha = 1; }
  const top = foot - lift - w * 1.15;
  if (e.stun > 0 && ready('fx-stun')) fxArt('fx-stun', e.x, foot - lift - w * 1.2, w * 0.7, 1, S.time * 4);
  if (e.chill && e.chill.time > 0 && ready('fx-frost')) fxArt('fx-frost', e.x + w * 0.3, foot - lift - w * 0.4, w * 0.35, 0.85);
  if (e.stun > 0) { // a thin blue ring at the feet
    ctx.strokeStyle = 'rgba(127,178,230,0.7)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(e.x, foot - 2 - lift, w * 0.36, w * 0.14, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (!boss) {
    if (barFor(e)) { ctx.fillStyle = C.hpBack; ctx.fillRect(e.x - 10, top - 4, 20, 3); ctx.fillStyle = C.hp; ctx.fillRect(e.x - 10, top - 4, 20 * Math.max(0, e.hp / e.maxHp), 3); }
  }
  return true;
}
function drawEnemy(e, t) {
  if (e.under > 0) return; // a burrowed Auger shows only as its mound
  // A Wither shade (v0.54) is a faint shimmer until something sees it, then it shows, ringed in violet.
  if (ENEMIES[e.type].veil && !e._veilDraw) {
    ctx.save();
    ctx.globalAlpha = e.seen ? 0.9 : 0.16 + 0.07 * Math.sin(t * 5 + e.bob);
    e._veilDraw = true;
    try { drawEnemy(e, t); } finally { e._veilDraw = false; ctx.restore(); }
    if (e.seen) { ctx.save(); ctx.strokeStyle = 'rgba(190,150,255,0.85)'; ctx.lineWidth = 1.6; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(e.x, e.y, 14, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    return;
  }
  if (figure(e, t)) return;
  if (e.type === 'deserter' && ready('ic-raider')) {
    const bob = Math.sin(t * 10 + e.bob) * (e.stun > 0 ? 0 : 1.2);
    const fk = facing(e, screenX(e.x, e.y));
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 10, 9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    if (e.hit > 0) ctx.globalAlpha = 0.6;
    sprite('ic-raider', e.x, e.y + 12 + bob, 28, fk);
    ctx.globalAlpha = 1;
    if (e.stun > 0) { ctx.strokeStyle = C.stun; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(e.x, e.y, 13, 0, Math.PI * 2); ctx.stroke(); }
    if (barFor(e)) { ctx.fillStyle = C.hpBack; ctx.fillRect(e.x - 10, e.y - 22, 20, 3); ctx.fillStyle = C.hp; ctx.fillRect(e.x - 10, e.y - 22, 20 * Math.max(0, e.hp / e.maxHp), 3); }
    return;
  }
  if (LOOK[e.type].hound) { drawHound(e, t); return; }
  if (LOOK[e.type].beak) { drawAuger(e, t); return; }
  if (LOOK[e.type].stone) { drawGolem(e, t); return; }
  const L = LOOK[e.type];
  const r = L.r;
  const bob = Math.sin(t * (ENEMIES[e.type].boss ? 4 : 8) + e.bob) * (e.stun > 0 ? 0 : 1.5);
  ctx.save();
  ctx.translate(e.x, e.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, r + 1 - bob, r, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = e.hit > 0 ? '#f4ead6' : L.body;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = L.dark;
  ctx.beginPath(); ctx.arc(0, r / 3, r, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fill();
  if (L.sash) { ctx.strokeStyle = L.sash; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-r + 1, -2); ctx.lineTo(r - 2, 5); ctx.stroke(); }
  if (L.crown) {
    ctx.fillStyle = L.crown;
    ctx.beginPath(); ctx.moveTo(-8, -r + 2); ctx.lineTo(-8, -r - 6); ctx.lineTo(-4, -r - 2); ctx.lineTo(0, -r - 8);
    ctx.lineTo(4, -r - 2); ctx.lineTo(8, -r - 6); ctx.lineTo(8, -r + 2); ctx.closePath(); ctx.fill();
  }
  if (L.hood) { // a deep hood over the head
    ctx.fillStyle = L.hood;
    ctx.beginPath(); ctx.moveTo(-r, 2); ctx.quadraticCurveTo(-r, -r - 8, 0, -r - 10); ctx.quadraticCurveTo(r, -r - 8, r, 2);
    ctx.quadraticCurveTo(0, -r * 0.6, -r, 2); ctx.fill();
  }
  if (L.helm) { // a closed helm with a visor slit, and a faint gleam
    ctx.fillStyle = L.helm;
    ctx.beginPath(); ctx.arc(0, -3, r * 0.75, Math.PI, 0); ctx.lineTo(r * 0.75, 2); ctx.lineTo(-r * 0.75, 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(200,225,240,0.35)';
    ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.55, r * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0b0b0b'; ctx.fillRect(-r * 0.6, -4, r * 1.2, 3);
  }
  ctx.fillStyle = L.eyes;
  const ey = r * 0.33;
  ctx.beginPath(); ctx.arc(-ey, -2, r > 10 ? 2.4 : 1.8, 0, Math.PI * 2); ctx.arc(ey, -2, r > 10 ? 2.4 : 1.8, 0, Math.PI * 2); ctx.fill();
  if (e.stun > 0) {
    ctx.strokeStyle = C.stun; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, r + 3, 0, Math.PI * 2); ctx.stroke();
  }
  if (!ENEMIES[e.type].boss) { // the boss has its own bar at the top
    const w = 20;
    if (barFor(e)) { ctx.fillStyle = C.hpBack; ctx.fillRect(-w / 2, -r - 7, w, 3); ctx.fillStyle = C.hp; ctx.fillRect(-w / 2, -r - 7, w * Math.max(0, e.hp / e.maxHp), 3); }
  }
  ctx.restore();
}

// Augers: bird-headed, wings folded on the road and spread when they take to the air.
function drawAuger(e, t) {
  const L = LOOK[e.type];
  const r = L.r;
  const boss = ENEMIES[e.type].boss;
  const lift = e.air > 0 ? (boss ? 18 : 14) : 0;
  const bob = Math.sin(t * (boss ? 4 : 9) + e.bob) * (e.stun > 0 ? 0 : 1.4);
  const ex = turned ? e.y : e.x;
  if (e.lastX !== undefined && Math.abs(ex - e.lastX) > 0.01) e.face = ex < e.lastX ? -1 : 1;
  e.lastX = ex;
  const face = e.face || -1;
  ctx.fillStyle = lift ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(e.x, e.y + r + 1, r * (lift ? 0.8 : 1), r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(e.x, e.y - lift + bob);
  const flap = lift ? Math.sin(t * 18 + e.bob) * 0.6 : 0;
  ctx.fillStyle = L.wing;
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(side, 1); ctx.rotate(lift ? -0.5 + flap : 0.6);
    ctx.beginPath(); ctx.ellipse(r * 0.7, 0, lift ? r * 1.5 : r * 0.7, r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = e.hit > 0 ? '#f4ead6' : L.body;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = L.dark;
  ctx.beginPath(); ctx.arc(0, r / 3, r, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fill();
  ctx.fillStyle = e.hit > 0 ? '#f4ead6' : L.body;
  ctx.beginPath(); ctx.arc(face * r * 0.35, -r * 0.8, r * 0.58, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = L.beak;
  ctx.beginPath(); ctx.moveTo(face * r * 0.75, -r * 0.98); ctx.lineTo(face * r * 1.55, -r * 0.7); ctx.lineTo(face * r * 0.75, -r * 0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = L.eyes;
  ctx.beginPath(); ctx.arc(face * r * 0.5, -r * 0.9, r > 10 ? 2.4 : 1.7, 0, Math.PI * 2); ctx.fill();
  if (e.stun > 0) { ctx.strokeStyle = C.stun; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, r + 3, 0, Math.PI * 2); ctx.stroke(); }
  if (!boss) {
    if (barFor(e)) { ctx.fillStyle = C.hpBack; ctx.fillRect(-10, -r * 1.6 - 6, 20, 3); ctx.fillStyle = C.hp; ctx.fillRect(-10, -r * 1.6 - 6, 20 * Math.max(0, e.hp / e.maxHp), 3); }
  }
  ctx.restore();
}

// Deepcold: snow drifting down across the field.
function drawSnow(t) {
  // Falls down the screen whichever way the board lies, across the whole screen.
  ctx.save();
  const k = Math.max(1, scale);
  ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
  const sw = vw / k, sh = vh / k, n = Math.round(46 * (sw * sh) / (360 * 640));
  ctx.fillStyle = 'rgba(245,248,252,0.8)';
  const flake = ready('fx-snow');
  for (let i = 0; i < n; i++) {
    const h = hash(i, 7);
    const x = ((h % 1000) / 1000 * sw + Math.sin(t * 0.7 + i) * 12 + t * 8) % sw;
    const y = (((h >>> 9) % 1000) / 1000 * sh + t * (18 + (h % 13))) % sh;
    if (flake && h % 3 === 0) { fxArt('fx-snow', x, y, 5 + (h % 4), 0.85, t * 0.6 + i); continue; }
    ctx.beginPath(); ctx.arc(x, y, 0.8 + (h % 3) * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// The boss's bar: a dark oak plaque with a gold edge, the boss's painted portrait in a gold ring on
// its left, the name in the game's display face, and a bevelled life bar with quarter marks and a pale
// trail that shows the last blows. Drawn in screen pixels in the top band, so it never covers the board.
let bossTrail = { type: null, k: 1 };
function drawBossBar() {
  const b = S.boss;
  if (!b) { bossTrail.type = null; return; }
  const k = Math.max(0, b.hp / b.maxHp);
  if (bossTrail.type !== b.type) bossTrail = { type: b.type, k };
  bossTrail.k = Math.max(k, bossTrail.k - 0.004); // the trail eases down after a hit
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const br = boardRect();
  // On a wide screen it sits above the board; on a phone, full width just above the bottom bar.
  const h = wide ? 48 : 42;
  const sheetTop = sheet && sheet.getBoundingClientRect ? sheet.getBoundingClientRect().top : vh - 60;
  const x = wide ? br.left + 10 : 10;
  const band = (typeof getComputedStyle === 'function' && document.body && parseFloat(getComputedStyle(document.body).getPropertyValue('--bottom-band'))) || 130;
  const y = wide ? Math.max(16, br.top - h - 8) : Math.max(ctlRow.top + ctlRow.height + 8, Math.min(sheetTop || vh - 60, vh - band) - h - 10);
  const bw = wide ? Math.min(br.width - 20, 460) : vw - 20 - 66; // keep clear of the spell column
  const r = h / 2 + 12, cx = x + r - 2, cy = y + h / 2; // the portrait medallion overhangs the plaque
  const px = cx + r + 8; // where the text and bar begin
  const rr = (X, Y, W, H, R) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(X, Y, W, H, R); else ctx.rect(X, Y, W, H); };
  // plaque
  const g = ctx.createLinearGradient ? ctx.createLinearGradient(0, y, 0, y + h) : null;
  if (g) { g.addColorStop(0, 'rgba(58,40,26,0.94)'); g.addColorStop(1, 'rgba(30,20,13,0.94)'); }
  ctx.fillStyle = g || 'rgba(40,28,18,0.92)';
  rr(cx, y, bw - (cx - x), h, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(214,170,84,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; rr(cx + 2.5, y + 2.5, bw - (cx - x) - 5, h - 5, 7); ctx.stroke();
  // kicker and name
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#d9b46a'; ctx.font = '800 9px Nunito, sans-serif';
  if (moveOn(b) && BOSS_MOVES[b.type]) { ctx.fillStyle = `rgba(255,236,170,${0.75 + 0.25 * Math.sin(S.time * 8)})`; ctx.fillText(BOSS_MOVES[b.type].hint.toUpperCase(), px, y + 12); }
  else ctx.fillText((S.night ? 'THE LONG NIGHT · ' : '') + 'BOSS', px, y + 12);
  ctx.fillStyle = '#f6ead0'; ctx.font = (wide ? '17px' : '15px') + ' Lilita, Nunito, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
  ctx.fillText(ENEMIES[b.type].name, px, y + (wide ? 28 : 26));
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  // life bar
  const bx = px, by = y + h - 13, bwid = x + bw - 10 - px, bh = 8;
  ctx.fillStyle = '#1a100a'; rr(bx - 1, by - 1, bwid + 2, bh + 2, 4); ctx.fill();
  ctx.fillStyle = 'rgba(244,226,190,0.55)'; rr(bx, by, bwid * bossTrail.k, bh, 3); ctx.fill();
  const lg = ctx.createLinearGradient ? ctx.createLinearGradient(0, by, 0, by + bh) : null;
  if (lg) { lg.addColorStop(0, '#e98a5a'); lg.addColorStop(0.5, '#c4472e'); lg.addColorStop(1, '#8a2a1a'); }
  ctx.fillStyle = lg || '#c4472e'; rr(bx, by, bwid * k, bh, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(bx + 2, by + 1, Math.max(0, bwid * k - 4), 2); // a little shine
  ctx.fillStyle = 'rgba(26,16,10,0.75)'; for (const q of [0.25, 0.5, 0.75]) ctx.fillRect(bx + bwid * q - 0.5, by, 1, bh);
  ctx.fillStyle = '#f0d9a6'; ctx.font = '800 9px Nunito, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(Math.ceil(k * 100) + '%', x + bw - 10, y + 12);
  // portrait medallion
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = '#2a1b12'; ctx.fill();
  const pic = 'pt-' + b.type;
  if (ready(pic)) {
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r - 2.5, 0, Math.PI * 2); ctx.clip();
    const img = ART[pic], s2 = (r - 2.5) * 2.3; // a little zoomed, on the face
    ctx.drawImage(img, cx - s2 / 2, cy - s2 * 0.42, s2, s2);
    if (b.hit > 0) { ctx.fillStyle = `rgba(255,235,200,${Math.min(0.5, b.hit * 3)})`; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); }
    ctx.restore();
  }
  const pulse = 0.75 + 0.25 * Math.sin(performance.now() / 300);
  if (ready('ui-ring-gold')) { // Eric's painted gold ring (sheet 9), breathing a little
    const d = r * 2 * 1.3;
    ctx.globalAlpha = 0.85 + 0.15 * pulse; ctx.drawImage(ART['ui-ring-gold'], cx - d / 2, cy - d / 2, d, d); ctx.globalAlpha = 1;
  } else {
    ctx.strokeStyle = `rgba(222,178,86,${pulse})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, r - 1, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, r + 0.8, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

// ?diag in the address: a sharpness check drawn over the field. A patch of one-pixel stripes and
// what the screen reports; if the stripes look gray and even, the field is shown pixel for pixel.
let DIAG = typeof location !== 'undefined' && /[?&]diag\b/.test(location.search || '');
function drawDiag() {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const x0 = Math.round(12 * dpr), y0 = Math.round(170 * dpr), n = Math.round(60 * dpr);
  ctx.fillStyle = '#fff'; ctx.fillRect(x0, y0, n, n);
  ctx.fillStyle = '#000'; for (let i = 0; i < n; i += 2) ctx.fillRect(x0 + i, y0, 1, Math.round(n / 2));
  for (let j = Math.round(n / 2); j < n; j += 2) ctx.fillRect(x0, y0 + j, n, 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vv = window.visualViewport;
  const lines = [`v${VERSION}`, `ratio ${window.devicePixelRatio} zoom ${vv ? vv.scale.toFixed(2) : '-'}`, `canvas ${canvas.width}x${canvas.height}`, `css ${vw}x${vh} inner ${window.innerWidth}x${window.innerHeight}`, `shown ${canvas.getBoundingClientRect().width.toFixed(1)} wide`, `exact pictures ${[...PREP.values()].filter(Boolean).length}, files ${Object.keys(SRCBM).length}`, `bitmap ${typeof createImageBitmap === 'function' ? 'yes' : 'no'} transform ${ctx.getTransform ? 'yes' : 'no'}`, `last frame: exact ${blitN[0]}, ordinary ${blitN[1]}`];
  ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(80, 166, 250, 16 * lines.length + 8);
  ctx.fillStyle = '#fff'; ctx.font = '12px Nunito, sans-serif'; ctx.textAlign = 'left';
  lines.forEach((t, i) => ctx.fillText(t, 88, 182 + i * 16));
  ctx.restore();
}
// A messenger crow's news (drafts, Claude's; nothing here is canon until Eric says so).
const CROW_NEWS = ['Word from Greyveil: hold fast', 'Ouldeon sends his regards', 'The Wren sails at first light', 'A fox was seen near the mill', 'The Great Oak still stands', 'The Far Reach remembers'];
let crowN = 0;
// Finds in the grass: a bob, a gold ring that counts down, and the thing itself.
function drawFinds() {
  for (const f of S.finds || []) {
    if (S.time >= f.until) continue;
    const left = (f.until - S.time) / (f.until - f.born), born = Math.min(1, (S.time - f.born) * 3);
    upright(f.x, f.y, () => {
      const bob = Math.sin(S.time * 4 + f.x) * 2;
      ctx.save();
      ctx.globalAlpha = born * (left < 0.2 ? 0.4 + 0.6 * Math.abs(Math.sin(S.time * 10)) : 1);
      ctx.strokeStyle = 'rgba(255,220,120,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
      ctx.fillStyle = `rgba(255,210,110,${0.18 + 0.1 * Math.sin(S.time * 6)})`;
      ctx.beginPath(); ctx.arc(f.x, f.y, 14, 0, Math.PI * 2); ctx.fill();
      if (f.kind === 'chest') { if (!fxArt('fx-strongbox', f.x, f.y - 2 + bob * 0.3, 30)) fxArt('ic-f-chest', f.x, f.y - 2 + bob, 22); }
      else if (f.kind === 'spark') { fxArt('fx-wisp', f.x, f.y - 2 + bob, 22); fxArt('fx-flame', f.x, f.y - 4 + bob, 12); }
      else {
        // The crow flies in for its first half second, then stands on its tuft.
        const age = S.time - f.born;
        if (age < 0.6 && ready('fx-crow-fly')) fxArt('fx-crow-fly', f.x + (0.6 - age) * 40, f.y - 4 - (0.6 - age) * 30, 26, 1, 0, -1);
        else if (!fxArt('fx-crow', f.x, f.y - 4, 30, 1, 0, -1)) fxArt('fx-feathers', f.x, f.y - 2 + bob, 24);
      }
      ctx.restore();
    });
  }
}
// What a boss is doing that a tap can answer: a pulsing ring, and the move's own mark.
function drawBossMoves() {
  for (const e of S.enemies) {
    if (e.dead || !ENEMIES[e.type].boss || !moveOn(e)) continue;
    upright(e.x, e.y, () => {
      const p = 0.5 + 0.5 * Math.sin(S.time * 8);
      ctx.save();
      if (!fxArt('ui-tapring', e.x, e.y - 8, 56 + 8 * p, 0.6 + 0.4 * p, S.time * 0.6)) {
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = `rgba(255,236,170,${0.55 + 0.4 * p})`;
        ctx.beginPath(); ctx.arc(e.x, e.y - 8, 26 + 4 * p, 0, Math.PI * 2); ctx.stroke();
      }
      if (e.dash > 0 && !fxArt('fx-loot', e.x + 14, e.y - 32 + Math.sin(S.time * 14) * 2, 18)) fxArt('ic-crown', e.x + 12, e.y - 34 + Math.sin(S.time * 14) * 2, 16);
      if (e.under > 0 && !fxArt('fx-mound', e.x, e.y + 2, 40 + 3 * Math.sin(S.time * 12))) {
        ctx.fillStyle = 'rgba(92,64,38,0.95)';
        ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, 16, 8, 0, Math.PI, 0); ctx.fill();
        fxArt('fx-pebbles', e.x, e.y + 2, 30, 0.9, S.time * 2);
      }
      if (e.shield > 0 && e.shieldMax && ready('fx-ward')) {
        const k = e.shield / e.shieldMax;
        fxArt(k < 0.4 ? 'fx-ward-crack' : 'fx-ward', e.x, e.y - 2, 54, 0.55 + 0.45 * k);
      } else if (e.shield > 0 && e.shieldMax) {
        ctx.strokeStyle = 'rgba(170,190,215,0.95)'; ctx.lineWidth = 4;
        const k = e.shield / e.shieldMax;
        ctx.beginPath(); ctx.arc(e.x, e.y - 8, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
        ctx.fillStyle = 'rgba(150,170,200,0.22)'; ctx.beginPath(); ctx.arc(e.x, e.y - 8, 20, 0, Math.PI * 2); ctx.fill();
      }
      if (e.cry > 0 && ready('fx-warcry')) {
        const k = 1 - e.cry / 1.8;
        fxArt('fx-warcry', e.x, e.y - 4, 40 + 220 * k, 0.5 + 0.5 * k);
      } else if (e.cry > 0) {
        const k = 1 - e.cry / 1.8;
        ctx.strokeStyle = `rgba(220,70,40,${0.5 + 0.4 * k})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(e.x, e.y - 8, 20 + 110 * k, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#fff3cf'; ctx.font = '800 9px Nunito, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('TAP', e.x, e.y + 30);
      ctx.restore();
    });
  }
}
// Gold links between towers that make a combo.
function drawCombos() {
  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.lineWidth = 1.5;
  const seen = new Set(), mids = [];
  for (const t of S.towers) for (const cb of combosOf(S, t)) {
    const k = [S.towers.indexOf(t), S.towers.indexOf(cb.mate)].sort().join('-') + cb.id;
    if (seen.has(k)) continue; seen.add(k);
    ctx.strokeStyle = `rgba(255,210,110,${selected && (selected.tower === t || selected.tower === cb.mate) ? 0.9 : 0.35})`;
    const [ax, ay] = toScreen(t.x, t.y - 6), [bx, by] = toScreen(cb.mate.x, cb.mate.y - 6);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    setWorld();
    mids.push([(t.x + cb.mate.x) / 2, (t.y + cb.mate.y) / 2 - 6, cb.id, cb, comboTier(t, cb.mate)]);
  }
  ctx.restore();
  comboMids = mids;
  // A small gold token of two linked rings halfway along each link (sheet 16); larger as the link grows.
  for (const [mx, my, , , tier] of mids) upright(mx, my, () => fxArt('ui-combo', mx, my, 10 + tier * 2, 0.9));
}
// The details of a link, over its token: what it gives now and what it grows into (Eric, 26 Dec).
let comboMids = [], comboTipAt = null;
const comboTip = typeof document !== 'undefined' ? document.createElement('div') : null;
if (comboTip) { comboTip.id = 'cbtip'; comboTip.hidden = true; if (document.body && document.body.append) document.body.append(comboTip); }
function comboAt(wx, wy) {
  for (const m of comboMids) if (Math.hypot(m[0] - wx, m[1] - wy) < 11) return m;
  return null;
}
function showComboTip(m) {
  if (!comboTip) return;
  if (!m) { comboTip.hidden = true; comboTipAt = null; return; }
  const [mx, my, id, cb, tier] = m, key2 = id + tier + mx;
  if (comboTipAt !== key2) {
    comboTipAt = key2;
    const tt = COMBO_TIERS[tier - 1];
    comboTip.replaceChildren(
      el('p', { class: 'cbname' }, [el('img', { src: `art/cb-${id}.webp`, alt: '' }), el('span', { text: cb.name })]),
      el('p', { class: 'cbtier', text: `${tt.name}, ${tier} of 3: ${cb.grow(tt.mul)}.` }),
      el('p', { class: 'cbnext', text: tier === 1 ? `Upgrade both towers and it becomes Bound: ${cb.grow(COMBO_TIERS[1].mul)}.` : tier === 2 ? `Both at master level and it becomes Sworn: ${cb.grow(COMBO_TIERS[2].mul)}.` : 'As strong as a link grows.' }),
    );
  }
  const [sx, sy] = toScreen(mx, my), z = uiZoom() || 1;
  comboTip.hidden = false;
  const w = (comboTip.offsetWidth || 220) * z, h = (comboTip.offsetHeight || 80) * z;
  const left = Math.max(8, Math.min(innerWidth - w - 8, sx - w / 2)), top = sy - h - 16 > 8 ? sy - h - 16 : sy + 16;
  comboTip.style.left = left / z + 'px'; comboTip.style.top = top / z + 'px';
}
// A new combo lights up: say so once, over the pair.
let comboSeen = null;
function checkCombos() {
  const now = new Set();
  for (const t of S.towers) for (const cb of combosOf(S, t)) now.add(cb.id + ':' + [t.c, t.r, cb.mate.c, cb.mate.r].join(','));
  if (comboSeen) for (const t of S.towers) for (const cb of combosOf(S, t)) {
    const k = cb.id + ':' + [t.c, t.r, cb.mate.c, cb.mate.r].join(',');
    const k2 = cb.id + ':' + [cb.mate.c, cb.mate.r, t.c, t.r].join(',');
    if (!comboSeen.has(k) && !comboSeen.has(k2) && t.kind === cb.a) {
      const first = !(HAM.combos || {})[cb.id];
      S.texts.push({ x: (t.x + cb.mate.x) / 2, y: (t.y + cb.mate.y) / 2 - 30, text: (first ? 'New combo: ' : 'Combo: ') + cb.name, t: 0, big: true });
      sound.play && sound.play('levelup');
    }
  }
  // Every combo once seen goes in the guidebook's list for good (v0.54, Eric 24 Dec).
  let added = false;
  for (const k of now) { const id = k.split(':')[0]; if (!(HAM.combos ||= {})[id]) { HAM.combos[id] = true; added = true; } }
  if (added) store.set(HAMLET_KEY, HAM);
  comboSeen = now;
}

// If Safari reloads the page mid-game (it does when it runs short of memory, often as the phone
// turns), the game picks up the saved run instead of showing the title. This tab-only mark says a
// run was on screen moments ago.
const LIVE_KEY = 'dtr-live';
// v0.48.5: kept in localStorage (a page Safari restores may lose its tab storage) and marked for
// the whole time a run is open, between waves and under cards too, not only on the bare field.
var inRun = false; // var: set by restart() and carryOn(), which can run before this line
function markLive() {
  try {
    const now = Date.now();
    if (now - (markLive.t || 0) < 1500) return;
    markLive.t = now;
    if (inRun && S.mode === 'season') localStorage.setItem(LIVE_KEY, String(now));
  } catch { /* private mode: no mark */ }
}
function wasLive() {
  try { const t = +localStorage.getItem(LIVE_KEY) || 0; localStorage.removeItem(LIVE_KEY); return Date.now() - t < 2 * 60 * 1000; } catch { return false; }
}
// Each start of the page, with what the last one left: a reload that comes seconds after the last
// mark is one the page didn't ask for. Shown in Settings > Playtest, to tell what happens on a phone.
const BOOTS_KEY = 'dtr-boots';
try {
  const prev = JSON.parse(localStorage.getItem(BOOTS_KEY) || '[]');
  const live = +localStorage.getItem(LIVE_KEY) || 0;
  prev.push({ at: Date.now(), gap: live ? Math.round((Date.now() - live) / 1000) : null, w: innerWidth, h: innerHeight });
  localStorage.setItem(BOOTS_KEY, JSON.stringify(prev.slice(-6)));
  window.addEventListener('error', (e) => { try { localStorage.setItem('dtr-lasterr', String(e.message || e).slice(0, 160)); } catch { /* fine */ } });
} catch { /* fine */ }
function render() {
  markLive();
  if (mapBtn) { const want = !midYear(); if (mapBtn.hidden !== want) mapBtn.hidden = want; }
  renderAhead();
  prepBudget = 16;
  tickCameoCard();
  if (!tipBox.hidden && (render.tipN = ((render.tipN || 0) + 1) % 15) === 0) placeTip();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#1d1a16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  shakeNow = S.shake > 0 ? (Math.random() - 0.5) * 8 * S.shake : 0;
  drawBackground();
  ctx.drawImage(bg, Math.round(shakeNow * dpr), 0);
  setWorld();
  if (S.phase === 'road') drawGrid();
  upright(...cellCenter(...GATE), drawGate);
  drawRoadChoices(S.time);
  upright(...cellCenter(...HEARTH), () => drawHearth(S.time));

  // Marked build spots: dashed rings on the empty ones. When a tower can be bought, each empty plot
  // breathes a soft gold ring and a small rising spark, so the places to build read at a glance.
  const canAfford = Object.keys(TOWERS).some((k) => S.unlocked[k] && S.crowns >= towerCost(S, k));
  if (!S.openGround && S.phase !== 'road') {
    for (const k of S.spots) {
      const [c, r] = k.split(',').map(Number);
      if (towerAt(S, c, r)) continue;
      const [x, y] = cellCenter(c, r);
      if (!upright(x, y, () => sprite('hs-plot1', x, y + 15, 38))) {
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = C.ring;
        ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      if (canAfford) upright(x, y, () => drawPlotHint(x, y, c, r));
    }
  }

  const sel = selected;
  if (sel && sel.cell) {
    const [c, r] = sel.cell;
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = C.ringSel;
    ctx.beginPath(); ctx.arc(...cellCenter(c, r), 18, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  const showRange = (x, y, r) => {
    ctx.fillStyle = 'rgba(233,223,200,0.08)';
    ctx.strokeStyle = 'rgba(233,223,200,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };
  if (sel && sel.tower) showRange(sel.tower.x, sel.tower.y, stats(sel.tower, S).range);
  if (sel && sel.cell && sel.pick) showRange(...cellCenter(...sel.cell), stats({ kind: sel.pick, level: 1 }, S).range);

  // Lamplighters' light lies warm on the road around their posts.
  for (const t of S.towers) if (t.kind === 'lamp') {
    const r = stats(t, S).range;
    const g = ctx.createRadialGradient(t.x, t.y, 4, t.x, t.y, r);
    g.addColorStop(0, 'rgba(255,214,140,0.22)'); g.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, Math.PI * 2); ctx.fill();
  }
  drawCombos();
  checkCombos();
  // Depth (Eric, 21 Dec): towers and walkers on the ground drawn back to front by where they stand on
  // screen, so a tower nearer the bottom stands in front of a foe behind it. Fliers come later, on top.
  const sy = (x, y) => (turned ? toScreen(x, y)[1] : y);
  const ground = [...S.towers.map((t) => ({ t, at: sy(t.x, t.y + 12) })), ...S.enemies.filter((e) => !(e.air > 0)).map((e) => ({ e, at: sy(e.x, e.y + 10) }))].sort((a, b) => a.at - b.at);
  drawFinds();
  for (const g of ground) { if (g.t) upright(g.t.x, g.t.y, () => drawTower(g.t)); else upright(g.e.x, g.e.y, () => drawEnemy(g.e, S.time)); }
  drawMen();
  drawWard();
  drawHero();
  drawCameo();
  drawCoachArrow();
  // Over each tower that can be upgraded: a gold arrow when you can afford it, a faint one when you can't yet.
  if (S.phase === 'prep' || S.phase === 'wave' || S.phase === 'market') {
    const bob = Math.sin(performance.now() / 300) * 1.5;
    for (const t of S.towers) {
      const up = nextUpgrade(S, t);
      if (!up) continue;
      upright(t.x, t.y, () => drawUpMark(t.x + 14, t.y - 22 + (S.crowns >= up.cost ? bob : 0), S.crowns >= up.cost));
    }
  }
  // A small glint over towers a keepers' cairn is speeding up.
  for (const t of S.towers) if (t.boosted && S.phase === 'wave') {
    ctx.fillStyle = `rgba(240,180,60,${0.5 + 0.3 * Math.sin(S.time * 6 + t.c)})`;
    upright(t.x, t.y, () => { ctx.beginPath(); ctx.arc(t.x - 14, t.y - 20, 2.5, 0, Math.PI * 2); ctx.fill(); }); // the other shoulder from the upgrade arrow
  }
  for (const e of S.enemies) if (e.air > 0) upright(e.x, e.y, () => drawEnemy(e, S.time));
  drawBossMoves();
  // Burning enemies: a few flickering flames.
  for (const e of S.enemies) if (e.burn && !e.dead) upright(e.x, e.y, () => {
    const fl = 0.85 + 0.15 * Math.sin(S.time * 18 + e.bob);
    if (ready('fx-flame')) { ctx.save(); ctx.translate(e.x, e.y - 4); ctx.scale(1, fl); fxArt('fx-flame', 0, -4, 11, 0.95); ctx.restore(); fxArt('fx-flame', e.x + 5, e.y - 2, 7, 0.8, 0.2); return; }
    for (let i = 0; i < 3; i++) {
      const fl = Math.sin(S.time * 20 + i * 2 + e.bob) * 1.5;
      ctx.fillStyle = i === 1 ? 'rgba(255,214,90,0.9)' : 'rgba(232,110,40,0.85)';
      ctx.beginPath(); ctx.ellipse(e.x - 5 + i * 5, e.y - 6 + fl - (i === 1 ? 3 : 0), 2.5, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
  });
  if (S.season === 3) drawSnow(S.time);

  ctx.lineCap = 'round';
  for (const s of S.shots) {
    const dx = s.x - s.px, dy = s.y - s.py;
    if (!s.ember && (dx || dy) && fxArt(s.bolt ? 'fx-bolt' : 'fx-arrow', s.x - dx, s.y - dy, s.bolt ? 18 : 13, 1, Math.atan2(dy, dx))) continue;
    if (s.ember && fxArt('fx-flame', s.x, s.y - 1, 9, 1, Math.atan2(dy, dx) + Math.PI / 2)) { fxArt('fx-sparks', s.x - dx * 2, s.y - dy * 2, 8, 0.6); continue; }
    if (s.ember) {
      ctx.fillStyle = 'rgba(232,110,40,0.5)'; ctx.beginPath(); ctx.arc(s.x - dx * 2, s.y - dy * 2, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    ctx.strokeStyle = s.bolt ? C.pine : C.bone;
    ctx.lineWidth = s.bolt ? 4 : 2;
    ctx.beginPath(); ctx.moveTo(s.x - dx * (s.bolt ? 4 : 2.5), s.y - dy * (s.bolt ? 4 : 2.5)); ctx.lineTo(s.x, s.y); ctx.stroke();
  }

  for (const f of S.fx) {
    const k = f.t / 0.6;
    if (f.type === 'burst') { const kb = Math.min(1, f.t / 0.7); upright(f.x, f.y, () => fxArt('fx-burst', f.x, f.y - 6, 40 + 30 * kb, 1 - kb * kb)); continue; }
    if (f.type === 'ring' && f.smoke && ready('fx-puff')) {
      for (let i = 0; i < 7; i++) { const a2 = i * 0.9, r = f.r * (0.25 + 0.6 * k) * (0.6 + (i % 3) * 0.2); fxArt('fx-puff', f.x + Math.cos(a2) * r, f.y + Math.sin(a2) * r * 0.6, 18 + 22 * k, 0.85 * (1 - k)); }
    } else if (f.type === 'ring' && f.mend && fxArt('fx-heal', f.x, f.y - 8, 26 + 20 * k, 1 - k)) {
      // leaves and a green glow where someone is mended
    } else if (f.type === 'ring') {
      ctx.strokeStyle = f.fire ? `rgba(232,140,60,${1 - k})` : f.mend ? `rgba(150,210,140,${0.8 * (1 - k)})` : f.gold ? `rgba(244,200,96,${1 - k})` : `rgba(127,178,230,${1 - k})`; ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.3 + 0.7 * k), 0, Math.PI * 2); ctx.stroke();
    } else if (f.type === 'puff') {
      drawDeath(f, k);
    } else if (f.type === 'ember' && fxArt('fx-sparks', f.x, f.y, 20 + 40 * k, 1 - k, k * 0.6)) {
      // sparks from an ember that reached the hearth
    } else if (f.type === 'ember') {
      ctx.fillStyle = `rgba(224,138,58,${1 - k})`;
      ctx.beginPath(); ctx.arc(f.x, f.y, 10 + 30 * k, 0, Math.PI * 2); ctx.fill();
    } else if (f.type === 'emberfall') drawEmberfall(f);
    else if (f.type === 'arrive') {
      // A cameo arrives: a column of warm light and a ring opening on the road.
      const q = f.t / (f.life || 1), a = Math.max(0, 1 - q);
      upright(f.x, f.y, () => {
        const g = ctx.createLinearGradient ? ctx.createLinearGradient(0, f.y - 90, 0, f.y) : null;
        if (g) { g.addColorStop(0, 'rgba(255,230,160,0)'); g.addColorStop(1, `rgba(255,220,140,${0.55 * a})`); ctx.fillStyle = g; ctx.fillRect(f.x - 10 - 6 * q, f.y - 90, 20 + 12 * q, 90); }
      });
      ctx.strokeStyle = `rgba(244,200,96,${a})`; ctx.lineWidth = 3 * a + 1;
      ctx.beginPath(); ctx.ellipse(f.x, f.y + 6, 10 + 40 * q, (10 + 40 * q) * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (f.type === 'icon') {
      // A painted badge that rises and fades where something happened (the Wren's cannon, a cameo).
      const q = f.t / (f.life || 1), a = Math.min(1, f.t / 0.15, (1 - q) / 0.35), w = 30 * (1 + 0.25 * Math.min(1, f.t / 0.2));
      ctx.save(); ctx.globalAlpha = Math.max(0, a);
      upright(f.x, f.y - 14 * q, () => sprite(f.art, f.x, f.y - 14 * q + w / 2, w));
      ctx.restore();
    } else if (f.type === 'volley') {
      ctx.strokeStyle = `rgba(230,220,180,${0.9 * (1 - k)})`; ctx.lineWidth = 1.3;
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4, r = f.r * (0.15 + 0.85 * ((i * 37) % 100) / 100);
        const px = f.x + Math.cos(a) * r, py = f.y + Math.sin(a) * r * 0.7, fall = (1 - k) * 18;
        ctx.beginPath(); ctx.moveTo(px - 3, py - fall - 8); ctx.lineTo(px, py - fall); ctx.stroke();
      }
      ctx.strokeStyle = `rgba(160,200,120,${0.6 * (1 - k)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.4 + 0.6 * k), 0, Math.PI * 2); ctx.stroke();
    }
  }
  // The watch, holding the road where they were called.
  for (const g of S.guards || []) {
    const left = Math.max(0, (g.until - S.time) / SPELLS.watch.hold);
    ctx.strokeStyle = 'rgba(240,200,110,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(g.x, g.y, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
    upright(g.x, g.y, () => {
      if (!sprite('ic-r-watchman', g.x - 7, g.y + 12, 26)) { ctx.fillStyle = C.bone; ctx.beginPath(); ctx.arc(g.x - 7, g.y, 6, 0, Math.PI * 2); ctx.fill(); }
      if (!sprite('ic-r-watchman', g.x + 7, g.y + 13, 26, true)) { ctx.fillStyle = C.bone; ctx.beginPath(); ctx.arc(g.x + 7, g.y, 6, 0, Math.PI * 2); ctx.fill(); }
    });
  }

  ctx.textAlign = 'center';
  for (const tx of S.texts) {
    if (tx.bark) { drawBark(tx); continue; }
    const k = tx.t / (tx.life || 0.9);
    // In the game's own letters (Eric, 21 Dec): the display face with a dark carved outline; the big
    // calls ("Called early", "Driven off!") in gold leaf, popping in, numbers in bone or ember.
    const a = Math.max(0, 1 - k * k);
    upright(tx.x, tx.y, () => {
      const y = tx.y - 18 * k;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.lineJoin = 'round';
      if (tx.big) {
        const pop = k < 0.12 ? 0.6 + (k / 0.12) * 0.55 : k < 0.2 ? 1.15 - ((k - 0.12) / 0.08) * 0.15 : 1;
        ctx.font = '22px Lilita, Nunito, sans-serif';
        // Kept inside the field, so a call near an edge is never cut off (Eric, 26 Dec).
        const half = (((ctx.measureText && ctx.measureText(tx.text)) || {}).width || 0) / 2 + 4;
        const cx = half * 2 < W ? Math.max(half, Math.min(W - half, tx.x)) : W / 2;
        ctx.translate(cx, y); ctx.scale(pop, pop);
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(40,24,10,0.95)'; ctx.strokeText(tx.text, 0, 0);
        const g = ctx.createLinearGradient(0, -16, 0, 4);
        if (tx.stolen) { g.addColorStop(0, '#ffd0b8'); g.addColorStop(1, '#d4553a'); }
        else { g.addColorStop(0, '#fff6dc'); g.addColorStop(0.55, '#f1cd7c'); g.addColorStop(1, '#c48a32'); }
        ctx.fillStyle = g; ctx.fillText(tx.text, 0, 0);
      } else if (tx.crow) {
        ctx.font = 'italic 13px Fell, Georgia, serif';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,20,10,0.9)'; ctx.strokeText(tx.text, tx.x, y);
        ctx.fillStyle = '#f3e3bf'; ctx.fillText(tx.text, tx.x, y);
      } else {
        ctx.font = '13px Lilita, Nunito, sans-serif';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(30,20,10,0.85)'; ctx.strokeText(tx.text, tx.x, y);
        ctx.fillStyle = tx.stolen ? '#ff9a7a' : tx.coin ? '#f6d27a' : '#f5ecd6';
        ctx.fillText(tx.text, tx.x, y);
      }
      ctx.restore();
    });
  }
  // A soft shade at the screen's edges, so the bars read well over the field.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.45, vw / 2, vh / 2, Math.hypot(vw, vh) * 0.62);
  vg.addColorStop(0, 'rgba(18,13,8,0)'); vg.addColorStop(1, 'rgba(18,13,8,0.45)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, vh);
  drawPlaque(); // over the field, so foes on the road never cover it (Eric, 19 Dec)
  if (DIAG) drawDiag();
  blitN = [0, 0];
  drawBossBar();
  if (pauseCard && (paused && !!overlay.hidden) === pauseCard.hidden) renderPauseCard(); // shown or hidden as dialogs come and go
  if (paused) {

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = 'rgba(18,15,12,0.45)';
    ctx.fillRect(0, 0, vw, vh);
  }
}

// ---------- feel: coins to the counter, counters that bump, the boss coming ----------
// Each foe turned back throws its coins from where it fell up to the crowns counter.
let coinsInAir = 0;
function flyCoins() {
  if (!document.body || !document.body.append || !hud.crowns.getBoundingClientRect) return;
  const to = hud.crowns.getBoundingClientRect();
  for (const tx of S.texts) {
    if (!tx.coin || tx.flown || tx.big) continue;
    tx.flown = true;
    if (coinsInAir > 10 || speed > 3) { bump(hud.crowns, 'gain'); continue; } // too many at once: just bump the counter
    const [sx, sy] = toScreen(tx.x, tx.y + 20);
    const c = el('img', { class: 'flycoin', src: 'art/ic-crown.webp', alt: '', style: `left:${sx - 10}px;top:${sy - 10}px` });
    document.body.append(c);
    coinsInAir++;
    const dx = to.left + 6 - sx, dy = to.top + to.height / 2 - sy;
    setTimeout(() => { c.style.transform = `translate(${dx}px, ${dy}px) scale(.7)`; c.style.opacity = '0.9'; }, 20);
    setTimeout(() => { c.remove(); coinsInAir--; bump(hud.crowns, 'gain'); }, 620);
  }
}
function bump(n, kind) {
  if (!n || !n.classList || !n.classList.remove) return;
  n.classList.remove('bump-gain', 'bump-hurt');
  void n.offsetWidth; // restart the animation
  n.classList.add('bump-' + kind);
}
// A boss on the road: a banner across the field with its portrait, and the field shakes.
const BOSS_LINE = { breck: 'rides down the road for his cut', greatauger: 'comes out of the hills', dreid: 'walks with the stone behind', vile: 'comes at the end of the year' };
function bossBanner(type) {
  if (!document.body || !document.body.append) return;
  const old = document.getElementById('bossbanner'); if (old) old.remove();
  const b = el('div', { id: 'bossbanner', role: 'status' }, [
    el('img', { src: `art/pt-${type}.webp`, alt: '' }),
    el('div', { class: 'bbtext' }, [el('p', { class: 'kicker', text: 'Boss' }), el('p', { class: 'bbname', text: ENEMIES[type].name }), el('p', { class: 'bbline', text: BOSS_LINE[type] || 'is coming' })]),
  ]);
  document.body.append(b);
  S.shake = Math.max(S.shake || 0, 1.2);
  setTimeout(() => b.classList && b.classList.add('out'), 2600);
  setTimeout(() => b.remove(), 3200);
}

function renderHud() {
  hud.crowns.textContent = S.crowns;
  hud.embers.textContent = S.embers;
  hud.wave.textContent = S.phase === 'road' ? `${tilesLeft(S)} tiles left` : `${seasonOf(S).name}, wave ${Math.min(S.wave + 1, waves())} of ${waves()}`;
}


// ---------- spells ----------
// Two buttons in the top bar. A tap readies one; the next tap on the road casts it.
const spellBtns = {};
for (const k of Object.keys(SPELLS)) {
  const b = document.getElementById('spell-' + k);
  if (!b) continue;
  spellBtns[k] = b;
  b.addEventListener('click', () => {
    if (S.phase !== 'wave') { aiming = null; showSpellNote(k); return; }
    if (!spellReady(S, k)) return;
    aiming = aiming === k ? null : k;
    selected = null;
    renderSpells(); renderSheet();
  });
}
// Erwin: a tap on his button (or on him) readies a move, the next tap on the road sends him there.
const heroBtn = document.getElementById('herobtn');
const heroSkillBtn = document.getElementById('heroskill');
// Erwin's button shows his portrait from Solitary Warden (art/pt-erwin.webp, set in style.css).
if (heroBtn) heroBtn.addEventListener('click', () => {
  if (!S.hero) return;
  if (!heroUp(S)) { S.texts.push({ x: W / 2, y: H / 2, text: `${heroFirst()} is back in ${Math.ceil(S.hero.down)}s`, t: 0, big: true }); return; }
  aiming = aiming === 'hero' ? null : 'hero';
  selected = null;
  renderSpells(); renderSheet();
});
if (heroSkillBtn) heroSkillBtn.addEventListener('click', () => {
  if (!S.hero) return;
  if (S.phase !== 'wave') { S.texts.push({ x: W / 2, y: H / 2, text: `${HEROES[S.hero.kind].skill.name}: in a wave`, t: 0, big: true }); return; }
  if (heroSkill(S)) { renderSpells(); }
});
let spellNoteAt = 0;
function showSpellNote(k) {
  const sp = SPELLS[k];
  S.texts.push({ x: W / 2, y: H / 2, text: `${sp.name}: in a wave`, t: 0, big: true });
  spellNoteAt = performance.now();
}
let spellKey = '';
function renderSpells() {
  const on = S.phase === 'wave' || S.phase === 'prep' || S.phase === 'market';
  const parts = [];
  for (const [k, b] of Object.entries(spellBtns)) {
    const left = spellLeft(S, k), ready = S.phase === 'wave' && left <= 0;
    const frac = left > 0 ? Math.min(1, left / (SPELLS[k].cool * (1 - ((S.tal || {}).spells || 0)))) : 0;
    parts.push(k, ready, aiming === k, Math.round(frac * 40), on);
    b.hidden = !on || !!S.noSpells;
    b.classList.toggle('ready', ready);
    b.classList.toggle('aim', aiming === k);
    b.style.setProperty('--cd', String(frac));
    b.setAttribute('aria-label', `${SPELLS[k].name}: ${SPELLS[k].blurb}${left > 0 ? `. Ready in ${Math.ceil(left)} seconds` : ''}`);
  }
  if (heroBtn) {
    const h = S.hero, show = !!h && on;
    heroBtn.hidden = !show; heroSkillBtn.hidden = !show;
    if (h) {
      const hs = heroStats(h, S), down = h.hp <= 0;
      heroBtn.classList.toggle('aim', aiming === 'hero');
      heroBtn.classList.toggle('down', down);
      heroBtn.style.setProperty('--cd', String(down ? h.down / hs.respawn : 0));
      heroBtn.style.setProperty('--hp', String(Math.max(0, h.hp / hs.maxhp)));
      const face = heroBtn.querySelector && heroBtn.querySelector('.hface');
      if (face && face.style && face.dataset && face.dataset.kind !== h.kind) { face.dataset.kind = h.kind; face.style.backgroundImage = `url(art/pt-${h.kind}.webp)`; }
      const sk = heroSkillBtn.querySelector && heroSkillBtn.querySelector('img');
      if (sk && sk.getAttribute && sk.getAttribute('src') !== `art/${hs.skill.icon || 'ic-ember'}.webp`) sk.setAttribute('src', `art/${hs.skill.icon || 'ic-ember'}.webp`);
      const lv = heroBtn.querySelector && heroBtn.querySelector('.hlv'); if (lv && lv.textContent !== String(hs.lv)) lv.textContent = String(hs.lv);
      heroBtn.setAttribute('aria-label', `${hs.name}, level ${hs.lv}: ${down ? `back in ${Math.ceil(h.down)} seconds` : 'tap, then tap the road to move there'}`);
      const left = heroSkillLeft(S), ready = heroSkillReady(S);
      heroSkillBtn.classList.toggle('ready', ready);
      heroSkillBtn.style.setProperty('--cd', String(left > 0 ? left / hs.cool : 0));
      heroSkillBtn.setAttribute('aria-label', `${hs.skill.name}: ${hs.skill.blurb}${left > 0 ? `. Ready in ${Math.ceil(left)} seconds` : ''}`);
    }
  }
  const k = parts.join('|');
  if (k !== spellKey) spellKey = k;
  if (aiming === 'hero') { if (!heroUp(S)) { aiming = null; renderSheet(); } }
  else if (aiming && aiming !== 'rally' && (S.phase !== 'wave' || !spellReady(S, aiming))) { aiming = null; renderSheet(); }
}
// Embers falling on a spot: a hot ring and sparks coming down.
function drawEmberfall(f) {
  const k = f.t / 0.9;
  if (ready('fx-fireburst')) {
    fxArt('fx-fireburst', f.x, f.y, f.r * 2 * (0.55 + 0.5 * k), 0.9 * (1 - k * k), k * 1.2);
    for (let i = 0; i < 6; i++) { const a = i * 2.39, d = (i % 3) / 3 * f.r * 0.8, fall = Math.min(1, k * 2.2 + (i % 3) * 0.1); fxArt('fx-flame', f.x + Math.cos(a) * d, f.y + Math.sin(a) * d - 60 * (1 - fall), 10, 1 - k); }
    fxArt('fx-sparks', f.x, f.y, f.r * 1.4 * (0.4 + k), 1 - k);
    return;
  }
  ctx.fillStyle = `rgba(232,110,40,${0.28 * (1 - k)})`;
  ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,190,90,${1 - k})`; ctx.lineWidth = 3 * (1 - k) + 1;
  ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.4 + 0.6 * k), 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39, d = (i % 5) / 5 * f.r * 0.9, fall = Math.min(1, k * 2.2 + (i % 3) * 0.1);
    const x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d - 60 * (1 - fall);
    ctx.fillStyle = i % 2 ? `rgba(255,214,90,${1 - k})` : `rgba(232,110,40,${1 - k})`;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------- the wave plaque at the gate ----------
// What comes next, as small pictures beside the gate. Tapping it sends the wave, or calls the
// next one early while the last stragglers walk (paid by the time it saves).
// A foe's face in a small round badge: a boss by its portrait, any other foe by its whole figure,
// scaled to fit and centred in the circle (the plaque, 20 Dec: the figures sat low and spilled out).
function foeBadge(type, cx, cy, r) {
  const pt = `pt-${type}`;
  if (ENEMIES[type].boss && ready(pt)) { const im = ART[pt]; const s2 = (2 * r) / Math.min(im.naturalWidth, im.naturalHeight); ctx.drawImage(im, cx - (im.naturalWidth * s2) / 2, cy - (im.naturalHeight * s2) / 2, im.naturalWidth * s2, im.naturalHeight * s2); return; }
  const f = FIG[type];
  if (f && ready(f[0])) {
    const im = ART[f[0]], fit = (2 * r * 0.86) / Math.max(im.naturalWidth, im.naturalHeight);
    const w = im.naturalWidth * fit, h = im.naturalHeight * fit;
    ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h);
    return;
  }
  ctx.translate(cx, cy + 4); ctx.scale(0.7, 0.7);
  drawEnemy({ type, x: 0, y: 0, hp: 1, maxHp: 1, stun: 0, hit: 0, bob: 0, air: 0, d: 0, seen: true }, 0);
}
function plaqueWave() {
  if (!overlay.hidden || paused && S.phase === 'wave') return null;
  if (S.phase === 'prep' && !selected) return { i: S.wave, label: 'Tap to send' };
  if (canCallEarly(S)) return { i: S.wave + 1, label: `Call early +${seasonOf(S).waveBonus + earlyBonus(S)}` };
  return null;
}
function plaque() {
  const pw = plaqueWave();
  if (!pw) return null;
  const w0 = seasonOf(S).waves[pw.i];
  if (!w0) return null;
  const groups = [];
  for (const [type, n] of w0.groups) { const g = groups.find((x) => x.type === type); if (g) g.n += n; else groups.push({ type, n }); }
  // At most three kinds of foe on the plaque, the boss and the biggest groups first; the rest as "+N".
  groups.sort((a, b) => (ENEMIES[b.type].boss ? 1e6 : b.n) - (ENEMIES[a.type].boss ? 1e6 : a.n));
  const more = groups.length > 3 ? groups.splice(3).reduce((m, g) => m + g.n, 0) : 0;
  // A strip along the gate's own row, which holds no places to build. Upright the row runs across
  // the screen; when the board is turned it runs up or down, so the strip stands on end.
  const [gx, gy] = toScreen(...cellCenter(...GATE));
  const [nx, ny] = toScreen(...cellCenter(GATE[0] - 1, GATE[1]));
  const vert = Math.abs(ny - gy) > Math.abs(nx - gx);
  let x, y, w, h;
  const slots = groups.length + (more ? 1 : 0);
  // It starts a cell and a half up the road from the gate, so the way in itself stays in view
  // (Eric, 23 Dec: the plaque hid the road's entry on his iPad).
  const GAP = 60 * scale;
  if (!vert) {
    w = 122 + slots * 60 + (groups.some((g) => ENEMIES[g.type].boss) ? 14 : 0); h = 46;
    x = nx < gx ? gx - GAP - w : gx + GAP; y = gy - h / 2;
  } else {
    w = 56; h = 62 + slots * 50;
    x = gx - w / 2; y = ny < gy ? gy - GAP - h : gy + GAP;
  }
  x = Math.max(6, Math.min(vw - w - 6, x)); y = Math.max(6, Math.min(vh - h - 6, y));
  return { x, y, w, h, vert, groups, more, label: pw.label, boss: !!w0.boss };
}
function plaqueTap() {
  if (S.phase === 'prep') { logWaveStart(); startWave(S); close(); return; }
  if (canCallEarly(S)) { logWaveEnd('called the next wave early'); if (callEarly(S)) { logWaveStart(); renderSheet(); } }
}
function drawPlaque() {
  const p = plaque();
  if (!p) return;
  ctx.save();
  try { paintPlaque(p); } finally { ctx.restore(); }
}
function paintPlaque(p) {
  const now = performance.now(), pulse = 0.5 + 0.5 * Math.sin(now / 320);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); };
  // A carved board: dark wood, a gold rim that breathes, an inner bevel. A boss wave rims in red.
  ctx.save();
  ctx.shadowColor = p.boss ? `rgba(200,70,40,${0.35 + 0.35 * pulse})` : `rgba(240,190,90,${0.25 + 0.3 * pulse})`; ctx.shadowBlur = 10 + 6 * pulse;
  const wood = p.vert ? ctx.createLinearGradient(p.x, 0, p.x + p.w, 0) : ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  wood.addColorStop(0, '#5a3d24'); wood.addColorStop(0.5, '#3b2716'); wood.addColorStop(1, '#2a1b0f');
  rr(p.x, p.y, p.w, p.h, 12); ctx.fillStyle = wood; ctx.fill();
  ctx.restore();
  const rim = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  rim.addColorStop(0, p.boss ? '#f0a080' : '#f6d98a'); rim.addColorStop(1, p.boss ? '#8a2f1c' : '#9a6a24');
  rr(p.x + 1, p.y + 1, p.w - 2, p.h - 2, 11); ctx.strokeStyle = rim; ctx.lineWidth = 2; ctx.stroke();
  rr(p.x + 4.5, p.y + 4.5, p.w - 9, p.h - 9, 8); ctx.strokeStyle = 'rgba(255,220,150,0.16)'; ctx.lineWidth = 1; ctx.stroke();
  const early = p.label.startsWith('Call');
  // The send seal: a gold medallion with a horn's arrow, the one thing on the board to press.
  const mc = p.vert ? [p.x + p.w / 2, p.y + 21] : [p.x + 24, p.y + p.h / 2], mr = 14;
  ctx.save();
  ctx.beginPath(); ctx.arc(mc[0], mc[1], mr + 3 + 2 * pulse, 0, Math.PI * 2); ctx.fillStyle = `rgba(246,210,120,${0.18 + 0.2 * pulse})`; ctx.fill();
  const gold = ctx.createRadialGradient(mc[0] - 4, mc[1] - 5, 2, mc[0], mc[1], mr);
  gold.addColorStop(0, '#fff0b8'); gold.addColorStop(0.55, '#e6b14c'); gold.addColorStop(1, '#a8701f');
  ctx.beginPath(); ctx.arc(mc[0], mc[1], mr, 0, Math.PI * 2); ctx.fillStyle = gold; ctx.fill();
  ctx.strokeStyle = '#5a3a12'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#3a220c';
  if (early) { ctx.font = 'bold 12px Lilita, Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('+', mc[0], mc[1] + 4.5); }
  else { ctx.beginPath(); ctx.moveTo(mc[0] - 4, mc[1] - 6.5); ctx.lineTo(mc[0] + 7, mc[1]); ctx.lineTo(mc[0] - 4, mc[1] + 6.5); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 2; ctx.shadowOffsetY = 1;
  if (!p.vert) {
    const [l1, l2] = early ? ['Call early', p.label.slice(11)] : ['Next wave', 'Send'];
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8c77a'; ctx.font = 'bold 9.5px Nunito, sans-serif'; ctx.fillText(l1.toUpperCase(), p.x + 43, p.y + 17, 62);
    ctx.fillStyle = '#fbf1da'; ctx.font = '16px Lilita, Nunito, sans-serif'; ctx.fillText(l2, p.x + 43, p.y + 33);
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbf1da'; ctx.font = '12px Lilita, Nunito, sans-serif';
    ctx.fillText(early ? p.label.slice(11) : 'Send', p.x + p.w / 2, p.y + 48);
  }
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  // a thin gold rule between the seal and the foes
  ctx.strokeStyle = 'rgba(224,176,74,0.35)'; ctx.lineWidth = 1; ctx.beginPath();
  if (p.vert) { ctx.moveTo(p.x + 10, p.y + 56); ctx.lineTo(p.x + p.w - 10, p.y + 56); } else { ctx.moveTo(p.x + 110, p.y + 9); ctx.lineTo(p.x + 110, p.y + p.h - 9); }
  ctx.stroke();
  const bossAt = p.groups.findIndex((g) => ENEMIES[g.type].boss);
  const slot = (i) => ({ cx: p.vert ? p.x + p.w / 2 : p.x + 132 + i * 60 + (bossAt >= 0 && i > bossAt ? 14 : 0), cy: p.vert ? p.y + 58 + 16 + i * 50 : p.y + p.h / 2 });
  if (p.more) {
    const { cx, cy } = slot(p.groups.length);
    ctx.fillStyle = 'rgba(239,228,204,0.75)'; ctx.font = 'bold 11px Nunito, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('+' + p.more, cx, cy + 4);
  }
  p.groups.forEach((g, i) => {
    const { cx, cy } = slot(i);
    const boss = ENEMIES[g.type].boss;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fillStyle = boss ? 'rgba(150,50,36,0.7)' : 'rgba(239,228,204,0.16)'; ctx.fill(); ctx.clip();
    foeBadge(g.type, cx, cy, 15);
    ctx.restore();
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = boss ? 'rgba(236,120,90,0.95)' : '#d9a947'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f4ead6'; ctx.font = 'bold 12px Nunito, sans-serif';
    const t = boss ? 'Boss' : '\u00D7' + g.n; // a boss is named as one, not marked with a lone "!"
    if (boss) ctx.fillStyle = '#f0a080';
    if (p.vert) { ctx.textAlign = 'center'; ctx.font = 'bold 11px Nunito, sans-serif'; ctx.fillText(t, cx, cy + 27); }
    else { ctx.textAlign = 'left'; ctx.fillText(t, cx + 17, cy + 4); }
  });
}

// ---------- foes: the first sight of each, and the Reeve's ledger ----------
// The lines are drafts.
const FOES = {
  processed: { line: 'People once, taken and sent walking. Slow and many, and they do not stop.', tip: 'Any tower turns them back.' },
  deserter: { line: "Men who ran from Wellon with Breck and kept their knives. Quick on their feet.", tip: 'Each one that reaches the hearth steals 15 crowns.' },
  auger: { line: 'Brown birds the size of a man. They walk, then take wing over a stretch of road.', tip: "Signal bursts miss them in the air, unless you buy fowlers' nets." },
  golem: { line: 'Rough stone, woken and sent down the road. Slow, heavy and hard to hurt.', tip: "Light arrows chip at them. Bolts, fire and masons' hammers break stone." },
  breck: { line: 'Lord Breck, come for his cut of the crossing. He can be sent home, not ended.', tip: 'Puts out 5 embers and takes 60 crowns if he reaches the hearth.' },
  greatauger: { line: 'A great brown Auger out of the hills, calling its flight as it comes.', tip: 'Calls two more Augers every 7 seconds, and flies now and then.' },
  dreid: { line: 'Dreid, walking with the stone behind.', tip: 'Calls up a golem every 9 seconds. Armored.' },
  vile: { line: 'Vile, in dark armor, at the end of the year.', tip: 'Calls the Processed as it comes. The hardest to turn.' },
  hound: { line: 'Dogs from the gray country, thin as rope. They come in a rush, a dozen at a time.', tip: 'Fast and frail: signal bursts and ember rain catch the whole pack.' },
  mender: { line: 'Hooded, quiet, walking among the others. Where it passes, wounds close.', tip: 'Every second or two it mends the foes near it. Frail itself: catch it early, before the crowd around it.' },
  ironclad: { line: "Plate of hydrium, like Vile's own, on someone who was a farmer once.", tip: 'Armor 4: light arrows barely scratch it. Bolts pierce it and fire burns through.' },
  shade: { line: 'Something the Wither left on the road: you see the grass bend, and then nothing.', tip: 'Unseen until it is close to a tower or your hero, or in a lamplighter\'s light. Signal bursts and spells hit it anyway, and a hit shows it for a few seconds.' },
};
HAM.seen = HAM.seen || {};
const brokenArt = {};
const PAINTED = { processed: 'pt-processed', deserter: 'pt-deserter', auger: 'pt-auger', golem: 'pt-golem',
  breck: 'pt-breck', greatauger: 'pt-greatauger', dreid: 'pt-dreid', vile: 'pt-vile' };
function portrait(type, size = 64) {
  if (PAINTED[type] && !brokenArt[type]) {
    const img = el('img', { class: 'foepic painted', src: `art/${PAINTED[type]}.webp`, alt: '', style: `width:${size}px;height:${size}px` });
    // If the painting doesn't load, swap in the drawn foe rather than show a broken picture.
    if (img.addEventListener) img.addEventListener('error', () => { brokenArt[type] = true; if (img.replaceWith) img.replaceWith(portrait(type, size)); });
    return img;
  }
  const c = document.createElement('canvas');
  const d = typeof window !== 'undefined' && window.devicePixelRatio ? Math.min(3, window.devicePixelRatio) : 2;
  c.width = size * d; c.height = size * d;
  c.setAttribute('class', 'foepic');
  c.setAttribute('style', `width:${size}px;height:${size}px`);
  const g = c.getContext('2d');
  if (!g) return c;
  const was = ctx;
  ctx = g;
  try {
    const boss = ENEMIES[type].boss;
    const k = (size / 40) * (boss ? 0.8 : 1.15) * d;
    g.setTransform(k, 0, 0, k, (size / 2) * d, size * 0.6 * d);
    drawEnemy({ type, x: 0, y: 0, hp: 1, maxHp: 1, stun: 0, hit: 0, bob: 0, air: 0, d: 0, seen: true }, 0);
  } catch { /* a picture is nice, not needed */ } finally { ctx = was; }
  return c;
}
const foeFacts = (type) => {
  const d = ENEMIES[type];
  const f = [`Life ${d.hp}`, `Speed ${d.speed}`, `Harm ${d.harm} ${d.harm === 1 ? 'ember' : 'embers'}`];
  if (d.armor) f.push(`Armor ${d.armor}`);
  return f.join(' · ');
};
const foeName = (type) => (ENEMIES[type].boss ? ENEMIES[type].name : ENEMIES[type].plural.replace(/^./, (x) => x.toUpperCase()));
const foeEl = document.getElementById('foe');
let foeTimer = 0;
// The foe nearest the point, if one is close enough to have been meant.
function foeAt(wx, wy) {
  let best = null, bd = 18;
  for (const e of S.enemies) {
    if (e.dead || e.hp <= 0 || unseen(e)) continue;
    const big = ENEMIES[e.type].boss ? 2 : 1, dd = Math.hypot(e.x - wx, e.y - 8 - wy) / big;
    if (dd < bd) { bd = dd; best = e; }
  }
  return best;
}
// A small card for a tapped foe: its name, life left and what it does; tap it for the ledger.
let inspectShown = '';
function inspect(e) {
  inspectFoe = e; inspectShown = '';
  foeTimer = performance.now();
  renderInspect();
}
function renderInspect() {
  if (!foeEl) return;
  const e = inspectFoe;
  if (!e) return;
  if (e.dead || e.hp <= 0 || !S.enemies.includes(e) || performance.now() - foeTimer > 8000) { inspectFoe = null; foeEl.hidden = true; return; }
  const d = ENEMIES[e.type], hp = Math.max(0, Math.ceil(e.hp)), want = e.type + hp + (e.stun > 0 ? 's' : '');
  if (want === inspectShown && !foeEl.hidden) return;
  inspectShown = want;
  const facts = [`Speed ${d.speed}`, `Harm ${d.harm} ${d.harm === 1 ? 'ember' : 'embers'}`];
  if (d.armor) facts.push(`Armor ${d.armor}`);
  if (d.boss) facts.push('Boss');
  foeEl.replaceChildren(el('button', { class: 'foetoast foelook', on: () => { inspectFoe = null; openFoe(e.type); } }, [
    portrait(e.type, 56),
    el('span', { class: 'otext' }, [
      el('span', { class: 'oname', text: d.name }),
      el('span', { class: 'olife' }, [el('span', { class: 'olifebar' }, [el('i', { style: `width:${Math.round(100 * hp / e.maxHp)}%` })]), el('span', { class: 'olifen', text: `${hp} of ${Math.round(e.maxHp)}` })]),
      el('span', { class: 'ofact', text: facts.join(' · ') + (e.stun > 0 ? ' · stunned' : '') }),
    ]),
  ]));
  foeEl.hidden = false;
}
function checkFoes() {
  if (inspectFoe) { renderInspect(); return; }
  for (const e of S.enemies) {
    if (HAM.seen[e.type]) continue;
    HAM.seen[e.type] = true;
    store.set(HAMLET_KEY, HAM);
    if (ENEMIES[e.type].boss || !foeEl) continue; // bosses have their own card
    foeEl.replaceChildren(el('button', { class: 'foetoast', on: () => openFoe(e.type) }, [
      portrait(e.type, 64),
      el('span', { class: 'otext' }, [el('span', { class: 'kick', text: 'New foe' }), el('span', { class: 'oname', text: foeName(e.type) }), el('span', { class: 'oblurb', text: 'Tap to read' })]),
    ]));
    foeEl.hidden = false;
    foeTimer = performance.now();
  }
  if (foeEl && !foeEl.hidden && performance.now() - foeTimer > (wide ? 9000 : 6000)) foeEl.hidden = true;
}
function foeEntry(type) {
  const met = !!HAM.seen[type];
  return el('div', { class: 'foe' + (met ? '' : ' unmet') }, [
    met ? portrait(type, 76) : el('span', { class: 'foepic q', text: '?' }),
    el('span', { class: 'otext' }, met ? [
      el('span', { class: 'oname', text: foeName(type) }),
      el('span', { class: 'oblurb', text: FOES[type].line }),
      el('span', { class: 'ofact', text: foeFacts(type) }),
      el('span', { class: 'oblurb tipline', text: FOES[type].tip }),
    ] : [el('span', { class: 'oname', text: 'Not met yet' }), el('span', { class: 'oblurb', text: 'Turn it back once and it goes in the ledger.' })]),
  ]);
}
let pausedBeforeFoe = false;
function openFoe(type) {
  if (foeEl) foeEl.hidden = true;
  pausedBeforeFoe = paused;
  setPaused(true);
  overlay.replaceChildren(el('div', { class: 'panel' }, [
    el('p', { class: 'kicker', text: "The Reeve's ledger" }),
    el('h1', { text: foeName(type) }),
    foeEntry(type),
    el('button', { class: 'primary', text: 'Back to the road', on: () => { overlay.hidden = true; setPaused(pausedBeforeFoe); } }),
  ]));
  overlay.hidden = false;
}
function showLedger(back) {
  sound.play('book');
  const kinds = Object.keys(FOES);
  overlay.replaceChildren(dialog({ kicker: 'What walks the road', title: "The Reeve's ledger", close: back, body: [
    el('p', { class: 'stats', text: `Met ${kinds.filter((k) => HAM.seen[k]).length} of ${kinds.length}` }),
    el('div', { class: 'ledger' }, kinds.map(foeEntry)),
  ], foot: [el('button', { class: 'primary', text: 'Back to the hamlet', on: back })] }));
  overlay.hidden = false;
}
const ledgerCount = () => `${Object.keys(FOES).filter((k) => HAM.seen[k]).length} of ${Object.keys(FOES).length}`;

// ---------- loop ----------

let last = performance.now();
let abilityShown = null;
let lastCrowns = -1;
let lastEarly = false;
// The field is drawn no faster than 60 times a second (a 120 Hz iPad would otherwise draw it twice as often), and only
// about 15 times a second while a screen such as the title, the hamlet or a menu covers it outside a wave, when
// nothing behind it moves. Eric's iPad ran hot and drained while playing (23 Dec).
let lastStep = 0, lastDraw = 0;
function frame(now) {
  if (crashed) return;
  if (now - lastStep >= 15.5) {
    lastStep = now;
    try { step(now); } catch (err) { showCrash(err); return; }
  }
  requestAnimationFrame(frame);
}
const END_WAIT = 2600; // ms the held call stays on the field before the season's card
let endWait = null;
function step(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if ((overlay.hidden || S.phase === 'wave') && !paused) {
    // Heroes you didn't choose may turn up as cameos: the ones that have joined you, and only with a hero of your own.
    if (S.cameos === undefined) S.cameos = S.hero ? HERO_ORDER.filter((k) => k !== S.hero.kind && heroOpen(k)) : [];
    for (let i = 0; i < speed; i++) update(S, dt); // small steps, so fast play stays accurate
  } else if (S.shake) S.shake = Math.max(0, S.shake - dt * 3); // a held field doesn't go on shaking behind a card (Eric, 26 Dec)
  // A season or the year held: the "held" call shows and fades on the field before the card comes (Eric, 26 Dec).
  if (endWait && now >= endWait.at) { const fn = endWait.fn; endWait = null; fn(); }
  if (laterBarks.length && !S.events.length) barkFrom([]); // a line waiting its beat
  // Halfway through each season of the year, a short scene on the road (v0.40's story thread).
  if (S.mode === 'season' && !S.stage && !S.night && S.replay === undefined && S.phase === 'prep' && S.wave === Math.floor(waves() / 2) && overlay.hidden && !paused) {
    const id = 'mid' + S.season;
    if (SCENES[id] && !midTried[id]) { midTried[id] = true; selected = null; scene(id, () => { overlay.hidden = true; renderSheet(); }); }
  }
  if (S.events.length) {
    const has = (type) => S.events.some((e) => e.type === type);
    const ended = has('won') || has('lost');
    const roadDone = has('roaddone'), market = has('market'), bossCard = has('bosscard'), seasonEnd = has('seasonend');
    sound.fromEvents(S.events);
    barkFrom(S.events);
    if (has('leak')) bump(hud.embers, 'hurt');
    if (has('capstone') && sound.play) sound.play('levelup');
    if (has('bossenter') && S.boss) bossBanner(S.boss.type);
    // A short buzz when the hearth is hit, a longer one for a boss. Turned off in Settings.
    if (buzzOn && typeof navigator !== 'undefined' && navigator.vibrate) {
      const leak = S.events.find((e) => e.type === 'leak');
      if (leak) { try { navigator.vibrate(leak.boss ? [80, 60, 160] : 40); } catch { /* not allowed */ } }
    }
    S.events.length = 0;
    persist();
    if (roadDone) { painting = false; renderSheet(); }
    if (ended) logWaveEnd(has('won') ? 'held, run won' : 'hearth went out');
    else if (market || seasonEnd) logWaveEnd(seasonEnd ? 'held, season over' : 'held');
    if (market && !ended) showMarket();
    if (bossCard) showBossCard();
    if (seasonEnd) { selected = null; renderSheet(); const sn = S.season; endWait = { at: now + END_WAIT, fn: () => scene('held' + sn, showSeasonEnd) }; }
    if (ended) {
      selected = null; renderSheet();
      if (S.phase === 'won') endWait = { at: now + END_WAIT, fn: () => { if (!S.night) scene('yearheld', showEnd); else showEnd(); } };
      else showEnd();
    }
  }
  flyCoins();
  if (overlay.hidden && sound.hasMusic()) {
    // "It's Only a Game" from the moment a wave is sent; "Still Burning Strong" at all other times.
    const fight = S.phase === 'wave';
    const own = 'battle-' + (S.night ? 'night' : S.stage || 's' + S.season);
    const place = fight ? (S.boss && sound.TRACKS.boss ? 'boss' : sound.TRACKS[own] ? own : 'battle') : 'calm';
    // The battle music starts from its top (37 s into the song) on each season's first wave, and
    // carries on from where it left off on the waves after (Eric, 19 Dec).
    sound.music(place, { fromStart: fight && S.wave === 0 });
  }
  const early = canCallEarly(S);
  if (early !== lastEarly) { lastEarly = early; renderSheet(); }
  if (S.crowns !== lastCrowns && selected) renderPop();
  else if (selected && selected.tower && hasAbility(selected.tower)) {
    const st = abilityReady(S, selected.tower) ? 'r' : S.phase + Math.ceil(abilityLeft(S, selected.tower));
    if (st !== abilityShown) { abilityShown = st; renderPop(); }
  }
  placePop();
  checkTip();
  runCoach();
  checkFoes();
  renderSpells();
  lastCrowns = S.crowns;
  renderHud();
  const covered = !overlay.hidden && !(S.phase === 'wave' && !paused);
  if (!covered || now - lastDraw >= 66) { lastDraw = now; render(); }
}
requestAnimationFrame(frame);

// Offline support. Only where the browser allows it, so a preview without it still runs.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  try { navigator.serviceWorker.register('./sw.js').catch(() => {}); } catch { /* not allowed here */ }
}


// For checks in a test browser only (?debug in the address): a look at the running game.
try { if (typeof location !== 'undefined' && /[?&]debug\b/.test(location.search || '')) window.__dtr = { get S() { return S; }, toScreen, cellCenter, showCameoCard, cameoDeed, showTalents, showHamlet, showHeroes, showSheet, readSave, saveFileText, build, upgrade, startWave, renderPop, get endWait() { return endWait; }, sel: (t) => { selected = { tower: t }; renderSheet(); } }; } catch { /* not a browser */ }
