// Defend the Realm: game rules with no drawing, so they can be tested on their own.

export const VERSION = '0.56.0';
export const W = 360;
export const H = 640;

// The board is a grid. The road runs from the gate in the north-east corner to
// the hearth in the south-west. In the season it is a fixed road; in road mode
// (kept for a later bonus mode) the player lays it one tile at a time.
export const COLS = 9;
export const ROWS = 14;
export const CELL = 40;
export const TOP = 40; // board starts this far down the 360 x 640 field
export const GATE = [8, 0];
export const HEARTH = [1, 13];
// The fixed Greenrise road, as moves from the gate: [direction, tiles].
export const FIXED_ROAD = [['L', 7], ['D', 3], ['R', 6], ['D', 4], ['L', 5], ['D', 3], ['L', 1], ['D', 3]];
// Marked squares where towers can stand on the Greenrise road, and three more
// at a time that the market can clear. Road mode keeps the whole board open.
export const BUILD_SPOTS = [[2, 2], [4, 2], [6, 2], [6, 4], [6, 6], [3, 5], [3, 8], [0, 11]];
export const EXTRA_SPOTS = [[4, 4], [5, 8], [2, 12], [0, 5], [8, 5], [4, 10]];
// Ground cleared as later seasons turn, three at a time.
export const SEASON_SPOTS = [[2, 1], [1, 9], [2, 11], [5, 6], [3, 4], [8, 6]];
// Each season the road takes a new line across the Reach, so each season plays differently.
// Greenrise keeps the first road. The lines are drafts.
export const SEASON_ROADS = [
  FIXED_ROAD,
  [['L', 3], ['D', 5], ['L', 4], ['D', 4], ['R', 6], ['D', 4], ['L', 6]],
  [['D', 2], ['L', 6], ['D', 3], ['R', 5], ['D', 3], ['L', 4], ['D', 3], ['L', 2], ['D', 2]],
  [['L', 4], ['D', 3], ['R', 3], ['D', 3], ['L', 6], ['D', 3], ['R', 4], ['D', 4], ['L', 4]],
];
export const ROAD = {
  tiles: 36, // tiles in hand, counting the gate's own tile
  refund: 4, // crowns for each tile left unused
};

export const TOWERS = {
  watch: {
    name: 'Watch post', cost: 40, range: 95, cooldown: 0.8, damage: 4,
    blurb: 'Steady arrows at the foremost enemy',
    upgrade: { cost: 50, name: 'Iron-tipped', range: 105, damage: 7, blurb: 'Harder arrows, a little further' },
    masters: [{ cost: 120, name: 'Yew longbows', range: 115, damage: 12, cooldown: 0.7, blurb: 'Long bows of hill yew: hard, fast arrows' }, { cost: 120, name: 'Fire arrows', range: 105, damage: 8, burn: { dps: 6, time: 2.5 }, blurb: 'Arrows that set their mark burning; fire ignores armor' }],
  },
  signal: {
    name: 'Signal tower', cost: 50, range: 80, cooldown: 2.4, damage: 3, stun: 1.3,
    blurb: 'A burst that stuns everything nearby',
    upgrade: { cost: 50, name: 'Louder bolts', range: 90, damage: 5, stun: 1.8, blurb: 'Longer stun, wider burst' },
    masters: [{ cost: 110, name: 'The great horn', range: 100, damage: 9, stun: 2.2, blurb: 'A blast that holds the whole road still' }, { cost: 110, name: 'Ringing bells', range: 90, damage: 7, stun: 1.5, cooldown: 1.3, blurb: 'Shorter stuns, rung nearly twice as often' }],
  },
  ballista: {
    name: 'Bone ballista', cost: 70, range: 150, cooldown: 2.6, damage: 18, bolt: true, pierce: 3,
    blurb: 'Slow, heavy bolts at the toughest enemy in reach',
    upgrade: { cost: 60, name: 'Twisted sinew', range: 165, damage: 30, blurb: 'Heavier bolts, longer reach' },
    masters: [{ cost: 150, name: 'Hill-iron bolts', range: 180, damage: 52, pierce: 4, blurb: 'Iron heads that punch through four' }, { cost: 140, name: 'Swift windlass', range: 170, damage: 34, cooldown: 1.5, blurb: 'Lighter bolts, loosed nearly twice as fast' }],
  },
  // A third level, "master", opens from Goldturn on (MASTER_FROM), and comes as a choice of two paths.
  // Their numbers and names are drafts too.
  // The three below come from the market. Their numbers and names are drafts.
  forge: {
    name: 'Ember forge', cost: 75, range: 90, cooldown: 1.6, damage: 3, burn: { dps: 4, time: 3 },
    blurb: 'Throws embers that set the foremost enemy burning; fire ignores armor',
    upgrade: { cost: 60, name: 'Second anvil', range: 100, damage: 5, burn: { dps: 8, time: 3.5 }, blurb: 'Hotter fire that burns longer' },
    masters: [{ cost: 130, name: 'Great bellows', range: 110, damage: 8, burn: { dps: 15, time: 4 }, blurb: 'White-hot embers' }, { cost: 130, name: 'Ember rain', range: 100, damage: 5, burn: { dps: 9, time: 3 }, splash: 40, blurb: 'Embers burst and set everything close by burning' }],
  },
  cairn: {
    name: "Keepers' cairn", cost: 60, range: 85, aura: 0.25,
    blurb: 'Towers nearby reload a quarter faster',
    upgrade: { cost: 50, name: 'Lantern canopy', range: 95, aura: 0.4, blurb: 'Towers nearby reload 40% faster' },
    masters: [{ cost: 110, name: 'Standing stones', range: 105, aura: 0.55, blurb: 'Towers nearby reload 55% faster' }, { cost: 110, name: 'Wide circle', range: 140, aura: 0.35, blurb: 'Reaches towers much further off: they reload 35% faster' }],
  },
  lamp: {
    name: "Lamplighter's post", cost: 55, range: 80, slow: 0.3,
    blurb: 'Enemies in its light walk 30% slower, and Augers there cannot take off',
    upgrade: { cost: 45, name: 'Crown of lanterns', range: 95, slow: 0.45, blurb: 'Brighter light: 45% slower' },
    masters: [{ cost: 100, name: 'The beacon', range: 110, slow: 0.55, blurb: 'A light seen for miles: 55% slower' }, { cost: 100, name: 'Searching lanterns', range: 95, slow: 0.35, expose: 0.25, blurb: 'Enemies in its light walk 35% slower and take a quarter more harm' }],
  },
  // The garrison sends militiamen to stand on the nearest stretch of road in reach. Each holds one walker
  // (not bosses, not Augers in the air) and fights it; a man who falls comes back after `respawn` seconds.
  // Its numbers and names are drafts.
  garrison: {
    // v0.56 (Eric, 26 Dec): the men can be moved along the road in reach, and the master paths are a
    // choice of men who hold the road or bowmen who shoot; all a little weaker than before. Drafts.
    name: 'Village garrison', cost: 65, range: 75, men: 2, mhp: 27, mdps: 5.5, respawn: 8,
    blurb: 'Sends militiamen to hold the road; each stops one walker and fights it. Move them along the road in reach',
    upgrade: { cost: 55, name: 'Pikes and shields', men: 3, mhp: 40, mdps: 7.5, blurb: 'Three men, tougher and harder-hitting' },
    masters: [{ cost: 120, name: 'Old soldiers', men: 3, mhp: 80, mdps: 12.5, blurb: 'Veterans who hold the road, even golems, a long while' }, { cost: 120, name: 'Bowmen', men: 3, mhp: 40, mdps: 7, respawn: 6, bows: 70, blurb: 'Three bowmen on the road: they hold no one, but shoot whatever comes within 70' }],
  },
};
export const PASSIVE = { cairn: true, lamp: true }; // towers that never shoot
export const POSTED = { garrison: true }; // towers that send men onto the road instead of shooting
export const MASTER_FROM = 1;
// Mastery: a fourth level on top of either master path, from Ironmonth on (MASTERY_FROM).
// One for every tower and path, at 60% of the master's price. Numbers are drafts.
export const MASTERY_FROM = 2;
// v0.54 (Eric, 24 Dec: fully upgrading a few towers beat building many): master paths cost 15% more
// and mastery three quarters of the master's price, up from three fifths. Drafts.
export const MASTER_COST = 1.15;
export const MASTERY = { name: 'Mastery', share: 0.75, dmg: 0.25, range: 0.1, rate: 0.1, aura: 0.1, slow: 0.08, men: 0.3,
  blurb: 'Its crew know every trick now: a quarter harder, a tenth further and a tenth faster' };
export const masteryOf = (t) => (t.level > 2 ? { name: `Mastery: ${TOWERS[t.kind].masters[t.path || 0].name}`, cost: Math.round(TOWERS[t.kind].masters[t.path || 0].cost * MASTERY.share), blurb: MASTERY.blurb, mastery: true } : null);

// Tower abilities: a master tower (level 3 and up) has one thing it can do on a tap, during a wave,
// then must wait `cool` seconds. Every wave starts with them ready. Names, numbers and blurbs are drafts.
export const ABILITY_FROM = 3;
export const ABILITIES = {
  watch: { name: 'Hail of arrows', cool: 22, icon: '➶', blurb: 'Five arrows at once at the five foremost foes in reach, each twice as hard' },
  signal: { name: 'Alarm bell', cool: 28, icon: '🔔', blurb: 'Every foe in reach stands still for 3 seconds, bosses for 1, fliers too' },
  ballista: { name: 'Grapple bolt', cool: 30, icon: '⚓', blurb: 'A hooked bolt at the strongest foe in reach: three times as hard, and it drags back down the road' },
  forge: { name: 'Firepit', cool: 32, icon: '🔥', blurb: 'Every foe in reach catches fire, 14 a second for 5 seconds' },
  cairn: { name: "Keepers' chant", cool: 38, icon: '♪', blurb: 'For 6 seconds towers in reach reload twice as fast' },
  lamp: { name: 'Flare', cool: 30, icon: '✺', blurb: 'For 8 seconds every foe in reach takes half again as much harm and cannot fly' },
  garrison: { name: 'Call to arms', cool: 30, icon: '⚑', blurb: 'Every man is back on his feet at full strength, and hits twice as hard for 8 seconds' },
};
export const hasAbility = (t) => !!ABILITIES[t.kind] && t.level >= ABILITY_FROM;
export const abilityLeft = (S, t) => Math.max(0, (t.abAt || 0) - S.time);
export const abilityReady = (S, t) => hasAbility(t) && S.phase === 'wave' && abilityLeft(S, t) <= 0;
export function useAbility(S, t) {
  if (!abilityReady(S, t)) return false;
  const ab = ABILITIES[t.kind], d = stats(t, S), k = t.level > 3 ? 1.25 : 1;
  const inReach = S.enemies.filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= d.range);
  if (t.kind === 'watch') {
    if (!inReach.length) return false;
    for (const e of [...inReach].filter((x) => !unseen(x)).sort((a, b) => b.d - a.d).slice(0, 5)) S.shots.push({ x: t.x, y: t.y - 10, px: t.x, py: t.y - 10, target: e, damage: d.damage * 2, pierce: d.pierce, burn: d.burn, by: t });
  } else if (t.kind === 'signal') {
    if (!inReach.length) return false;
    for (const e of inReach) stunFoe(e, ENEMIES[e.type].boss ? 1 : 3 * k);
  } else if (t.kind === 'ballista') {
    if (!inReach.length) return false;
    const e = inReach.reduce((a, b) => (b.hp > a.hp ? b : a));
    const boss = !!ENEMIES[e.type].boss;
    if (!boss) { e.d = Math.max(0, e.d - 70); e.heldBy = null; e.held = false; e.stun = Math.max(e.stun, 0.6); [e.x, e.y] = pointAt(S, e.d); }
    damage(S, e, d.damage * 3, (d.pierce || 0) + 2, t);
    S.fx.push({ type: 'ring', x: e.x, y: e.y, r: 22, t: 0 });
  } else if (t.kind === 'forge') {
    if (!inReach.length) return false;
    for (const e of inReach) e.burn = { dps: 14 * k, time: 5, by: t };
  } else if (t.kind === 'cairn') {
    t.chantUntil = S.time + 6 * k;
  } else if (t.kind === 'lamp') {
    t.flareUntil = S.time + 8 * k;
  } else if (t.kind === 'garrison') {
    for (const m of musterOf(t, S)) { m.hp = d.mhp; m.down = 0; }
    t.rallyUntil = S.time + 8 * k;
  }
  t.abAt = S.time + ab.cool;
  S.fx.push({ type: 'ring', x: t.x, y: t.y, r: d.range, t: 0, fire: t.kind === 'forge', gold: true });
  S.texts.push({ x: t.x, y: t.y - 30, text: ab.name, t: 0 });
  S.events.push({ type: 'ability', kind: t.kind });
  if (S.deedsRun) S.deedsRun.abilities = (S.deedsRun.abilities || 0) + 1;
  return true;
}

// Heroes: principals of Wellon who stand on the road beside the towers. Erwin Teluron, the blacksmith
// of Dove's Landing (from the story bible), is the first. His numbers, his skill and its name are drafts.
export const HEROES = {
  erwin: {
    name: 'Erwin Teluron', title: 'The blacksmith', hp: 210, dps: 19, holds: 2, sheet: { str: 10, agi: 3, lore: 2 }, reach: 85, boost: 0.15, respawn: 14, regen: 10, speed: 110,
    blurb: 'Holds two walkers on the road and fights them with his hammer. Towers near him reload 15% faster, for his steel never breaks.',
    skill: { name: 'Split the ember', icon: 'ic-sk-ember', cool: 45, time: 7, power: 0.5, burst: 30, radius: 55,
      blurb: 'Embers burst around him, and for 7 seconds towers near him hit half again as hard' },
    levels: 5, killsPer: 10, // a level for every 10 foes he turns back, up to 5
  },
  // Gideon Castell, the Last Forestman (story bible: oaken longbow, the sword Thenmore, forestmen known
  // for camouflage). He holds one walker with his sword and shoots from the road when none is on him.
  gideon: {
    name: 'Gideon Castell', title: 'The Last Forestman', hp: 120, dps: 7, holds: 1, sheet: { str: 5, agi: 8, lore: 2 }, reach: 0, boost: 0, respawn: 12, regen: 8, speed: 130,
    shoot: { range: 125, damage: 9, cooldown: 0.8 },
    blurb: 'Shoots his oaken longbow at the foremost foe in reach, and holds one walker with his sword when it reaches him.',
    skill: { name: 'Out of the trees', kind: 'volley', cool: 40, time: 5, burst: 22, radius: 110, slow: 0.4,
      blurb: 'A rain of arrows on every foe in his reach; they walk 40% slower for 5 seconds' },
    levels: 5, killsPer: 12,
  },
};
// Three more principals (v0.31). Their numbers, skills and skill names are drafts; Simonus is the
// bard (Eric's portrait-bard), Pike Daggert the forger, and The Fox, a masked thief (story bible).
Object.assign(HEROES, {
  simonus: {
    name: 'Simonus', title: 'The bard', hp: 100, dps: 5, holds: 1, sheet: { str: 2, agi: 5, lore: 8 }, reach: 95, boost: 0.2, respawn: 12, regen: 9, speed: 120,
    song: { range: 95, slow: 0.16 }, // slow = Lore × 2%
    blurb: 'Plays where the road bends: towers near the music reload a fifth faster, and foes near it walk 16% slower. Lore makes the song.',
    skill: { name: 'The ballad of the Reach', kind: 'song', cool: 42, time: 8, power: 0.6, burst: 6, radius: 95, stun: 1.5, icon: 'ic-sk-song',
      blurb: 'Every foe in reach stops to listen for a breath, and for 8 seconds towers near the bard hit 60% harder' },
    levels: 5, killsPer: 12,
  },
  pike: {
    name: 'Pike Daggert', title: 'The forger', hp: 200, dps: 13, holds: 3, sheet: { str: 7, agi: 3, lore: 3 }, reach: 0, boost: 0, respawn: 15, regen: 12, speed: 100,
    blurb: 'Five foot two and a half, and immovable: plants on the road with a cutlass and holds three walkers at once.',
    skill: { name: 'Broadside', kind: 'cannon', cool: 38, time: 0, burst: 60, radius: 70, stun: 0.8, icon: 'ic-sk-broadside',
      blurb: "The Wren's cannon fires down the road: heavy harm to every foe close by, and a moment of ringing ears" },
    levels: 5, killsPer: 10,
  },
  fox: {
    name: 'The Fox', title: 'Nobleman by day, thief by night', hp: 90, dps: 11, holds: 1, sheet: { str: 3, agi: 10, lore: 4 }, thief: 3, reach: 0, boost: 0, respawn: 10, regen: 8, speed: 185, dodge: 0.4, gaps: true,
    blurb: 'A thief, not a soldier: fast, slippery (dodges two blows in five), knives that find the gaps in armor, and every foe The Fox turns back leaves 3 crowns behind.',
    skill: { name: 'Smoke and knives', kind: 'smoke', cool: 34, time: 3, burst: 24, radius: 80, stun: 2, loot: 2, icon: 'ic-sk-smoke',
      blurb: 'Smoke over the road: every foe in reach stands lost for 2 seconds, nicked by a knife, and drops 2 crowns' },
    levels: 5, killsPer: 10,
  },
  // Eryss, warden of Greyveil (story bible: the twelfth warden of the Ward-Stone, reads the stars).
  // How a ward works on a road is Claude's draft.
  eryss: {
    name: 'Eryss', title: 'Warden of Greyveil', hp: 100, dps: 4, holds: 1, sheet: { str: 1, agi: 4, lore: 10 }, reach: 0, boost: 0, respawn: 13, regen: 10, speed: 115,
    ward: { range: 100, expose: 0.15 }, // expose = Lore × 1.5%
    blurb: 'A scholar of the stars, not a fighter: keeps a ward wherever she stands, and foes inside it take 15% more harm from everything. Lore makes the ward.',
    skill: { name: 'The cage is not the castle', kind: 'ward', cool: 40, time: 6, burst: 10, radius: 100, stun: 1, icon: 'ic-sk-ward', expose: 0.45, slow: 0.5,
      blurb: 'The ward closes: for 6 seconds every foe in it walks at half speed and takes 45% more harm' },
    levels: 5, killsPer: 12,
  },
});
// Erwin's skill icon is set on the skill itself (Eric's sheet 6).
HEROES.gideon.skill.icon = 'ic-sp-watch-r';
export const HERO_ORDER = ['erwin', 'gideon', 'simonus', 'pike', 'fox', 'eryss'];
// Hero ranks (Eric, 22 Dec: every hero open from the start, and the reward for playing moves onto
// the heroes). A rank lasts between years; it grows with the foes that hero turns back and the
// seasons held with them. The thresholds and the perks are Claude's drafts.
export const HERO_RANKS = [
  { xp: 0, name: 'Rank I', text: 'Where every hero starts' },
  { xp: 60, name: 'Rank II', text: '15% more life' },
  { xp: 160, name: 'Rank III', text: 'The skill comes back 15% sooner' },
  { xp: 300, name: 'Rank IV', text: '15% more harm' },
  { xp: 500, name: 'Rank V', text: 'The skill hits 40% harder and reaches 15% further' },
];
export const RANK_SEASON_XP = 25; // each season held with a hero; plus one for each foe they turn back
export const heroRankOf = (xp = 0) => { let r = 1; HERO_RANKS.forEach((k, i) => { if (xp >= k.xp) r = i + 1; }); return r; };
let RANKS = {}; // the hamlet's ranks, set by the game screen
export const setHeroRanks = (r) => { RANKS = r || {}; };
const rankOn = (S, k) => ((S && S.heroRanks) || RANKS)[k] || 1;
export const heroLevel = (h) => Math.min(HEROES[h.kind].levels, 1 + Math.floor((h.kills || 0) / HEROES[h.kind].killsPer));
export function heroStats(h, S) {
  const d = HEROES[h.kind], lv = heroLevel(h);
  const tal = (S && S.tal) || {};
  const extra = tal.apprentice ? 1 : 0;
  const rk = rankOn(S, h.kind);
  const life = (1 + (tal.heroLife || 0)) * (rk >= 2 ? 1.15 : 1), str = (1 + 0.15 * (lv - 1)) * (1 + (tal.heroStr || 0)) * (rk >= 4 ? 1.15 : 1);
  return {
    ...d, lv, rank: rk, maxhp: Math.round(d.hp * (1 + 0.15 * (lv - 1)) * life), dps: d.dps * str, boost: d.boost * (1 + extra),
    ...(rk >= 5 ? { skill: { ...d.skill, burst: d.skill.burst * 1.4, radius: Math.round(d.skill.radius * 1.15) } } : {}),
    cool: d.skill.cool * (extra ? 0.75 : 1) * (1 - (tal.heroSkill || 0)) * (rk >= 3 ? 0.85 : 1), respawn: d.respawn * (tal.heroBack ? 0.5 : 1), regen: d.regen * (tal.heroRegen ? 3 : 1),
    ...(d.shoot ? { shoot: { ...d.shoot, damage: d.shoot.damage * str } } : {}),
  };
}
export function makeHero(S, kind = 'erwin') {
  if (!HEROES[kind] || !S.path) return null;
  const d = Math.round(S.path.len * 0.5);
  const [x, y] = pointAt(S, d);
  return { kind, d, goal: d, x, y, hp: HEROES[kind].hp, down: 0, kills: 0, skillAt: 0, skillUntil: 0, dealt: 0, face: 1 };
}
export const heroUp = (S) => !!(S.hero && S.hero.hp > 0);
// Send the hero to the nearest point of road to (x, y). He walks there.
export function moveHero(S, x, y) {
  const h = S.hero;
  if (!h || h.hp <= 0 || !S.path || !['prep', 'wave', 'market', 'turned'].includes(S.phase)) return false;
  const near = nearestOnRoad(S, x, y);
  if (near.off > 50) return false;
  h.goal = Math.round(near.d);
  for (const e of S.enemies) if (e.heldBy === h) { e.heldBy = null; e.held = false; }
  S.events.push({ type: 'heromove' });
  return true;
}
export const heroSkillReady = (S) => heroUp(S) && S.phase === 'wave' && S.time >= (S.hero.skillAt || 0);
export const heroSkillLeft = (S) => (S.hero ? Math.max(0, (S.hero.skillAt || 0) - S.time) : 0);
export function heroSkill(S) {
  if (!heroSkillReady(S)) return false;
  const h = S.hero, hs = heroStats(h, S), sk = hs.skill;
  const mul = seasonOf(S).hpMul * hpMulOf(S);
  let looted = 0;
  for (const e of S.enemies) {
    if (e.dead || Math.hypot(e.x - h.x, e.y - h.y) > sk.radius) continue;
    const boss = ENEMIES[e.type].boss;
    damage(S, e, sk.burst * mul * (boss ? 0.5 : 1) * (1 + ((S.tal || {}).heroStr || 0)), 0, h);
    if (sk.slow && !e.dead) e.chill = { slow: sk.slow, time: sk.time };
    if (sk.stun && !e.dead) stunFoe(e, sk.stun * (ENEMIES[e.type].stunMul || 1));
    if (sk.loot) { S.crowns += sk.loot; looted += sk.loot; }
  }
  if (looted) S.texts.push({ x: h.x, y: h.y - 30, text: '+' + looted, t: 0, coin: true });
  if (sk.kind === 'ward') S.wardZone = { x: h.x, y: h.y, r: sk.radius, until: S.time + sk.time, expose: sk.expose, slow: sk.slow };
  h.skillUntil = S.time + sk.time;
  h.skillAt = S.time + hs.cool;
  S.fx.push({ type: sk.kind === 'volley' ? 'volley' : sk.kind === 'song' || sk.kind === 'smoke' ? 'ring' : 'emberfall', x: h.x, y: h.y, r: sk.radius, t: 0, gold: sk.kind === 'song', smoke: sk.kind === 'smoke' });
  S.shake = Math.max(S.shake, sk.kind === 'volley' || sk.kind === 'song' ? 0.2 : sk.kind === 'cannon' ? 0.7 : 0.4);
  S.events.push({ type: 'heroskill' });
  return true;
}
// Cameos: heroes you didn't choose turn up now and then in a wave (at most once a wave, from the
// second wave on), strike once with their skill where the foes are thickest at the front, say a line
// and go. S.cameos lists who may come; the game fills it in. Chance and timing are drafts.
export const CAMEO = { chance: 0.35, after: 8, stay: 5.5, strikeAt: 1.1, share: 0.8 };
function cameoStep(S, dt) {
  const c = S.cameo;
  if (c) {
    c.t += dt;
    if (!c.struck && c.t >= CAMEO.strikeAt) {
      c.struck = true;
      const sk = HEROES[c.kind].skill, mul = seasonOf(S).hpMul * hpMulOf(S);
      let hits = 0, felled = 0;
      for (const e of S.enemies) {
        if (e.dead || Math.hypot(e.x - c.x, e.y - c.y) > sk.radius) continue;
        const boss = ENEMIES[e.type].boss;
        hits++;
        damage(S, e, Math.max(sk.burst, 14) * mul * CAMEO.share * (boss ? 0.5 : 1), 0, null);
        if (e.dead) felled++;
        if (!e.dead) {
          if (sk.stun) stunFoe(e, sk.stun * (ENEMIES[e.type].stunMul || 1));
          if (sk.slow) e.chill = { slow: sk.slow, time: Math.max(2, sk.time || 0) };
        }
      }
      S.fx.push({ type: sk.kind === 'volley' ? 'volley' : sk.kind === 'song' || sk.kind === 'smoke' || sk.kind === 'ward' ? 'ring' : 'emberfall', x: c.x, y: c.y, r: sk.radius, t: 0, gold: sk.kind !== 'smoke', smoke: sk.kind === 'smoke' });
      S.shake = Math.max(S.shake, 0.3);
      S.events.push({ type: 'heroskill', cameo: c.kind });
      // What the cameo did, so the game can say so (Eric, 20 Dec: make it clear how they helped).
      c.hits = hits; c.felled = felled;
      S.events.push({ type: 'cameostrike', kind: c.kind, hits, felled, stun: !!sk.stun, slow: !!sk.slow });
    }
    if (c.t >= CAMEO.stay) S.cameo = null;
    return;
  }
  if (!S.cameos || !S.cameos.length || S.wave < 1 || S.cameoWave === S.wave || S.waveTime < CAMEO.after) return;
  const front = S.enemies.filter((e) => !e.dead && !ENEMIES[e.type].boss);
  if (front.length < 4) return;
  S.cameoWave = S.wave; // one roll a wave
  if (rand(S) >= CAMEO.chance) return;
  const kind = S.cameos[Math.floor(rand(S) * S.cameos.length)];
  const lead = front.reduce((a, b) => (b.d > a.d ? b : a));
  const d = Math.max(20, lead.d - 25);
  const [x, y] = pointAt(S, d);
  S.cameo = { kind, d, x, y, t: 0, struck: false };
  S.events.push({ type: 'cameo', kind });
}

// A hero with a bow shoots the foremost foe in reach when nobody is on him.
function heroShoot(S, dt) {
  const h = S.hero;
  if (!h || h.hp <= 0 || h.walking) return;
  const hs = heroStats(h, S);
  if (!hs.shoot) return;
  h.cool = (h.cool || 0) - dt;
  if (h.cool > 0) return;
  if (S.enemies.some((e) => !e.dead && e.heldBy === h && e.held)) return; // sword out, bow down
  const inRange = S.enemies.filter((e) => !e.dead && !unseen(e) && Math.hypot(e.x - h.x, e.y - h.y) <= hs.shoot.range);
  if (!inRange.length) return;
  const target = inRange.reduce((a, b) => (b.d > a.d ? b : a));
  S.shots.push({ x: h.x, y: h.y - 16, px: h.x, py: h.y - 16, target, damage: hs.shoot.damage, pierce: 0, by: h });
  h.cool = hs.shoot.cooldown;
  h.loosed = 0.15;
  if (target.x !== h.x) h.face = target.x > h.x ? 1 : -1;
  h.faceAt = { x: target.x, y: target.y, t: S.time }; // the screen turns this into a facing
  S.events.push({ type: 'arrow' });
}
// How much harder and faster a tower works with the hero near it.
function heroAid(S, t) {
  const h = S.hero;
  if (!h || h.hp <= 0) return { boost: 0, power: 0 };
  const hs = heroStats(h, S);
  if (Math.hypot(h.x - t.x, h.y - t.y) > hs.reach) return { boost: 0, power: 0 };
  return { boost: hs.boost, power: S.time < (h.skillUntil || 0) ? hs.skill.power : 0 };
}
function heroWalk(S, dt) {
  const h = S.hero;
  if (!h) return;
  const hs = heroStats(h, S);
  if (h.hp <= 0) {
    h.down -= dt;
    if (h.down <= 0) { h.hp = hs.maxhp; h.down = 0; h.d = h.goal = Math.max(0, S.path.len - 30); S.events.push({ type: 'heroback' }); }
    [h.x, h.y] = pointAt(S, h.d);
    return;
  }
  if (h.hp > hs.maxhp) h.hp = hs.maxhp;
  const gap = h.goal - h.d;
  if (Math.abs(gap) > 0.5) {
    const step = Math.sign(gap) * Math.min(Math.abs(gap), hs.speed * dt);
    h.d += step;
    const [nx] = pointAt(S, h.d);
    if (Math.abs(nx - h.x) > 0.01) h.face = nx > h.x ? 1 : -1;
    h.walking = true;
  } else { h.d = h.goal; h.walking = false; }
  [h.x, h.y] = pointAt(S, h.d);
}
function heroFight(S, dt) {
  const h = S.hero;
  if (!h || h.hp <= 0) return;
  const hs = heroStats(h, S);
  const held = S.enemies.filter((e) => !e.dead && e.heldBy === h && e.held);
  if (!held.length) { h.hp = Math.min(hs.maxhp, h.hp + hs.regen * dt); h.swing = 0; return; }
  h.swing = (h.swing || 0) + dt;
  const e = held[0]; // he fights one at a time and holds the other
  const def = ENEMIES[e.type];
  // The Fox's knives find the gaps in armor (balance 20 Dec: Ironmonth's golems and Dreid ended most Fox years on Hard).
  const harm = hs.dps * dt * (hs.gaps ? 1 : Math.max(0.35, 1 - (def.armor || 0) * 0.1)) * (1 + (e.expose || 0));
  e.hp -= harm; h.dealt += harm; e.by = h;
  if (e.hp <= 0) fell(S, e);
  for (const f of held) {
    if (f.dead || f.stun > 0) continue;
    h.hp -= (ENEMIES[f.type].blow || 4 * ENEMIES[f.type].harm) * dt * (1 - (hs.dodge || 0));
  }
  if (h.hp <= 0 && S.heroGuard > 0) { S.heroGuard--; h.hp = Math.round(hs.maxhp * 0.3); S.texts.push({ x: h.x, y: h.y - 40, text: 'Still standing', t: 0 }); }
  if (h.hp <= 0) {
    h.hp = 0; h.down = hs.respawn;
    for (const f of S.enemies) if (f.heldBy === h) { f.heldBy = null; f.held = false; }
    S.events.push({ type: 'herodown' });
  }
} // the season (counting Greenrise as 0) from which towers can be upgraded a third time

// Who walks the road. Hit points grow with each wave of the season.
export const ENEMIES = {
  processed: { name: 'Processed', hp: 14, speed: 32, reward: 4, harm: 1 },
  deserter: { name: "Breck's deserter", hp: 12, speed: 48, reward: 6, harm: 1, steal: 15 },
  breck: { name: 'Lord Breck', hp: 480, speed: 17, reward: 80, harm: 5, steal: 60, boss: true, stunMul: 0.4, grow: false },
  // Augers take wing now and then: after walking `every`, they fly `len` of road at `mul` times speed.
  // In the air a signal burst can't reach them (unless the market sold you nets).
  auger: { name: 'Auger', plural: 'Augers', hp: 13, speed: 40, reward: 5, harm: 1, hop: { every: 150, len: 110, mul: 2.6 } },
  greatauger: { name: 'The great brown Auger', hp: 900, speed: 15, reward: 100, harm: 5, boss: true, stunMul: 0.4, grow: false,
    hop: { every: 240, len: 90, mul: 2.2 }, calls: { every: 7, count: 2, type: 'auger' } },
  // Stone golems: slow and armored. Each hit loses `armor` points, down to 1; ballista bolts pierce some of it.
  golem: { name: 'Stone golem', plural: 'stone golems', hp: 55, speed: 19, reward: 12, harm: 2, armor: 3, stunMul: 0.6 },
  dreid: { name: 'Dreid', hp: 1350, speed: 13, reward: 140, harm: 5, boss: true, stunMul: 0.4, grow: false, armor: 2,
    calls: { every: 9, count: 1, type: 'golem' } },
  vile: { name: 'Vile', hp: 2750, speed: 12, reward: 200, harm: 7, boss: true, stunMul: 0.25, grow: false, armor: 5,
    calls: { every: 6, count: 3, type: 'processed' } },
};
// Three more foes (v0.31, names and numbers are drafts):
// Wither hounds run in packs, fast and frail. Gray menders walk among the others and mend them.
// Ironclads wear hydrium plate like Vile's: slow, and only heavy blows or fire get through.
Object.assign(ENEMIES, {
  hound: { name: 'Wither hound', plural: 'Wither hounds', hp: 8, speed: 66, reward: 3, harm: 1, blow: 3 },
  mender: { name: 'Gray mender', plural: 'gray menders', hp: 26, speed: 25, reward: 10, harm: 1, heals: { every: 1.8, share: 0.05, radius: 50 } },
  ironclad: { name: 'Ironclad', plural: 'ironclads', hp: 46, speed: 21, reward: 15, harm: 2, armor: 4, stunMul: 0.7, blow: 10 },
  // Wither shades (v0.54, Eric 24 Dec asked for invisible foes; name and numbers are drafts): unseen
  // on the road. Towers can aim at one only while it is seen: in a lamplighter's light, close to the
  // hero, close to a tower (SHADE_SEEN), or for a few seconds after a signal burst or a spell hits it.
  // Bursts, fire and spells that strike an area hit them seen or not.
  shade: { name: 'Wither shade', plural: 'Wither shades', hp: 20, speed: 36, reward: 9, harm: 1, veil: true },
});
export const SHADE_SEEN = { tower: 46, hero: 80, after: 3 };
export const unseen = (e) => !!(ENEMIES[e.type].veil && !e.seen);
ENEMIES.processed.plural = 'Processed';
ENEMIES.deserter.plural = 'deserters';

// A run is a year of seasons, each ten waves and then a boss (v0.56); towers stay
// put from one season to the next. A group is [enemy, count, gap, delay].
export const SEASONS = [
  {
    name: 'Greenrise',
    waves: [
      { groups: [['processed', 10, 1.4, 0]] },
      { groups: [['processed', 16, 1.15, 0]] },
      { groups: [['processed', 12, 1.1, 0], ['deserter', 5, 2.0, 4]] },
      { groups: [['processed', 16, 0.9, 0], ['hound', 6, 0.5, 5], ['deserter', 7, 1.4, 8]] },
      { boss: 'breck', groups: [['deserter', 8, 1.3, 0], ['breck', 1, 0, 6], ['processed', 12, 1.0, 9]] },
    ],
    hpMul: 1,
    growth: 0.45, // extra hit points per wave, as a share of the base
    waveBonus: 15, // crowns for holding a wave
  },
  {
    name: 'Goldturn',
    waves: [
      { groups: [['processed', 14, 1.0, 0], ['auger', 5, 2.0, 5]] },
      { groups: [['processed', 16, 0.9, 0], ['auger', 9, 1.4, 3]] },
      { groups: [['deserter', 8, 1.2, 0], ['auger', 10, 1.1, 4], ['processed', 8, 1.0, 8], ['mender', 2, 4, 10]] },
      { groups: [['processed', 18, 0.8, 0], ['hound', 8, 0.45, 3], ['auger', 12, 0.9, 6], ['mender', 2, 5, 8], ['deserter', 6, 1.5, 12]] },
      { boss: 'greatauger', groups: [['auger', 8, 1.0, 0], ['greatauger', 1, 0, 6], ['processed', 14, 0.9, 10]] },
    ],
    hpMul: 1.9,
    growth: 0.45,
    waveBonus: 20,
    startBonus: 40, // crowns as the season turns
    mend: 3, // embers back as the season turns
  },
  {
    name: 'Ironmonth',
    waves: [
      { groups: [['processed', 16, 0.9, 0], ['golem', 3, 4, 6]] },
      { groups: [['auger', 10, 1.1, 0], ['golem', 5, 3, 4], ['processed', 12, 0.9, 8], ['shade', 4, 2.2, 6]] },
      { groups: [['deserter', 10, 1.0, 0], ['golem', 5, 2.6, 3], ['ironclad', 2, 4, 6], ['processed', 12, 0.8, 8], ['mender', 2, 4, 10]] },
      { groups: [['processed', 20, 0.7, 0], ['golem', 6, 2.2, 2], ['ironclad', 3, 3.5, 5], ['shade', 6, 1.6, 6], ['hound', 8, 0.45, 8], ['auger', 10, 1.0, 11]] },
      { boss: 'dreid', groups: [['golem', 4, 2, 0], ['dreid', 1, 0, 6], ['processed', 16, 0.8, 8]] },
    ],
    hpMul: 2.8,
    growth: 0.65,
    waveBonus: 25,
    startBonus: 60,
    mend: 3,
    newGround: 3, // more places to build as the season turns
  },
  {
    name: 'Deepcold',
    waves: [
      { groups: [['processed', 20, 0.8, 0], ['auger', 10, 1.0, 4]] },
      { groups: [['golem', 6, 2, 0], ['ironclad', 3, 3, 2], ['deserter', 10, 1.0, 4], ['processed', 12, 0.8, 8], ['mender', 3, 3.5, 9]] },
      { groups: [['auger', 16, 0.8, 0], ['golem', 8, 2, 4], ['shade', 8, 1.4, 6], ['processed', 16, 0.7, 8]] },
      { groups: [['processed', 24, 0.6, 0], ['golem', 8, 1.8, 2], ['ironclad', 4, 2.6, 5], ['hound', 10, 0.4, 7], ['auger', 12, 0.8, 9], ['mender', 3, 3.5, 11], ['deserter', 8, 1.0, 14]] },
      { boss: 'vile', groups: [['golem', 6, 1.8, 0], ['vile', 1, 0, 8], ['shade', 6, 1.5, 9], ['auger', 12, 0.9, 10], ['processed', 20, 0.7, 12]] },
    ],
    hpMul: 5.4,
    growth: 0.7,
    waveBonus: 30,
    startBonus: 80,
    mend: 4,
    newGround: 3,
    chill: 1.3, // towers reload this much slower in the cold, unless watchfires are lit
  },
];
// After a year is held, the run can go on into the Long Night: rounds of five waves without end,
// each harder than the last, each closing with one of the four bosses come back stronger.
// The name and the numbers are drafts.
const NIGHT_BOSSES = ['breck', 'greatauger', 'dreid', 'vile'];
const nightCache = new Map();
export function nightSeason(n) {
  if (nightCache.has(n)) return nightCache.get(n);
  const deep = SEASONS[SEASONS.length - 1];
  const more = 1 + 0.1 * n; // more of everything each night
  const boss = NIGHT_BOSSES[(n - 1) % NIGHT_BOSSES.length];
  const from = SEASONS.find((s) => s.waves[s.waves.length - 1].boss === boss);
  const bossWave = from.waves[from.waves.length - 1];
  const scale = (groups) => groups.map(([t, c, gap, delay]) => [t, ENEMIES[t].boss ? 1 : Math.round(c * more), gap / Math.sqrt(more), delay]);
  const sn = {
    name: n === 1 ? 'The Long Night' : `The Long Night, ${n}`,
    night: n,
    waves: [...(deep.oldWaves || deep.waves).slice(0, 4).map((w) => ({ groups: scale(w.groups) })), { boss, groups: scale(bossWave.groups) }],
    hpMul: deep.hpMul * (1 + 0.2 * n),
    growth: deep.growth,
    bossHp: Math.round(3000 * (1 + 0.4 * (n - 1))), // every boss comes back as strong as Vile, and more each night
    waveBonus: 30 + 5 * n,
    startBonus: 60,
    mend: 2,
    chill: deep.chill,
  };
  nightCache.set(n, sn);
  return sn;
}
export const seasonOf = (S) => (S.night ? nightSeason(S.night) : S.stage && STAGES[S.stage] ? STAGES[S.stage].sn : SEASONS[S.season]);
export const canGoOn = (S) => S.mode === 'season' && S.phase === 'won' && !S.night && S.replay === undefined;
// Into the Long Night, with the towers, crowns and embers the year ended with.
export function goOn(S) {
  if (!canGoOn(S)) return false;
  S.night = 1;
  S.wave = 0;
  S.bossOff = false;
  S.crowns += nightSeason(1).startBonus;
  S.embers = Math.min(S.maxEmbers, S.embers + nightSeason(1).mend);
  S.earned = { waves: 0, bosses: 0, seasons: 0 }; // the year is already banked
  S.nightHeld = 0;
  S.phase = 'prep';
  S.events.push({ type: 'nightstart', night: 1 });
  return true;
}
export const SEASON = SEASONS[0]; // the first season, for older callers

// Between waves you pick one of three.
export const OFFERS = {
  chest: { name: 'War chest', blurb: '+40 crowns', ok: () => true, apply: (S) => { S.crowns += 40; } },
  mend: { name: 'Mend the hearth', blurb: '+3 embers', ok: (S) => S.embers < S.maxEmbers, apply: (S) => { S.embers = Math.min(S.maxEmbers, S.embers + 3); } },
  ballista: { name: 'Bone ballista plans', blurb: 'Unlocks the bone ballista', ok: (S) => !S.unlocked.ballista, apply: (S) => { S.unlocked.ballista = true; } },
  arrows: { name: 'Iron arrowheads', blurb: 'Watch posts hit 2 harder', ok: (S) => !S.buffs.arrows, apply: (S) => { S.buffs.arrows = 2; } },
  oil: { name: 'Signal oil', blurb: 'Signal stuns last 0.6s longer', ok: (S) => !S.buffs.oil, apply: (S) => { S.buffs.oil = 0.6; } },
  ground: { name: 'Clear new ground', blurb: 'Three more places to build', ok: (S) => !S.openGround && S.extraLeft.length > 0,
    apply: (S) => { S.groundTaken = (S.groundTaken || 0) + 1; for (const [c, r] of S.extraLeft.splice(0, 3)) S.spots.add(key(c, r)); } },
  carpenters: { name: 'Village carpenters', blurb: 'Your next tower is free', ok: (S) => !S.freeTower, apply: (S) => { S.freeTower = true; } },
  nets: { name: "Fowlers' nets", blurb: 'Signal bursts reach Augers in the air', ok: (S) => S.season >= 1 && !S.buffs.nets, apply: (S) => { S.buffs.nets = true; } },
  hammers: { name: "Masons' hammers", blurb: 'Every hit pierces 2 more of a golem\'s stone', ok: (S) => S.season >= 2 && !S.buffs.pierce, apply: (S) => { S.buffs.pierce = 2; } },
  forgeplans: { name: 'Forge plans', blurb: 'Unlocks the ember forge', ok: (S) => S.season >= 1 && !S.unlocked.forge, apply: (S) => { S.unlocked.forge = true; } },
  cairnlore: { name: "Keepers' lore", blurb: "Unlocks the keepers' cairn", ok: (S) => S.season >= 1 && !S.unlocked.cairn, apply: (S) => { S.unlocked.cairn = true; } },
  musterroll: { name: 'Muster roll', blurb: 'Unlocks the village garrison', ok: (S) => (S.season >= 1 || S.wave >= 1) && !S.unlocked.garrison, apply: (S) => { S.unlocked.garrison = true; } },
  lamplighters: { name: 'Lamplighters', blurb: "Unlocks the lamplighter's post", ok: (S) => (S.season >= 1 || S.wave >= 2) && !S.unlocked.lamp, apply: (S) => { S.unlocked.lamp = true; } },
  watchfires: { name: 'Watchfires', blurb: 'Towers keep their pace in the cold', ok: (S) => S.season >= 3 && !S.buffs.warm, apply: (S) => { S.buffs.warm = true; } },
};

// Two spells, with the Reeve's hand rather than a tower's. Names and numbers are drafts.
export const SPELLS = {
  emberfall: { name: 'Ember fall', icon: 'ic-f-fire', cool: 35, radius: 48, damage: 26, burn: { dps: 7, time: 3 },
    blurb: 'Embers fall on one spot of the road: harm and a burn to all near it' },
  watch: { name: 'Call the watch', icon: 'ic-r-watchman', cool: 28, hold: 5, holds: 10, dps: 4,
    blurb: 'Two watchmen hold the road at one spot for 5 seconds. Bosses push past.' },
};
export const spellReady = (S, k) => S.time >= ((S.spellAt || {})[k] || 0);
export const spellLeft = (S, k) => Math.max(0, ((S.spellAt || {})[k] || 0) - S.time);
// The nearest point on the road to (x, y): its distance along the road and how far off it is.
export function nearestOnRoad(S, x, y) {
  let best = { d: 0, off: Infinity };
  for (const sg of S.path.segs) {
    const vx = sg.x2 - sg.x1, vy = sg.y2 - sg.y1;
    const t = Math.max(0, Math.min(1, ((x - sg.x1) * vx + (y - sg.y1) * vy) / (sg.len * sg.len || 1)));
    const off = Math.hypot(sg.x1 + vx * t - x, sg.y1 + vy * t - y);
    if (off < best.off) best = { d: sg.start + sg.len * t, off };
  }
  return best;
}
export function castSpell(S, k, x, y) {
  const sp = SPELLS[k];
  if (!sp || S.phase !== 'wave' || !spellReady(S, k) || S.noSpells) return false;
  const near = nearestOnRoad(S, x, y);
  if (near.off > 44) return false;
  const [px, py] = pointAt(S, near.d);
  const mul = seasonOf(S).hpMul * hpMulOf(S);
  const tal = S.tal || {};
  const radius = sp.radius ? sp.radius * (1 + (tal.spellWide || 0)) : 0;
  if (k === 'emberfall') {
    for (const e of S.enemies) {
      if (e.dead || Math.hypot(e.x - px, e.y - py) > radius) continue;
      const boss = ENEMIES[e.type].boss;
      damage(S, e, sp.damage * mul * (boss ? 0.5 : 1) * (1 + (tal.emberDmg || 0)));
      if (!e.dead && !boss) e.burn = { dps: sp.burn.dps * mul, time: sp.burn.time * (tal.emberStun ? 2 : 1), by: null };
      if (!e.dead && tal.emberStun) e.stun = Math.max(e.stun, boss ? 0.4 : 1.2);
    }
    S.fx.push({ type: 'emberfall', x: px, y: py, r: radius, t: 0 });
    S.shake = Math.max(S.shake, 0.5);
  } else {
    (S.guards ||= []).push({ d: Math.max(0, near.d), x: px, y: py, until: S.time + sp.hold + (tal.watchHold || 0), left: sp.holds + 4 * (tal.watchHold ? 1 : 0), dps: sp.dps * mul * (tal.watchHold ? 1.5 : 1) });
  }
  (S.spellAt ||= {})[k] = S.time + sp.cool * (1 - ((S.tal || {}).spells || 0));
  S.casts = (S.casts || 0) + 1;
  S.events.push({ type: 'spell', spell: k });
  return true;
}

export const START = { crowns: 120, embers: 10, roadCrowns: 60 };
// How hard a year is, chosen as it begins. Names and numbers are drafts.
export const DIFFS = {
  gentle: { name: 'Gentle', hp: 0.7, hpBy: [0.7, 0.68, 0.66, 0.58], // Deepcold eased: balance bots 20 Dec lost a third of gentle years there
    embers: 5, crowns: 40, earn: 0.75, blurb: 'Weaker foes, a bigger hearth, more crowns. The hamlet gets three quarters.' },
  // v0.52.0: tougher through the first three seasons (Eric, 21 Dec: Steady felt too easy with a hero).
  steady: { name: 'Steady', hp: 1.15, hpBy: [1.3, 1.2, 1.42, 1.24], // v0.54: Ironmonth and Deepcold tougher (Eric, 24 Dec: too easy from Ironmonth on)
    embers: 0, crowns: 0, earn: 1, blurb: 'The year as it was made.' },
  // Hard grows harder through the year, so Greenrise is a fair start and Deepcold a real test.
  hard: { name: 'Hard', hp: 1.3, hpBy: [1.42, 1.28, 1.5, 1.48], embers: -2, crowns: 0, earn: 1.5, blurb: 'A smaller hearth and tougher foes all year. The hamlet gets half as much again.' },
};
export const diffOf = (S) => DIFFS[S.diff] || DIFFS.steady;
export const hpMulOf = (S) => { const d = diffOf(S); return d.hpBy ? d.hpBy[Math.min(S.season, d.hpBy.length - 1)] : d.hp; };
// Change the difficulty in the middle of a year (v0.51, Eric 21 Dec): foes that come after this
// are as strong as the new setting makes them, and the hamlet's share is paid at its rate. The
// hearth and crowns the year started with stay as they are.
export function changeDiff(S, d) {
  if (!DIFFS[d] || S.diff === d) return false;
  S.diff = d;
  return true;
}
// Set the difficulty of a year that hasn't started yet.
export function setDiff(S, d) {
  if (!DIFFS[d] || S.towers.length || S.season || S.wave || S.night || !['prep', 'road'].includes(S.phase)) return false;
  const was = diffOf(S), now = DIFFS[d];
  S.crowns += now.crowns - was.crowns;
  S.maxEmbers += now.embers - was.embers;
  S.embers = S.maxEmbers;
  S.diff = d;
  return true;
}
const SHOT_SPEED = 420;
const BOLT_SPEED = 300;

// A small seeded random generator, so a test can replay the same market.
// Its state lives in S.rs, so a saved run carries on with the same offers.
function rand(S) {
  S.rs = (S.rs + 0x6d2b79f5) >>> 0;
  let t = S.rs;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const DIRS = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
export function expandRoad(moves) {
  const out = [GATE.slice()];
  for (const [d, n] of moves) for (let i = 0; i < n; i++) {
    const [c, r] = out[out.length - 1];
    out.push([c + DIRS[d][0], r + DIRS[d][1]]);
  }
  return out;
}

export const key = (c, r) => c + ',' + r;
export const cellCenter = (c, r) => [c * CELL + CELL / 2, TOP + r * CELL + CELL / 2];
export function cellAt(x, y) {
  const c = Math.floor(x / CELL);
  const r = Math.floor((y - TOP) / CELL);
  return c >= 0 && c < COLS && r >= 0 && r < ROWS ? [c, r] : null;
}
export const isHearth = (c, r) => c === HEARTH[0] && r === HEARTH[1];

export function newGame(opts = {}) {
  const mode = opts.mode === 'road' ? 'road' : 'season';
  const perks = opts.perks || {};
  const S = {
    mode,
    rs: (opts.seed ?? Math.floor(Math.random() * 1e9)) >>> 0,
    // Perks are what the hamlet gives each run: extra crowns and embers, towers known from the start.
    crowns: (mode === 'road' ? START.roadCrowns : START.crowns) + (perks.crowns || 0),
    embers: START.embers + (perks.embers || 0),
    maxEmbers: START.embers + (perks.embers || 0),
    phase: 'road', // road, prep, wave, market, turned (a season held, the next to come), won, lost
    season: 0,
    wave: 0, // index of the current or next wave
    queue: [],
    waveTime: 0,
    offers: [],
    unlocked: { watch: true, signal: true, ballista: !!perks.ballista, forge: !!perks.forge, cairn: !!perks.cairn, lamp: !!perks.lamp, garrison: !!perks.garrison },
    marketSize: perks.market ? 4 : 3, // offers at each market
    tal: { ...(perks.tal || {}) }, // what the hamlet's talents give this run
    wardLeft: (perks.tal || {}).ward || 0, // Last light: foes turned at the hearth door this season
    heroGuard: (perks.tal || {}).heroGuard || 0, // the hero's first fall each season is a stumble
    deedsRun: { off: {}, mastered: false, seasonLeak: 0, clean: false }, // what this run did, for the deeds
    buffs: { arrows: 0, oil: 0, nets: false, pierce: 0, warm: false },
    freeTower: false,
    spots: new Set(BUILD_SPOTS.map(([c, r]) => key(c, r))), // marked squares
    extraLeft: EXTRA_SPOTS.map((p) => p.slice()),
    openGround: mode === 'road', // true: any empty square can take a tower
    boss: null, // the boss while it is on the road
    bossOff: false, // the boss was driven off this season
    road: [GATE.slice()],
    roadSet: new Set([key(...GATE)]),
    path: null, // the walking line, built when the road reaches the hearth
    towers: [],
    enemies: [],
    shots: [],
    fx: [],
    texts: [],
    spawned: 0,
    killed: 0,
    leaked: 0,
    refund: 0,
    time: 0,
    shake: 0,
    events: [],
    earned: { waves: 0, bosses: 0, seasons: 0 }, // what the run brings home to the hamlet
    diff: 'steady',
  };
  if (opts.diff) setDiff(S, opts.diff);
  if (mode === 'season') {
    S.road = expandRoad(FIXED_ROAD);
    S.roadSet = new Set(S.road.map(([c, r]) => key(c, r)));
    finishRoad(S, false);
    if (opts.hero) S.hero = makeHero(S, opts.hero);
  }
  if (S.tal.favour) S.freeTower = true;
  return S;
}

// Enemies a season sends by plan (a boss can call more on the way).
export const totalEnemies = (S, i = S ? S.season : 0) => (S && (S.night || S.stage) ? seasonOf(S) : SEASONS[i]).waves.reduce((n, w) => n + w.groups.reduce((m, g) => m + g[1], 0), 0);
export const isBossWave = (S) => !!(seasonOf(S).waves[S.wave] && seasonOf(S).waves[S.wave].boss);
// Stars for a season held: three with no embers lost, two with three or fewer, one otherwise. Drafts.
export const starsFor = (lost) => (lost <= 0 ? 3 : lost <= 3 ? 2 : 1);
export const isLastSeason = (S) => !S.night && (S.replay !== undefined || S.season >= SEASONS.length - 1);

// Season replay: one season on its own, from the year's road in the hamlet, for stars.
// It starts with the towers a year would have known by then and the crowns it might have saved. Drafts.
export const REPLAY_CROWNS = [0, 320, 900, 1600];
export function newReplay(season, opts = {}) {
  const S = newGame({ ...opts, mode: 'season' });
  season = Math.max(0, Math.min(SEASONS.length - 1, season | 0));
  S.replay = season;
  if (!season) { if (opts.challenge) applyChallenge(S, opts.challenge); return S; }
  S.season = season;
  S.crowns += REPLAY_CROWNS[season];
  for (const k of ['ballista', 'forge', 'cairn', 'lamp', 'garrison']) S.unlocked[k] = true;
  setRoadFor(S, season);
  let ground = 0;
  for (let i = 1; i <= season; i++) ground += SEASONS[i].newGround || 0;
  S.spots = new Set(pickSpots(S.roadSet, BUILD_SPOTS.length + ground).map(([c, r]) => key(c, r)));
  S.extraLeft = pickSpots(S.roadSet, EXTRA_SPOTS.length, S.spots);
  S.phase = 'prep';
  if (S.hero) S.hero = makeHero(S, S.hero.kind);
  if (opts.challenge) applyChallenge(S, opts.challenge);
  return S;
}


// ---------- stages ----------
// Roads off the year's road, each a place from the story bible with a rule of its own. They open on
// the campaign map once the season before them is held, and play alone, like a season played again.
// The roads, waves, rules and words are Claude's drafts.
export const STAGES = {
  doves: {
    name: "Dove's Landing", after: 0, look: 0, boss: 'breck',
    blurb: "Erwin's home village, on market day. Breck's deserters have heard the stalls are full.",
    rule: 'Market day: deserters steal twice as much. The ember forge is known from the start and costs a fifth less.',
    road: [['L', 6], ['D', 2], ['R', 5], ['D', 2], ['L', 6], ['D', 2], ['R', 4], ['D', 3], ['L', 3], ['D', 2], ['L', 1], ['D', 2]],
    rules: { steal: 2, cheap: { forge: 0.2 } },
    sn: { hpMul: 1.6, growth: 0.5, waveBonus: 18, waves: [
      { groups: [['processed', 12, 1.2, 0], ['deserter', 4, 2, 3]] },
      { groups: [['deserter', 10, 1.0, 0], ['processed', 10, 1.0, 5]] },
      { groups: [['processed', 18, 0.9, 0], ['deserter', 8, 1.2, 6]] },
      { groups: [['deserter', 14, 0.8, 0], ['processed', 14, 0.9, 4]] },
      { groups: [['processed', 22, 0.7, 0], ['deserter', 12, 0.9, 5]] },
      { boss: 'breck', groups: [['deserter', 10, 1.0, 0], ['breck', 1, 0, 6], ['processed', 16, 0.8, 9]] },
    ] },
  },
  bridge: {
    name: 'Cresswall Bridge', after: 1, look: 1, boss: 'greatauger',
    blurb: 'The bridge a falling star split, a decade ago. What cannot walk across it flies.',
    rule: 'A narrow crossing: only six places to build. Signal bursts reach Augers in the air.',
    road: [['D', 4], ['L', 4], ['D', 5], ['L', 3], ['D', 4]],
    rules: { spots: 6, nets: true },
    sn: { hpMul: 2.0, growth: 0.45, waveBonus: 22, waves: [
      { groups: [['auger', 10, 1.2, 0]] },
      { groups: [['auger', 14, 1.0, 0], ['processed', 10, 1.0, 4]] },
      { groups: [['auger', 18, 0.8, 0], ['deserter', 6, 1.4, 6]] },
      { groups: [['processed', 16, 0.9, 0], ['auger', 20, 0.7, 3]] },
      { boss: 'greatauger', groups: [['auger', 12, 0.9, 0], ['greatauger', 1, 0, 6], ['auger', 10, 0.9, 12]] },
    ] },
  },
  holdfast: {
    name: 'The Holdfast', after: 2, look: 2, boss: 'dreid',
    blurb: "The Keepers' hilltop home. Its wooden gate is never locked, and tonight that is a problem.",
    rule: "The Keepers' welcome: the hearth holds 3 more embers and the keepers' cairn is known. Golems come in numbers.",
    road: [['L', 2], ['D', 3], ['L', 4], ['D', 3], ['R', 5], ['D', 3], ['L', 5], ['D', 2], ['L', 1], ['D', 2]],
    rules: { embers: 3 },
    sn: { hpMul: 2.9, growth: 0.6, waveBonus: 26, waves: [
      { groups: [['golem', 4, 3.5, 0], ['processed', 12, 0.9, 3]] },
      { groups: [['golem', 6, 3, 0], ['auger', 10, 1.0, 4]] },
      { groups: [['processed', 20, 0.7, 0], ['golem', 7, 2.5, 4]] },
      { groups: [['golem', 10, 2, 0], ['deserter', 10, 1.0, 6]] },
      { groups: [['processed', 24, 0.6, 0], ['golem', 10, 1.8, 3], ['auger', 10, 0.9, 10]] },
      { boss: 'dreid', groups: [['golem', 6, 2, 0], ['dreid', 1, 0, 6], ['processed', 18, 0.8, 8]] },
    ] },
  },
  anchorhead: {
    name: 'Anchorhead Fields', after: 3, look: 3, boss: 'vile',
    blurb: 'The farms around the walled city, in the snow. Vile has been here before.',
    rule: 'Long night: everything walks 10% faster, and towers feel the cold. Seven waves.',
    road: [['D', 2], ['L', 7], ['D', 3], ['R', 6], ['D', 3], ['L', 6], ['D', 5]],
    rules: { speed: 1.1 },
    sn: { hpMul: 5.0, growth: 0.7, waveBonus: 30, chill: 1.3, waves: [
      { groups: [['processed', 22, 0.7, 0], ['auger', 10, 1.0, 4]] },
      { groups: [['golem', 8, 2, 0], ['deserter', 12, 0.9, 3]] },
      { groups: [['auger', 18, 0.7, 0], ['golem', 8, 2, 4], ['processed', 16, 0.7, 8]] },
      { groups: [['processed', 28, 0.5, 0], ['golem', 10, 1.7, 3], ['auger', 14, 0.8, 8]] },
      { groups: [['deserter', 16, 0.8, 0], ['golem', 12, 1.6, 4], ['processed', 20, 0.6, 8]] },
      { groups: [['auger', 20, 0.6, 0], ['golem', 12, 1.5, 3], ['processed', 24, 0.5, 8]] },
      { boss: 'vile', groups: [['golem', 8, 1.6, 0], ['vile', 1, 0, 8], ['auger', 14, 0.8, 10], ['processed', 24, 0.6, 12]] },
    ] },
  },
};
// v0.40: three heroes' own stages (all drafts). Saltmere is where Pike Daggert docks the Wren (story
// bible); the forestman ruins are Gideon's burned home (the bible: Dreid's army burned it); Castle
// Greyveil is Eryss's charge, where the ward-stone stands. Each opens when its season is held, beside
// the stage already there.
Object.assign(STAGES, {
  saltmere: {
    name: 'Saltmere Docks', after: 0, look: 0, boss: 'breck', hero: 'pike',
    blurb: "Pike Daggert's harbor. Breck wants the Wren's cargo, and the deserters have come by the quay.",
    rule: "The Wren rides at anchor: every 16 seconds her cannon fires on the thickest part of the road.",
    road: [['L', 3], ['D', 3], ['L', 4], ['D', 2], ['R', 6], ['D', 3], ['L', 6], ['D', 5]],
    rules: { broadside: { every: 16, burst: 26, radius: 60 } },
    sn: { hpMul: 1.7, growth: 0.5, waveBonus: 18, waves: [
      { groups: [['deserter', 10, 1.1, 0], ['processed', 8, 1.2, 4]] },
      { groups: [['processed', 16, 0.9, 0], ['hound', 6, 1.6, 5]] },
      { groups: [['deserter', 14, 0.8, 0], ['hound', 8, 1.2, 4]] },
      { groups: [['processed', 20, 0.7, 0], ['deserter', 12, 0.9, 5], ['hound', 6, 1.4, 9]] },
      { boss: 'breck', groups: [['deserter', 12, 0.9, 0], ['breck', 1, 0, 6], ['hound', 10, 1.0, 9]] },
    ] },
  },
  ruins: {
    name: 'The Forestman Ruins', after: 1, look: 1, boss: 'greatauger', hero: 'gideon',
    blurb: "What is left of Gideon's people: rope bridges, burnt platforms, and an Auger nest in the tallest tree.",
    rule: 'Old forestman cover: every tower reaches 15% further. Gray menders walk with the dead.',
    road: [['D', 3], ['L', 5], ['D', 3], ['R', 4], ['D', 3], ['L', 6], ['D', 4]],
    rules: { reach: 0.15 },
    sn: { hpMul: 2.2, growth: 0.5, waveBonus: 22, waves: [
      { groups: [['processed', 14, 1.0, 0], ['mender', 3, 3, 4]] },
      { groups: [['auger', 12, 1.0, 0], ['processed', 12, 1.0, 4]] },
      { groups: [['hound', 10, 1.0, 0], ['mender', 4, 2.5, 3], ['processed', 14, 0.9, 6]] },
      { groups: [['auger', 18, 0.8, 0], ['mender', 5, 2.4, 4], ['hound', 8, 1.2, 8]] },
      { groups: [['processed', 22, 0.7, 0], ['auger', 14, 0.8, 4], ['mender', 6, 2, 8]] },
      { boss: 'greatauger', groups: [['auger', 12, 0.9, 0], ['greatauger', 1, 0, 6], ['mender', 5, 2, 9], ['auger', 10, 0.9, 12]] },
    ] },
  },
  greyveil: {
    name: 'Castle Greyveil', after: 2, look: 2, boss: 'dreid', hero: 'eryss',
    blurb: "Eryss's castle, the twelfth warden's charge. Dreid has come for the ward-stone.",
    rule: 'The ward-stone: foes near the hearth walk at half speed and take a quarter more harm. Ironclads come in numbers.',
    road: [['L', 5], ['D', 3], ['R', 5], ['D', 3], ['L', 7], ['D', 3], ['R', 3], ['D', 2], ['L', 3], ['D', 2]],
    rules: { wardstone: { share: 0.3, slow: 0.5, expose: 0.25 } },
    sn: { hpMul: 2.3, growth: 0.6, waveBonus: 26, waves: [
      { groups: [['ironclad', 3, 3.5, 0], ['processed', 14, 0.9, 3]] },
      { groups: [['golem', 5, 3, 0], ['ironclad', 4, 3, 4]] },
      { groups: [['processed', 20, 0.7, 0], ['ironclad', 5, 2.4, 4], ['mender', 3, 2.5, 7]] },
      { groups: [['golem', 8, 2.2, 0], ['ironclad', 5, 2.4, 5], ['auger', 10, 1.0, 9]] },
      { groups: [['ironclad', 8, 2, 0], ['golem', 6, 2.2, 4], ['mender', 4, 2.2, 8]] },
      { boss: 'dreid', groups: [['ironclad', 5, 2, 0], ['dreid', 1, 0, 6], ['golem', 5, 2.2, 9], ['processed', 16, 0.8, 11]] },
    ] },
  },
});
for (const [k, st] of Object.entries(STAGES)) st.sn.name = st.name;
export const STAGE_ORDER = ['doves', 'saltmere', 'bridge', 'ruins', 'holdfast', 'greyveil', 'anchorhead'];
// A stage taken at a fork in the year plays as that season does: its name on the cards, and the
// season's crowns and mended embers on arrival.
for (const id of STAGE_ORDER) {
  const st = STAGES[id], base = SEASONS[st.look];
  for (const [k, v] of Object.entries({ name: st.name, startBonus: base.startBonus, mend: base.mend })) if (st.sn[k] === undefined) st.sn[k] = v;
}
// v0.56 (Eric, 26 Dec): ten waves in every zone before its boss, in place of four or five. The ten are
// spread from the zone's own waves in order, each of the old ones twice or so, the first of a pair a
// little smaller. Foes still grow across the zone by as much as they did over the old waves (span).
export const ZONE_WAVES = 10;
function spreadWaves(sn) {
  if (sn.spread) return;
  const boss = sn.waves[sn.waves.length - 1], plain = sn.waves.slice(0, -1), k = plain.length;
  sn.oldWaves = sn.waves;
  sn.span = k; // the boss wave's index in the old list
  const out = [];
  let prev = -1;
  for (let i = 0; i < ZONE_WAVES; i++) {
    const j = Math.min(k - 1, Math.round((i * (k - 1)) / (ZONE_WAVES - 1)));
    // The first waves of a zone come lighter, while the few towers kept from the last are joined by new ones.
    const m = (j === prev ? 1 : 0.85) * (i < 4 ? 0.7 + 0.075 * i : 1);
    prev = j;
    out.push({ ...plain[j], groups: plain[j].groups.map(([t, c, gap, delay]) => [t, Math.max(1, Math.round(c * m)), gap, delay]) });
  }
  sn.waves = [...out, boss];
  sn.spread = true;
}
for (const sn of SEASONS) spreadWaves(sn);
for (const id of STAGE_ORDER) spreadWaves(STAGES[id].sn);
// How far through its zone a wave stands, counted in the old waves, for the foes' growth.
export const waveStep = (S, sn) => (sn.span ? (S.wave * sn.span) / (sn.waves.length - 1) : S.wave);
// v0.56 (Eric, 26 Dec): a new zone keeps only a few towers from the last: 3 on Gentle, 1 on Steady,
// none on Hard. The best ones stay; the rest are packed up for half their worth. Drafts.
export const KEEP_TOWERS = { gentle: 3, steady: 1, hard: 0 };
export const KEEP_PAYBACK = 0.5;
// Challenges for a season or stage that has been held once. Drafts.
export const CHALLENGES = {
  heroic: { name: 'Heroic', blurb: 'The hearth holds one ember, and every foe is a tenth tougher.' },
  iron: { name: 'Iron', blurb: 'No spells, no hero, and one offer at each market.' },
};
function applyChallenge(S, c) {
  if (!CHALLENGES[c]) return;
  S.challenge = c;
  if (c === 'heroic') { S.embers = S.maxEmbers = 1; S.tough = 1.1; }
  if (c === 'iron') { S.noSpells = true; S.hero = null; S.marketSize = 1; }
}
function stageRoad(S) {
  const st = STAGES[S.stage];
  S.road = expandRoad(st.road);
  S.roadSet = new Set(S.road.map(([c, r]) => key(c, r)));
  const phase = S.phase;
  finishRoad(S, false);
  S.phase = phase;
  if (st.look >= FORK_FROM) setFork(S); else S.fork = null;
}
// A stage's own rules, put on a run and (for a fork in the year) taken off again later.
function applyStageRules(S, r, year = false) {
  const mods = { reach: 0, nets: false, embers: 0 };
  if (r.steal) S.stealMul = r.steal;
  if (r.cheap) S.cheap = { ...r.cheap };
  if (r.nets && !S.buffs.nets) { S.buffs.nets = true; mods.nets = true; }
  if (r.embers) { S.embers += r.embers; S.maxEmbers += r.embers; mods.embers = r.embers; }
  if (r.speed) S.speedMul = r.speed;
  if (r.reach) { S.tal = { ...S.tal, reach: (S.tal.reach || 0) + r.reach }; mods.reach = r.reach; }
  if (r.broadside) S.broadside = { ...r.broadside, next: r.broadside.every };
  if (r.wardstone) S.wardstone = { ...r.wardstone };
  if (year) S.stageMods = mods;
}
function clearStageRules(S) {
  const m = S.stageMods || {};
  S.stealMul = 1; S.cheap = {}; S.speedMul = 1; S.broadside = null; S.wardstone = null;
  if (m.nets) S.buffs.nets = false;
  if (m.reach) S.tal = { ...S.tal, reach: Math.max(0, (S.tal.reach || 0) - m.reach) };
  if (m.embers) { S.maxEmbers -= m.embers; S.embers = Math.min(S.embers, S.maxEmbers); }
  S.stageMods = null;
}
// Forks in the year (v0.50, Eric 21 Dec): after Greenrise and after the second season the road
// splits, and the player picks the next land: the season itself or one of the stages of that tier.
// Deepcold, the last, is the same for everyone.
export function roadsAhead(S) {
  if (S.mode !== 'season' || S.replay !== undefined || S.night || S.challenge) return [];
  const tier = S.season + 1;
  if (tier < 1 || tier > 2) return [];
  return ['main', ...STAGE_ORDER.filter((id) => STAGES[id].look === tier)];
}
// A side road is harder going (its own rules) and pays for it: an extra talent point when it is held
// (main.js gives the points) and crowns on the way back to the main road. Drafts.
export const SIDE_REWARD = { points: 1, crowns: 40 };
export const roadName = (S, pick) => (pick === 'main' ? SEASONS[S.season + 1].name : STAGES[pick].name);

export function newStage(id, opts = {}) {
  const st = STAGES[id];
  if (!st) return null;
  const S = newGame({ ...opts, mode: 'season', hero: undefined });
  S.stage = id; S.season = st.look; S.replay = st.look;
  S.crowns += REPLAY_CROWNS[st.look];
  for (const k of ['ballista', 'forge', 'cairn', 'lamp', 'garrison']) S.unlocked[k] = true;
  stageRoad(S);
  const r = st.rules;
  S.spots = new Set(pickSpots(S.roadSet, r.spots || BUILD_SPOTS.length + 3).map(([c, rr]) => key(c, rr)));
  S.extraLeft = r.spots ? [] : pickSpots(S.roadSet, EXTRA_SPOTS.length, S.spots);
  applyStageRules(S, r);
  S.phase = 'prep';
  if (opts.hero) S.hero = makeHero(S, opts.hero);
  if (opts.challenge) applyChallenge(S, opts.challenge);
  return S;
}

// After a season is held: on to the next, with the towers where they stand.
export function nextSeason(S, pick = 'main') {
  if (S.phase !== 'turned' || isLastSeason(S)) return false;
  const ways = roadsAhead(S);
  if (!ways.includes(pick)) pick = 'main';
  const was = S.stage;
  if (was && S.replay === undefined) { clearStageRules(S); delete S.stage; S.crowns += SIDE_REWARD.crowns; }
  S.season++;
  if (pick !== 'main') { S.stage = pick; applyStageRules(S, STAGES[pick].rules, true); }
  S.route = [...(S.route || []), pick === 'main' ? 's' + S.season : pick]; // the year's road, for the map
  S.recap = [];
  if (S.deedsRun) S.deedsRun.seasonLeak = 0;
  S.seasonLost = 0;
  const sn = seasonOf(S);
  S.wave = 0;
  S.bossOff = false;
  S.crowns += (sn.startBonus || 0) + ((S.tal || {}).seasonCrowns || 0); // War chest
  S.embers = Math.min(S.maxEmbers, S.embers + (sn.mend || 0));
  S.wardLeft = (S.tal || {}).ward || 0;
  S.heroGuard = (S.tal || {}).heroGuard || 0;
  if ((S.tal || {}).favour) S.freeTower = true;
  if (S.mode === 'season' && (SEASON_ROADS[S.season] || S.stage || was)) { moveRoad(S); if (S.hero) { const k = S.hero.kills; S.hero = makeHero(S, S.hero.kind); S.hero.kills = k; } }
  if (S.mode === 'season' && S.replay === undefined) keepFew(S);
  else if (sn.newGround && !S.openGround) {
    const at = SEASON_SPOTS.slice((S.season - 2) * sn.newGround, (S.season - 1) * sn.newGround);
    for (const [c, r] of at) S.spots.add(key(c, r));
  }
  S.phase = 'prep';
  S.events.push({ type: 'seasonstart', season: S.season });
  return true;
}

function keepFew(S) {
  const n = KEEP_TOWERS[S.diff] ?? KEEP_TOWERS.steady;
  if (S.towers.length <= n) return;
  const ranked = [...S.towers].sort((a, b) => towerWorth(b) - towerWorth(a) || (b.dealt || 0) - (a.dealt || 0));
  const keep = new Set(ranked.slice(0, n));
  let back = 0;
  S.towers = S.towers.filter((t) => { if (keep.has(t)) return true; back += Math.round(towerWorth(t) * KEEP_PAYBACK); return false; });
  S.crowns += back;
  S.packedBack = back;
}
// The road takes its new line as a season turns. Towers standing where the new road runs
// are packed up and paid back in full; until the first wave, any tower can be demolished for
// its full worth, so it can be moved to the new road.
function setRoadFor(S, season) {
  if (S.stage && STAGES[S.stage]) { stageRoad(S); return; }
  S.road = expandRoad(SEASON_ROADS[Math.min(season, SEASON_ROADS.length - 1)]);
  S.roadSet = new Set(S.road.map(([c, r]) => key(c, r)));
  const phase = S.phase;
  finishRoad(S, false);
  S.phase = phase;
  if (season >= FORK_FROM) setFork(S); else S.fork = null;
}
export const FORK_FROM = 1; // Goldturn
// Good places to build beside a road: squares with the most road near them, never two side by side.
export function pickSpots(roadSet, n, taken = new Set()) {
  const road = [...roadSet].map((k) => k.split(',').map(Number));
  const cands = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const k = key(c, r);
    if (r === 0 || roadSet.has(k) || taken.has(k) || isHearth(c, r)) continue; // the gate's row stays clear for the wave plaque
    let s = 0;
    for (const [a, b] of road) { const d = Math.hypot(a - c, b - r); if (d <= 2.3) s += d < 1.5 ? 1.2 : 1; }
    if (s >= 3) cands.push([s, c, r]);
  }
  cands.sort((a, b) => b[0] - a[0] || a[2] - b[2] || a[1] - b[1]);
  const out = [];
  const near = (c, r) => [...out, ...[...taken].map((k) => k.split(',').map(Number))].some(([a, b]) => Math.abs(a - c) <= 1 && Math.abs(b - r) <= 1);
  for (const [, c, r] of cands) {
    if (out.length >= n) break;
    if (!near(c, r)) out.push([c, r]);
  }
  return out;
}
export const towerWorth = (t) => { const d = TOWERS[t.kind]; return d.cost + (t.level > 1 ? d.upgrade.cost : 0) + (t.level > 2 ? (t.mcost ?? masterOf(t).cost) : 0) + (t.level > 3 ? (t.xcost ?? masteryOf(t).cost) : 0); };
function moveRoad(S) {
  setRoadFor(S, S.season);
  let back = 0;
  S.towers = S.towers.filter((t) => {
    if (!S.roadSet.has(key(t.c, t.r))) return true;
    back += towerWorth(t);
    return false;
  });
  S.crowns += back;
  S.movedBack = back;
  if (S.openGround) return;
  const kept = new Set(S.towers.map((t) => key(t.c, t.r)));
  let ground = 0;
  for (let i = 1; i <= S.season; i++) ground += SEASONS[i].newGround || 0;
  const want = BUILD_SPOTS.length + ground + 3 * (S.groundTaken || 0);
  const fresh = pickSpots(S.roadSet, Math.max(5, want - kept.size), kept);
  S.spots = new Set([...kept, ...fresh.map(([c, r]) => key(c, r))]);
  S.extraLeft = pickSpots(S.roadSet, Math.max(0, EXTRA_SPOTS.length - 3 * (S.groundTaken || 0)), S.spots);
  S.freeMove = true;
  S.events.push({ type: 'roadmoved', back });
}

// ---------- laying the road ----------

export const tilesLeft = (S) => ROAD.tiles - S.road.length;
export const roadHead = (S) => S.road[S.road.length - 1];

// Cells the road can grow into next. A step is refused if the hearth would be out of reach.
export function nextCells(S) {
  if (S.phase !== 'road') return [];
  const [hc, hr] = roadHead(S);
  const left = tilesLeft(S);
  const out = [];
  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = hc + dc, r = hr + dr;
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
    if (S.roadSet.has(key(c, r))) continue;
    if (left < 1) continue;
    if (!isHearth(c, r) && stepsToHearth(S, c, r) > left - 1) continue;
    out.push([c, r]);
  }
  return out;
}

// Fewest tiles from (c, r) to the hearth without crossing the road laid so far.
function stepsToHearth(S, c, r) {
  const seen = new Set([...S.roadSet, key(c, r)]);
  let frontier = [[c, r]];
  for (let d = 1; frontier.length; d++) {
    const next = [];
    for (const [fc, fr] of frontier) {
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = fc + dc, nr = fr + dr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        if (isHearth(nc, nr)) return d;
        const k = key(nc, nr);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push([nc, nr]);
      }
    }
    frontier = next;
  }
  return Infinity;
}

export function layTile(S, c, r) {
  if (!nextCells(S).some(([a, b]) => a === c && b === r)) return false;
  S.road.push([c, r]);
  S.roadSet.add(key(c, r));
  S.events.push({ type: 'tile' });
  if (isHearth(c, r)) finishRoad(S);
  return true;
}

export function undoTile(S) {
  if (S.phase !== 'road' || S.road.length <= 1) return false;
  const [c, r] = S.road.pop();
  S.roadSet.delete(key(c, r));
  return true;
}

export function clearRoad(S) {
  if (S.phase !== 'road') return;
  S.road = [GATE.slice()];
  S.roadSet = new Set([key(...GATE)]);
}

function finishRoad(S, paid = true) {
  S.refund = paid ? tilesLeft(S) * ROAD.refund : 0;
  S.crowns += S.refund;
  // Enemies walk in from beyond the east edge, then along the center of each tile.
  const pts = [[W + 30, cellCenter(...GATE)[1]], ...S.road.map(([c, r]) => cellCenter(c, r))];
  const segs = [];
  let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const l = Math.hypot(x2 - x1, y2 - y1);
    segs.push({ x1, y1, x2, y2, len: l, start: len });
    len += l;
  }
  S.path = { pts, segs, len };
  S.phase = 'prep';
  if (paid) S.events.push({ type: 'roaddone' });
}

// Forks in the road (v0.54, Eric 24 Dec: "it's hard to know which path each enemy will take").
// From Goldturn on, one straight stretch of the road gets a second way round, two squares to one
// side, with grass between the two. Each foe picks a way as it walks in. Where the fork is, and that
// it comes from Goldturn on, are Claude's drafts.
// A foe on the far way still counts its progress along the main road (so aims, the hearth and the
// tests are unchanged); only where it stands, and how fast that progress goes, differ.
function polyline(pts) {
  const segs = [];
  let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const l = Math.hypot(x2 - x1, y2 - y1);
    segs.push({ x1, y1, x2, y2, len: l, start: len });
    len += l;
  }
  return { pts, segs, len };
}
function alongAt(path, d) {
  for (const s of path.segs) {
    if (d <= s.start + s.len) { const t = (d - s.start) / (s.len || 1); return [s.x1 + (s.x2 - s.x1) * t, s.y1 + (s.y2 - s.y1) * t]; }
  }
  const last = path.segs[path.segs.length - 1];
  return [last.x2, last.y2];
}
export function findFork(road, roadSet) {
  const inBoard = (c, r) => c >= 0 && c < COLS && r >= 1 && r < ROWS;
  const n = road.length;
  let best = null;
  for (let i = Math.floor(n * 0.2); i < Math.floor(n * 0.8); i++) {
    for (let len = 5; len >= 3; len--) {
      const j = i + len;
      if (j >= n - 2) continue;
      const [c0, r0] = road[i], [c1, r1] = road[j];
      const vert = c0 === c1 && Math.abs(r1 - r0) === len, horiz = r0 === r1 && Math.abs(c1 - c0) === len;
      if (!vert && !horiz) continue;
      let straight = true;
      for (let k = i; k <= j; k++) if (vert ? road[k][0] !== c0 : road[k][1] !== r0) straight = false;
      if (!straight) continue;
      for (const side of [1, -1]) {
        const cells = [];
        const at = (a, b) => (vert ? [c0 + a * side, b] : [b, r0 + a * side]);
        const s0 = vert ? r0 : c0, s1 = vert ? r1 : c1, st = Math.sign(s1 - s0);
        cells.push(at(1, s0), at(2, s0));
        for (let b = s0 + st; b !== s1; b += st) cells.push(at(2, b));
        cells.push(at(2, s1), at(1, s1));
        const mine = new Set(cells.map(([c, r]) => key(c, r)));
        const ok = cells.every(([c, r]) => inBoard(c, r) && !roadSet.has(key(c, r)) && !isHearth(c, r)
          // The far way touches the road only where it leaves and rejoins it.
          && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dc, dr]) => { const k2 = key(c + dc, r + dr); return !roadSet.has(k2) || k2 === key(c0, r0) || k2 === key(c1, r1) || mine.has(k2) || (vert ? c + dc === c0 : r + dr === r0); }));
        if (!ok) continue;
        // Keep a square of grass all round the far way's outer side from other road too.
        const score = len * 10 - Math.abs(i + len / 2 - n / 2);
        if (!best || score > best.score) best = { i, j, cells, score };
      }
      if (best && best.i === i) break;
    }
  }
  return best;
}
function setFork(S) {
  S.fork = null;
  const f = findFork(S.road, S.roadSet);
  if (!f) return;
  const ctr = (k) => S.path.pts[k + 1]; // road tile k's center on the path (pts[0] is beyond the gate)
  const alt = polyline([ctr(f.i), ...f.cells.map(([c, r]) => cellCenter(c, r)), ctr(f.j)]);
  const dA = S.path.segs[f.i].start + S.path.segs[f.i].len, dB = S.path.segs[f.j].start + S.path.segs[f.j].len;
  S.fork = { i: f.i, j: f.j, cells: f.cells, alt, dA, dB };
  for (const [c, r] of f.cells) S.roadSet.add(key(c, r));
}
export const onFork = (S, e) => !!(e.alt && S.fork && e.d > S.fork.dA && e.d < S.fork.dB);
export function foePoint(S, e) {
  if (!onFork(S, e)) return pointAt(S, e.d);
  const f = S.fork;
  return alongAt(f.alt, ((e.d - f.dA) / (f.dB - f.dA)) * f.alt.len);
}
export function pointAt(S, d) {
  for (const s of S.path.segs) {
    if (d <= s.start + s.len) {
      const t = (d - s.start) / s.len;
      return [s.x1 + (s.x2 - s.x1) * t, s.y1 + (s.y2 - s.y1) * t];
    }
  }
  const last = S.path.segs[S.path.segs.length - 1];
  return [last.x2, last.y2];
}

// ---------- towers ----------

// ---------- capstones (v0.56, Eric 26 Dec; names and numbers are drafts) ----------
// Every tower earns experience as it strikes. Enough of it unlocks the tower's own capstone, in three
// ranks, each needing more than the last, more again later in the year and on harder settings.
export const CAPSTONES = {
  watch: { name: 'Eagle eye', blurb: (r) => `arrows hit ${10 * r}% harder and reach ${5 * r} further`, apply: (d, r) => { d.damage *= 1 + 0.1 * r; d.range += 5 * r; } },
  signal: { name: 'Thunder bell', blurb: (r) => `bursts hurt ${50 * r}% more`, apply: (d, r) => { d.damage *= 1 + 0.5 * r; } },
  ballista: { name: 'Skewer', blurb: (r) => `bolts pierce ${r} more ${r === 1 ? 'foe' : 'foes'} and hit ${5 * r}% harder`, apply: (d, r) => { d.pierce += r; d.damage *= 1 + 0.05 * r; } },
  forge: { name: 'White heat', blurb: (r) => `fire burns ${20 * r}% hotter and ${r / 2} seconds longer`, apply: (d, r) => { if (d.burn) d.burn = { ...d.burn, dps: d.burn.dps * (1 + 0.2 * r), time: d.burn.time + r / 2 }; } },
  cairn: { name: 'Deep roots', blurb: (r) => `towers nearby reload ${4 * r}% faster still, ${8 * r} further off`, apply: (d, r) => { d.aura += 0.04 * r; d.range += 8 * r; } },
  lamp: { name: 'Long-night lamp', blurb: (r) => `${4 * r}% slower again, ${6 * r} further`, apply: (d, r) => { d.slow = Math.min(0.75, d.slow + 0.04 * r); d.range += 6 * r; } },
  garrison: { name: 'Shield wall', blurb: (r) => `the men have ${20 * r}% more life${r >= 3 ? ', and one more stands' : ''}`, apply: (d, r) => { d.mhp = Math.round(d.mhp * (1 + 0.2 * r)); if (r >= 3) d.men += 1; } },
};
// Experience a strike earns, by tower (a signal burst earns a little for each foe it hits).
const XP_PER = { watch: 1, signal: 0.4, ballista: 2.5, forge: 1.2, garrison: 1, cairn: 1, lamp: 1 };
export const CAP_NEED = [70, 200, 450];
const CAP_DIFF = { gentle: 0.8, steady: 1, hard: 1.25 };
export const capNeed = (S, r) => Math.round(CAP_NEED[r - 1] * (1 + 0.35 * Math.min(4, (S && S.season) || 0)) * (CAP_DIFF[S && S.diff] || 1));
export function gainXp(S, t, n) {
  if (!t || !TOWERS[t.kind] || !(n > 0)) return;
  t.xp = (t.xp || 0) + n * (XP_PER[t.kind] || 1);
  const r = t.cap || 0;
  if (r < 3 && t.xp >= capNeed(S, r + 1)) {
    t.cap = r + 1;
    t.xp = 0; // each rank counts afresh
    S.texts.push({ x: t.x, y: t.y - 38, text: `${CAPSTONES[t.kind].name} ${['I', 'II', 'III'][r]}`, t: 0, big: true, life: 1.8 });
    S.events.push({ type: 'capstone', kind: t.kind, rank: r + 1 });
  }
}

// A tower's numbers, with its upgrade and the season's market buffs.
export function stats(t, S) {
  const base = TOWERS[t.kind];
  const d = { ...base, ...(t.level > 1 ? base.upgrade : {}), ...(t.level > 2 ? base.masters[t.path || 0] : {}), name: base.name };
  if (S && t.kind === 'watch') d.damage += S.buffs.arrows;
  if (S && t.kind === 'signal') d.stun += S.buffs.oil;
  d.pierce = (d.pierce || 0) + (S ? S.buffs.pierce || 0 : 0);
  if (t.level > 3) {
    if (d.damage) d.damage *= 1 + MASTERY.dmg;
    if (d.range) d.range = Math.round(d.range * (1 + MASTERY.range));
    if (d.cooldown) d.cooldown *= 1 - MASTERY.rate;
    if (d.aura) d.aura += MASTERY.aura;
    if (d.slow) d.slow = Math.min(0.75, d.slow + MASTERY.slow);
    if (d.mhp) { d.mhp = Math.round(d.mhp * (1 + MASTERY.men)); d.mdps *= 1 + MASTERY.men; }
    if (d.burn) d.burn = { ...d.burn, dps: d.burn.dps * (1 + MASTERY.dmg) };
  }
  const tal = (S && S.tal) || {};
  if (tal.reach && d.range) d.range = Math.round(d.range * (1 + tal.reach));
  if (tal.dmg && d.damage) d.damage *= 1 + tal.dmg;
  if (tal.mhp && d.mhp) d.mhp = Math.round(d.mhp * (1 + tal.mhp));
  if (S) for (const cb of combosOf(S, t)) cb.apply(d, t.kind, COMBO_TIERS[comboTier(t, cb.mate) - 1].mul);
  if (t.cap > 0 && CAPSTONES[t.kind]) CAPSTONES[t.kind].apply(d, Math.min(3, t.cap));
  const chill = S && !S.buffs.warm ? seasonOf(S).chill || 1 : 1;
  d.cooldown *= chill;
  return d;
}

// ---------- tower combos (v0.49, Eric 21 Dec; names and numbers are drafts) ----------
// Two kinds of tower standing close together each gain something. A pair counts when their
// centres are within COMBO_R of each other (next door, corner to corner, or one square between).
export const COMBO_R = 90;
// v0.56 (Eric, 26 Dec: can links gain upgrades?): a link grows with its two towers. Linked at first;
// Bound when both are upgraded, half as strong again; Sworn when both are at master level, twice as
// strong. Names and numbers are drafts.
export const COMBO_TIERS = [{ name: 'Linked', mul: 1 }, { name: 'Bound', mul: 1.5 }, { name: 'Sworn', mul: 2 }];
export const comboTier = (a, b) => (a.level >= 3 && b.level >= 3 ? 3 : a.level >= 2 && b.level >= 2 ? 2 : 1);
export const COMBOS = [
  { id: 'burning', name: 'Burning bolts', a: 'ballista', b: 'forge', blurb: 'The forge lights the ballista\'s bolts: each sets its mark burning',
    grow: (m) => `bolts burn for ${Math.round(7 * m)} a second`,
    apply: (d, k, m = 1) => { if (k === 'ballista') d.burn = { dps: 7 * m, time: 3 }; } },
  { id: 'marked', name: 'Marked by lantern', a: 'watch', b: 'lamp', blurb: 'Arrows find what the lamp shows: the watch post hits a fifth harder',
    grow: (m) => `the watch post hits ${Math.round(20 * m)}% harder`,
    apply: (d, k, m = 1) => { if (k === 'watch' && d.damage) d.damage *= 1 + 0.2 * m; } },
  { id: 'chant', name: 'Ringing chant', a: 'signal', b: 'cairn', blurb: 'The keepers\' chant rings in the bells: stuns last half a second longer',
    grow: (m) => `stuns last ${(0.5 * m).toFixed(2).replace(/0$/, '')} seconds longer`,
    apply: (d, k, m = 1) => { if (k === 'signal' && d.stun) d.stun += 0.5 * m; } },
  { id: 'tempered', name: 'Tempered steel', a: 'garrison', b: 'forge', blurb: 'The forge mends the militia\'s blades: the men hit a quarter harder',
    grow: (m) => `the men hit ${Math.round(25 * m)}% harder`,
    apply: (d, k, m = 1) => { if (k === 'garrison' && d.mdps) d.mdps *= 1 + 0.25 * m; } },
  { id: 'spotters', name: 'Spotters', a: 'ballista', b: 'lamp', blurb: 'The lamp lights far targets: the ballista reaches 15% further',
    grow: (m) => `the ballista reaches ${Math.round(15 * m)}% further`,
    apply: (d, k, m = 1) => { if (k === 'ballista' && d.range) d.range = Math.round(d.range * (1 + 0.15 * m)); } },
];
// The combos a tower is part of, worked out again only when towers are built or pulled down.
export function combosOf(S, t) {
  if (!S || !S.towers || t.c === undefined) return [];
  const sig = S.towers.map((x) => x.kind + x.c + ',' + x.r).join('|');
  if (S._comboSig !== sig) {
    S._comboSig = sig;
    S._combos = new Map();
    for (const x of S.towers) {
      const list = [];
      for (const cb of COMBOS) {
        const other = x.kind === cb.a ? cb.b : x.kind === cb.b ? cb.a : null;
        if (!other) continue;
        const mate = S.towers.find((y) => y !== x && y.kind === other && Math.hypot(y.x - x.x, y.y - x.y) <= COMBO_R);
        if (mate) list.push({ ...cb, mate });
      }
      S._combos.set(x, list);
    }
  }
  return S._combos.get(t) || [];
}
// Combos that would light up if a tower of this kind stood on this square (for the build card).
export function combosAt(S, c, r, kind) {
  const [x, y] = cellCenter(c, r);
  return COMBOS.filter((cb) => {
    const other = kind === cb.a ? cb.b : kind === cb.b ? cb.a : null;
    return other && S.towers.some((t) => t.kind === other && Math.hypot(t.x - x, t.y - y) <= COMBO_R);
  });
}

export const isSpot = (S, c, r) => S.openGround || S.spots.has(key(c, r));

export const towerCost = (S, kind) => (S.freeTower ? 0 : Math.round(TOWERS[kind].cost * (1 - ((S.tal || {}).build || 0)) * (1 - ((S.cheap || {})[kind] || 0))));

export function towerAt(S, c, r) {
  return S.towers.find((t) => t.c === c && t.r === r) || null;
}

export function canBuild(S, c, r, kind) {
  if (S.phase !== 'prep' && S.phase !== 'wave') return false;
  if (!S.unlocked[kind]) return false;
  if (S.roadSet.has(key(c, r)) || isHearth(c, r) || towerAt(S, c, r)) return false;
  if (!isSpot(S, c, r)) return false;
  return S.crowns >= towerCost(S, kind);
}

export function build(S, c, r, kind) {
  if (!canBuild(S, c, r, kind)) return null;
  const [x, y] = cellCenter(c, r);
  const t = { kind, c, r, x, y, cool: 0, pop: 0, fired: 0, level: 1 };
  S.crowns -= towerCost(S, kind);
  S.freeTower = false;
  S.towers.push(t);
  S.events.push({ type: 'build', kind });
  return t;
}

// The steps a tower can take next: the first upgrade any time; then, from MASTER_FROM on, one of two master paths.
export function nextUpgrades(S, t) {
  const def = TOWERS[t.kind];
  if (t.level === 1) {
    const cut = (S.tal || {}).firstUp || 0; // Quartermaster
    return def.upgrade ? [cut ? { ...def.upgrade, cost: Math.round(def.upgrade.cost * (1 - cut)) } : def.upgrade] : [];
  }
  if (t.level === 2 && def.masters && S.season >= MASTER_FROM) {
    const cut = (S.tal || {}).masters || 0;
    return def.masters.map((m) => ({ ...m, cost: Math.round(m.cost * MASTER_COST * (1 - cut)) }));
  }
  if (t.level === 3 && S.season >= MASTERY_FROM) {
    const m = masteryOf(t), cut = (S.tal || {}).masters || 0;
    return [{ ...m, cost: Math.round(m.cost * (1 - cut)) }];
  }
  return [];
}
// The cheapest next step, or null: what the badge over a tower is about.
export function nextUpgrade(S, t) {
  const ups = nextUpgrades(S, t);
  return ups.length ? ups.reduce((a, b) => (b.cost < a.cost ? b : a)) : null;
}
export const masterOf = (t) => (t.level > 2 ? TOWERS[t.kind].masters[t.path || 0] : null);

export function canUpgrade(S, t, path = 0) {
  if (S.phase === 'won' || S.phase === 'lost' || S.phase === 'road' || S.phase === 'turned') return false;
  const up = nextUpgrades(S, t)[path];
  return !!up && S.crowns >= up.cost;
}

// What a tower aims at. Towers that shoot single shots can be told; the rest hit everything near them.
export const AIMS = {
  first: { name: 'First', blurb: 'the one nearest the hearth', score: (e) => e.d },
  strong: { name: 'Strongest', short: 'Strong', blurb: 'the one with the most life left', score: (e) => e.hp * 1000 + e.d },
  last: { name: 'Last', blurb: 'the one nearest the gate', score: (e) => -e.d },
  close: { name: 'Closest', short: 'Close', blurb: 'the one nearest the tower', score: (e, t) => -Math.hypot(e.x - t.x, e.y - t.y) },
};
export const AIMED = { watch: 'first', ballista: 'strong', forge: 'first' }; // towers that aim, and where they aim at first
export const aimOf = (t) => t.aim || AIMED[t.kind];
export function setAim(t, aim) {
  if (!AIMED[t.kind] || !AIMS[aim]) return false;
  t.aim = aim;
  return true;
}
// A stunned foe always gets a step in (v0.54, Eric 24 Dec: signal towers with the chant combo held
// foes still in a loop). When a stun from a tower, a hero or a skill wears off, the foe can't be
// stunned again for STUN_FREE seconds, so a chain of stuns can slow it but never stop it for good.
// Stronger fixes (stuns wearing thinner each time) took too much from signal towers in the balance
// runs. The number is a draft.
// v0.56 (Eric, 26 Dec: signal towers could still stun-lock): each stun also leaves a foe harder to
// stun: STUN_RES.per more resistance a time, up to STUN_RES.max, wearing off at STUN_RES.fade a second
// while it walks free. Drafts.
export const STUN_FREE = 0.5;
export const STUN_RES = { per: 0.2, max: 0.7, fade: 0.1 };
export function stunFoe(e, amount) {
  if (e.free > 0) return;
  const got = amount * (1 - (e.sres || 0));
  e.sres = Math.min(STUN_RES.max, (e.sres || 0) + STUN_RES.per);
  if (got < 0.05) return;
  e.stun = Math.max(e.stun, got);
  e.stunned = true;
}
export function pickTarget(t, list) {
  const score = AIMS[aimOf(t)].score;
  let best = list[0];
  for (const e of list) if (score(e, t) > score(best, t)) best = e;
  return best;
}

export function upgrade(S, t, path = 0) {
  if (!canUpgrade(S, t, path)) return false;
  const paid = nextUpgrades(S, t)[path].cost;
  S.crowns -= paid;
  if (t.level === 2) { t.path = path; t.mcost = paid; }
  if (t.level === 3) t.xcost = paid;
  t.level++;
  if (t.level === 3 && S.deedsRun) S.deedsRun.mastered = true;
  t.pop = 0.4;
  S.events.push({ type: 'upgrade', kind: t.kind, level: t.level });
  return true;
}

// Pull a tower down for half of what it cost, to build something else there.
export const pullDownRefund = (t, S) => (S && S.freeMove ? towerWorth(t) : Math.floor(towerWorth(t) / 2));
export function pullDown(S, t) {
  const i = S.towers.indexOf(t);
  if (i < 0 || S.phase === 'road') return false;
  S.towers.splice(i, 1);
  const back = pullDownRefund(t, S);
  S.crowns += back;
  S.texts.push({ x: t.x, y: t.y - 20, text: '+' + back, t: 0, coin: true });
  S.events.push({ type: 'pulldown', kind: t.kind });
  return true;
}

// ---------- the wave ----------

// The season recap: one line per wave held or lost, kept with the run.
function markWave(S) { S.mark = { embers: S.embers, killed: S.killed, spawned: S.spawned }; }
// Saltmere: the Wren's cannon fires on the thickest stretch of road every so often during a wave.
function broadsideStep(S, dt) {
  const b = S.broadside;
  if (!b || S.phase !== 'wave') return;
  b.next -= dt;
  if (b.next > 0) return;
  b.next = b.every;
  const live = S.enemies.filter((e) => !e.dead && !(e.air > 0));
  if (!live.length) return;
  let best = null, most = 0;
  for (const e of live) { const n = live.filter((o) => Math.hypot(o.x - e.x, o.y - e.y) <= b.radius).length; if (n > most) { most = n; best = e; } }
  const at = { x: best.x, y: best.y };
  for (const e of live) if (Math.hypot(e.x - at.x, e.y - at.y) <= b.radius) damage(S, e, b.burst * (ENEMIES[e.type].boss ? 0.5 : 1), 2);
  S.events.push({ type: 'broadside', x: at.x, y: at.y });
  S.fx.push({ type: 'emberfall', x: at.x, y: at.y, r: b.radius, t: 0 }, { type: 'icon', art: 'ic-sk-broadside', x: at.x, y: at.y - 26, t: 0, life: 1.4 });
  S.shake = Math.max(S.shake, 0.4);
  S.texts.push({ x: at.x, y: at.y - 10, text: 'The Wren fires!', t: 0, big: true });
}
function closeWave(S, how) {
  const m = S.mark || { embers: S.embers, killed: S.killed, spawned: S.spawned };
  if (how !== 'lost') {
    const tal = S.tal || {};
    if (tal.mendWave && S.embers > 0 && S.embers < S.maxEmbers) S.embers++; // Banked fire
  }
  (S.recap ||= []).push({ w: S.wave, lost: Math.max(0, m.embers - S.embers), turned: S.killed - m.killed, came: S.spawned - m.spawned, how, boss: !!seasonOf(S).waves[S.wave]?.boss });
  if (S.recap.length > 12) S.recap = S.recap.slice(-12);
  S.mark = null;
}
export function startWave(S) {
  if (S.phase !== 'prep') return;
  markWave(S);
  S.freeMove = false;
  S.movedBack = 0;
  const w = seasonOf(S).waves[S.wave];
  const q = [];
  for (const [type, count, gap, delay] of w.groups) for (let i = 0; i < count; i++) q.push({ type, t: delay + i * gap, i });
  q.sort((a, b) => a.t - b.t);
  S.queue = q;
  S.waveTime = 0;
  S.phase = 'wave';
  if ((S.tal || {}).spellsFresh) S.spellAt = {}; // Ready lore
  S.events.push({ type: 'wavestart', wave: S.wave });
}

// Calling the next wave while the last of this one is still on the road: the held-wave crowns now,
// half as much again on top, and no market this break. Not into a boss wave or past the season's end.
// The bonus is paid by the time the call saves: the longest any walker still has to go, up to 20 seconds.
export function earlyBonus(S) {
  const wb = seasonOf(S).waveBonus;
  let secs = 0;
  for (const e of S.enemies) if (!e.dead) secs = Math.max(secs, (S.path.len - e.d) / Math.max(1, e.speed));
  return Math.max(1, Math.min(wb, Math.round((wb * secs) / 20)));
}
export function canCallEarly(S) {
  if (S.phase !== 'wave' || S.queue.length || !S.enemies.length) return false;
  const sn = seasonOf(S);
  if (S.wave >= sn.waves.length - 1) return false;
  return !sn.waves[S.wave + 1].boss;
}
export function callEarly(S) {
  if (!canCallEarly(S)) return false;
  const sn = seasonOf(S);
  const got = sn.waveBonus + earlyBonus(S);
  S.guards = [];
  closeWave(S, 'early');
  markWave(S);
  S.earned.waves++;
  S.crowns += got;
  S.texts.push({ x: W / 2, y: H / 2, text: 'Called early  +' + got, t: 0, coin: true, big: true });
  S.wave++;
  const w = sn.waves[S.wave];
  const q = [];
  for (const [type, count, gap, delay] of w.groups) for (let i = 0; i < count; i++) q.push({ type, t: delay + i * gap, i });
  S.queue = q.sort((a, b) => a.t - b.t);
  S.waveTime = 0;
  S.early = (S.early || 0) + 1;
  S.events.push({ type: 'wavestart', wave: S.wave, early: true });
  return true;
}

function spawn(S, type, i, d = 0) {
  const def = ENEMIES[type];
  const sn = seasonOf(S);
  const grow = def.grow === false ? (sn.bossHp && def.boss ? sn.bossHp / def.hp : 1) : sn.hpMul * (1 + sn.growth * waveStep(S, sn));
  const hp = Math.round((def.hp * grow + (def.boss ? 0 : i * 0.4)) * hpMulOf(S) * (S.tough || 1));
  const [x, y] = pointAt(S, d);
  const e = { type, d, x, y, hp, maxHp: hp, speed: def.speed * (S.speedMul || 1), stun: 0, hit: 0, dead: false, bob: Math.random() * 6, walk: 0, air: 0, call: 0 };
  if (S.fork && !def.boss) e.alt = rand(S) < 0.5; // which way round the fork; bosses keep to the road
  S.enemies.push(e);
  S.spawned++;
  if (def.boss) { S.boss = e; S.events.push({ type: 'bossenter' }); }
}

// Three different offers the player can take right now.
export function rollOffers(S) {
  const pool = Object.keys(OFFERS).filter((k) => OFFERS[k].ok(S));
  const out = [];
  while (out.length < (S.marketSize || 3) && pool.length) out.push(pool.splice(Math.floor(rand(S) * pool.length), 1)[0]);
  return out;
}

export function pickOffer(S, k) {
  if (S.phase !== 'market' || !S.offers.includes(k)) return false;
  OFFERS[k].apply(S);
  S.offers = [];
  S.phase = 'prep';
  S.events.push({ type: 'picked', offer: k });
  if (isBossWave(S)) S.events.push({ type: 'bosscard' });
  return true;
}

// ---------- tappable surprises (v0.49, Eric 21 Dec; kinds and rewards are drafts) ----------
// Now and then during a wave something turns up in the grass beside the road for a few seconds:
// a dropped strongbox (crowns), a stray hearth-spark (an ember back, or crowns at a full hearth),
// or a messenger crow (a few crowns and a line of news). A tap takes it.
export const FINDS = {
  chest: { life: 7, weight: 5 },
  spark: { life: 6, weight: 2 },
  crow: { life: 8, weight: 3 },
};
function findStep(S, dt) {
  S.finds = (S.finds || []).filter((f) => S.time < f.until);
  if (S.findAt === undefined) S.findAt = S.time + 25 + rand(S) * 20;
  if (S.time < S.findAt) return;
  S.findAt = S.time + 35 + rand(S) * 30;
  const free = [];
  for (let c = 0; c < COLS; c++) for (let r = 1; r < ROWS - 1; r++) {
    if (S.roadSet.has(key(c, r)) || isHearth(c, r) || towerAt(S, c, r) || isSpot(S, c, r)) continue;
    free.push([c, r]);
  }
  if (!free.length) return;
  const [c, r] = free[Math.floor(rand(S) * free.length)];
  const kinds = Object.keys(FINDS), total = kinds.reduce((a, k) => a + FINDS[k].weight, 0);
  let roll = rand(S) * total, kind = kinds[0];
  for (const k of kinds) { if ((roll -= FINDS[k].weight) < 0) { kind = k; break; } }
  const [x, y] = cellCenter(c, r);
  S.finds.push({ kind, x, y, born: S.time, until: S.time + FINDS[kind].life });
  S.events.push({ type: 'find' });
}
export function tapFind(S, x, y) {
  const f = (S.finds || []).find((g) => Math.hypot(g.x - x, g.y - y) <= 30);
  if (!f) return null;
  S.finds = S.finds.filter((g) => g !== f);
  let gain = 0;
  if (f.kind === 'spark' && S.embers < S.maxEmbers) { S.embers++; S.texts.push({ x: f.x, y: f.y - 20, text: '+1 ember', t: 0, big: true }); }
  else { gain = f.kind === 'chest' ? 10 + 5 * (S.season || 0) : f.kind === 'crow' ? 5 : 8; S.crowns += gain; S.texts.push({ x: f.x, y: f.y - 20, text: '+' + gain, t: 0, coin: true }); }
  S.fx.push({ type: 'ring', x: f.x, y: f.y, r: 22, t: 0 });
  S.events.push({ type: 'found', kind: f.kind });
  return f;
}

// ---------- boss moves (v0.49, Eric 21 Dec; names and numbers are drafts) ----------
// Each boss does one thing now and then that the player can answer with a tap on it:
// Breck grabs crowns and runs (tap him to make him drop them), the great Auger burrows out of
// reach (tap the mound to dig it up), Dreid calls up a stone ward (tap it three times to crack it),
// Vile draws breath for a war cry that hastens every foe near (tap to cut it short).
// The bots never tap, so a move left unanswered costs something but never decides a year.
export const BOSS_MOVES = {
  breck: { every: 11, first: 6, name: 'Grab and run', hint: 'Tap Breck to make him drop the crowns' },
  greatauger: { every: 15, first: 8, name: 'Burrow', hint: 'Tap the mound to dig it up' },
  dreid: { every: 12, first: 6, name: 'Stone ward', hint: 'Tap Dreid to crack the ward' },
  vile: { every: 12, first: 6, name: 'War cry', hint: 'Tap Vile to cut the cry short' },
};
export const moveOn = (e) => !!(e && (e.dash > 0 || e.under > 0 || e.shield > 0 || e.cry > 0));
function bossMoves(S, e, dt) {
  const mv = BOSS_MOVES[e.type];
  if (!mv || e.dead) return;
  if (e.dash > 0) { e.dash -= dt; if (e.dash <= 0) { e.dash = 0; if (e.loot) { S.texts.push({ x: e.x, y: e.y - 30, text: 'Got away with ' + e.loot, t: 0, stolen: true }); e.loot = 0; } } }
  if (e.under > 0) { e.under -= dt; if (e.under <= 0) { e.under = 0; S.fx.push({ type: 'burst', x: e.x, y: e.y, t: 0, life: 0.7 }); S.events.push({ type: 'emerge' }); } }
  if (e.shield > 0 && S.time > (e.shieldUntil || 0)) { e.shield = 0; e.shieldMax = 0; }
  if (e.cry > 0) {
    e.cry -= dt;
    if (e.cry <= 0) {
      e.cry = 0;
      for (const o of S.enemies) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 130) o.haste = S.time + 4;
      S.fx.push({ type: 'ring', x: e.x, y: e.y, r: 130, t: 0, fire: true });
      S.texts.push({ x: e.x, y: e.y - 40, text: 'War cry!', t: 0, big: true });
      S.shake = Math.max(S.shake, 0.8);
      S.events.push({ type: 'warcry' });
    }
  }
  if (moveOn(e)) return;
  e.mv = (e.mv === undefined ? mv.every - mv.first : e.mv) + dt;
  if (e.mv < mv.every || e.stun > 0) return;
  e.mv = 0;
  if (e.type === 'breck') {
    const took = Math.min(S.crowns, 25 + 5 * (S.season || 0));
    if (!took) return;
    S.crowns -= took; e.loot = took; e.dash = 3.2;
    S.texts.push({ x: e.x, y: e.y - 30, text: '-' + took + ' crowns', t: 0, stolen: true });
  } else if (e.type === 'greatauger') {
    e.under = 2.2; e.air = 0;
  } else if (e.type === 'dreid') {
    e.shieldMax = e.shield = Math.round(e.maxHp * 0.1); e.shieldUntil = S.time + 9; e.taps = 0;
  } else if (e.type === 'vile') {
    e.cry = 1.8;
  }
  S.boss = S.boss || e;
  S.events.push({ type: 'bossmove', kind: e.type });
}
// A tap at (x, y) in world units: answers a boss move under the finger. Returns what happened.
export function tapBoss(S, x, y) {
  if (S.phase !== 'wave') return null;
  for (const e of S.enemies) {
    if (e.dead || !ENEMIES[e.type].boss || !moveOn(e)) continue;
    if (Math.hypot(e.x - x, e.y - 10 - y) > 36) continue;
    if (e.dash > 0) {
      if (e.loot) { S.crowns += e.loot; S.texts.push({ x: e.x, y: e.y - 30, text: '+' + e.loot + ' crowns back', t: 0, coin: true }); }
      e.loot = 0; e.dash = 0; e.stun = Math.max(e.stun, 1.6);
      S.events.push({ type: 'answered' }); return 'Breck dropped the crowns';
    }
    if (e.under > 0) {
      e.under = 0; e.stun = Math.max(e.stun, 2); e.dug = S.time + 4;
      S.fx.push({ type: 'burst', x: e.x, y: e.y, t: 0, life: 0.7 });
      S.texts.push({ x: e.x, y: e.y - 34, text: 'Dug up!', t: 0, big: true });
      S.events.push({ type: 'answered' }); return 'The Auger is dug up';
    }
    if (e.shield > 0) {
      e.shield = Math.max(0, e.shield - Math.ceil(e.shieldMax / 3));
      S.fx.push({ type: 'ring', x: e.x, y: e.y, r: 22, t: 0 });
      if (e.shield <= 0) { e.shieldMax = 0; e.stun = Math.max(e.stun, 1); S.texts.push({ x: e.x, y: e.y - 34, text: 'Ward broken!', t: 0, big: true }); S.events.push({ type: 'answered' }); return 'The ward is broken'; }
      S.events.push({ type: 'chip' }); return 'The ward cracks';
    }
    if (e.cry > 0) {
      e.cry = 0; e.stun = Math.max(e.stun, 1.2);
      S.texts.push({ x: e.x, y: e.y - 34, text: 'Cut short!', t: 0, big: true });
      S.events.push({ type: 'answered' }); return 'The war cry is cut short';
    }
  }
  return null;
}
// Harm that a boss's move soaks up first: little reaches a burrowed Auger, and Dreid's ward
// takes the blows until it breaks. Returns what gets through.
function soak(e, amount) {
  if (e.under > 0) return amount * 0.3; // most blows glance off the earth
  if (e.shield > 0) { const k = Math.min(e.shield, amount); e.shield -= k; if (e.shield <= 0) e.shieldMax = 0; return amount - k; }
  return amount;
}

function damage(S, e, amount, pierce = 0, by = null) {
  if (e.dead) return;
  if (ENEMIES[e.type].veil) e.seenUntil = (S.time || 0) + SHADE_SEEN.after; // a blow shows where a shade is
  const armor = Math.max(0, (ENEMIES[e.type].armor || 0) - pierce);
  amount = Math.max(1, Math.round((amount - armor) * (1 + (e.expose || 0) + (e.dug > 0 && e.dug > (S.time || 0) ? 0.3 : 0))));
  amount = Math.round(soak(e, amount));
  if (!amount) return;
  e.hp -= amount;
  if (by) { by.dealt = (by.dealt || 0) + amount; e.by = by; if (by.c !== undefined) gainXp(S, by, 1); }
  e.hit = 0.12;
  S.texts.push({ x: e.x, y: e.y - 14, text: String(amount), t: 0 });
  if (e.hp <= 0) fell(S, e);
}

// Fire eats through armor, a little each frame.
function burn(S, e, dt) {
  if (e.dead || !e.burn) return;
  e.burn.time -= dt;
  e.hp -= soak(e, e.burn.dps * dt);
  if (e.burn.by) { e.burn.by.dealt = (e.burn.by.dealt || 0) + e.burn.dps * dt; e.by = e.burn.by; }
  if (e.burn.time <= 0) e.burn = null;
  if (e.hp <= 0) fell(S, e);
}

// ---------- the garrison ----------
// Its men, kept at full strength between waves and rebuilt when the tower is upgraded.
export function musterOf(t, S) {
  const d = stats(t, S);
  if (!t.men || t.men.length !== d.men) t.men = Array.from({ length: d.men }, (_, i) => (t.men && t.men[i]) || { hp: d.mhp, down: 0 });
  for (const m of t.men) if (m.hp > d.mhp) m.hp = d.mhp;
  return t.men;
}
// Where a garrison's men stand: the nearest point of road in its reach, or null.
export function postOf(S, t) {
  if (Number.isFinite(t.rally) && t.rally >= 0 && t.rally <= S.path.len) {
    const [x, y] = pointAt(S, t.rally);
    if (Math.hypot(x - t.x, y - t.y) <= stats(t, S).range + 1) return t.rally;
  }
  const p = nearestOnRoad(S, t.x, t.y);
  return p.off <= stats(t, S).range ? p.d : null;
}
// The player moves a garrison's men to a point on the road, if it's on the road and in the tower's reach.
export function setRally(S, t, x, y) {
  if (!POSTED[t.kind]) return false;
  const p = nearestOnRoad(S, x, y);
  if (p.off > 16) return false;
  const [px, py] = pointAt(S, p.d);
  if (Math.hypot(px - t.x, py - t.y) > stats(t, S).range) return false;
  t.rally = Math.round(p.d * 10) / 10;
  for (const e of S.enemies) if (e.heldBy === t) { e.heldBy = null; e.held = false; }
  return true;
}
function garrisonPosts(S, dt) {
  const posts = [];
  for (const t of S.towers) {
    if (!POSTED[t.kind]) continue;
    const d = stats(t, S);
    const men = musterOf(t, S);
    for (const m of men) {
      if (m.hp > 0) continue;
      m.down -= dt;
      if (m.down <= 0) { m.hp = d.mhp; m.down = 0; }
    }
    t.post = postOf(S, t);
    if (t.post === null) continue;
    const up = d.bows ? 0 : men.filter((m) => m.hp > 0).length; // bowmen hold no one
    const n = S.enemies.filter((e) => !e.dead && e.heldBy === t).length;
    posts.push({ t, d: t.post, cap: up, n });
  }
  return posts;
}
// Each standing man fights the walker he holds, and takes its blows; an idle man gets his breath back.
function garrisonFight(S, p, dt) {
  const t = p.t, d = stats(t, S);
  if (d.bows) { // bowmen: each standing man looses an arrow at the foe furthest on within his reach
    const [px, py] = pointAt(S, p.d);
    t.men.forEach((m, i) => {
      if (m.hp <= 0) return;
      m.cool = (m.cool || 0) - dt;
      if (m.cool > 0) return;
      const e = S.enemies.filter((x) => !x.dead && !unseen(x) && Math.hypot(x.x - px, x.y - py) <= d.bows).sort((a, b) => b.d - a.d)[i % 2];
      const f = e || S.enemies.find((x) => !x.dead && !unseen(x) && Math.hypot(x.x - px, x.y - py) <= d.bows);
      if (!f) return;
      m.cool = 0.8;
      S.shots.push({ x: px + (i - 1) * 9, y: py - 8, px: px + (i - 1) * 9, py: py - 8, target: f, damage: d.mdps * 0.8 * (S.time < (t.rallyUntil || 0) ? 2 : 1), by: t });
    });
    return;
  }
  const held = S.enemies.filter((e) => !e.dead && e.heldBy === t && e.held);
  const men = t.men.filter((m) => m.hp > 0);
  men.forEach((m, i) => {
    const e = held[i];
    if (!e) { m.hp = Math.min(d.mhp, m.hp + 6 * dt); return; }
    const def = ENEMIES[e.type];
    const harm = d.mdps * dt * (S.time < (t.rallyUntil || 0) ? 2 : 1) * Math.max(0.3, 1 - (def.armor || 0) * 0.12) * (1 + (e.expose || 0));
    e.hp -= harm;
    t.dealt = (t.dealt || 0) + harm;
    gainXp(S, t, dt); // a man fighting earns a strike's worth each second
    e.by = t;
    if (e.hp <= 0) { fell(S, e); return; }
    if (e.stun > 0) return; // a stunned walker can't strike back
    m.hp -= (def.blow || 4 * def.harm) * dt;
    if (m.hp <= 0) { m.hp = 0; m.down = d.respawn; e.heldBy = null; e.held = false; S.events.push({ type: 'manDown' }); }
  });
  // More walkers held than men standing: the extras slip loose.
  for (let i = men.length; i < held.length; i++) { held[i].heldBy = null; held[i].held = false; }
}

function fell(S, e) {
  if (e.dead) return;
  {
    const def = ENEMIES[e.type];
    e.dead = true;
    S.killed++;
    if (e.by) e.by.kills = (e.by.kills || 0) + 1; // the tower that landed the last blow
    const thief = !def.boss && e.by && S.hero && e.by === S.hero ? HEROES[S.hero.kind].thief || 0 : 0; // The Fox lifts a purse
    const bounty = (def.boss ? 0 : (S.tal || {}).bounty || 0) + thief;
    S.crowns += def.reward + bounty;
    S.fx.push({ type: 'puff', x: e.x, y: e.y, t: 0, kind: e.type, boss: !!def.boss });
    S.texts.push({ x: e.x, y: e.y - 26, text: '+' + (def.reward + bounty), t: 0, coin: true });
    if (def.boss) {
      // Bosses are driven off, never killed: the quest is still theirs to finish.
      S.bossOff = true;
      S.earned.bosses++;
      if (e.loot) { S.crowns += e.loot; e.loot = 0; }
      if (S.deedsRun) S.deedsRun.off[e.type] = true;
      S.boss = null;
      S.texts.push({ x: e.x, y: e.y - 44, text: 'Driven off!', t: 0, big: true });
      S.shake = 0.8;
      S.events.push({ type: 'bossoff' });
    } else S.events.push({ type: 'kill' });
  }
}

export function update(S, dt) {
  S.time += dt;
  if (S.hero && S.phase !== 'wave' && S.path) heroWalk(S, dt);
  S.shake = Math.max(0, S.shake - dt * 3);
  for (const t of S.towers) t.pop = Math.min(1, t.pop + dt * 4);

  if (S.phase === 'wave') {
    S.waveTime += dt;
    while (S.queue.length && S.queue[0].t <= S.waveTime) {
      const q = S.queue.shift();
      spawn(S, q.type, q.i);
    }

    const lamps = S.towers.filter((t) => t.kind === 'lamp').map((t) => [t, stats(t, S)]);
    const song = heroUp(S) && HEROES[S.hero.kind].song; // the bard's music slows the road near it
    const ward = heroUp(S) && HEROES[S.hero.kind].ward; // the warden's ward: foes in it take more harm
    const zone = S.wardZone && S.time < S.wardZone.until ? S.wardZone : null;
    cameoStep(S, dt);
    broadsideStep(S, dt);
    findStep(S, dt);
    const posts = garrisonPosts(S, dt);
    heroWalk(S, dt);
    if (heroUp(S) && !S.hero.walking) {
      const h = S.hero;
      posts.unshift({ t: h, d: h.d, cap: HEROES[h.kind].holds, n: S.enemies.filter((e) => !e.dead && e.heldBy === h).length, hero: true });
    }
    for (const e of S.enemies) {
      e.hit = Math.max(0, e.hit - dt);
      const def = ENEMIES[e.type];
      burn(S, e, dt);
      if (def.boss) bossMoves(S, e, dt);
      // In a lamplighter's light: slower, and an Auger on the ground stays there.
      let slow = 0, expose = 0, inLight = false;
      for (const [t, ld] of lamps) {
        if (Math.hypot(e.x - t.x, e.y - t.y) > ld.range) continue;
        inLight = true;
        slow = Math.max(slow, ld.slow); expose = Math.max(expose, ld.expose || 0);
        if (S.time < (t.flareUntil || 0)) { expose = Math.max(expose, 0.5); if (e.air > 0) { e.air = 0; e.walk = 0; } }
      }
      if (song && Math.hypot(e.x - S.hero.x, e.y - S.hero.y) <= song.range) slow = Math.max(slow, song.slow);
      if (ward && Math.hypot(e.x - S.hero.x, e.y - S.hero.y) <= ward.range) expose = Math.max(expose, ward.expose);
      if (zone && Math.hypot(e.x - zone.x, e.y - zone.y) <= zone.r) { expose = Math.max(expose, zone.expose); slow = Math.max(slow, zone.slow); }
      if (S.wardstone && e.d >= S.path.len * (1 - S.wardstone.share)) { slow = Math.max(slow, S.wardstone.slow); expose = Math.max(expose, S.wardstone.expose); } // Greyveil's ward-stone
      if (e.chill) { slow = Math.max(slow, e.chill.slow); e.chill.time -= dt; if (e.chill.time <= 0) e.chill = null; }
      e.lit = slow > 0;
      e.expose = expose;
      if (def.veil) {
        e.seen = inLight || S.time < (e.seenUntil || 0)
          || (heroUp(S) && Math.hypot(e.x - S.hero.x, e.y - S.hero.y) <= SHADE_SEEN.hero)
          || S.towers.some((t) => Math.hypot(e.x - t.x, e.y - t.y) <= SHADE_SEEN.tower);
      }
      if (e.free > 0) e.free -= dt;
      if (e.sres && !(e.stun > 0)) e.sres = Math.max(0, e.sres - STUN_RES.fade * dt);
      if (e.stun > 0) { e.stun -= dt; if (e.stun <= 0 && e.stunned) { e.stunned = false; e.free = STUN_FREE; } }
      else {
        const quick = (e.dash > 0 ? 1.6 : 1) * (e.under > 0 ? 1.25 : 1) * (e.haste > S.time ? 1.3 : 1);
        // On the far way round a fork the walk is longer, so progress along the road goes slower.
        const far = onFork(S, e) ? (S.fork.dB - S.fork.dA) / S.fork.alt.len : 1;
        const step = e.speed * quick * (e.air > 0 ? def.hop.mul : 1) * (1 - (def.boss ? slow / 2 : slow)) * dt * far;
        const was = e.d;
        e.d += step;
        // The watch holds the road: a walker reaching them stops there (bosses and fliers pass).
        e.held = false;
        if (S.guards && S.guards.length && !def.boss && !(e.air > 0) && !onFork(S, e)) {
          for (const g of S.guards) {
            if (was > g.d + 0.5 || e.d < g.d) continue;
            if (e.heldBy !== g) { if (g.left <= 0) continue; g.left--; e.heldBy = g; }
            e.d = g.d; e.held = true;
            break;
          }
        }
        if (!e.held && posts.length && !def.boss && !(e.air > 0) && !onFork(S, e)) {
          for (const p of posts) {
            if (was > p.d + 0.5 || e.d < p.d) continue;
            if (e.heldBy !== p.t) { if (p.n >= p.cap) continue; p.n++; e.heldBy = p.t; }
            e.d = p.d; e.held = true;
            break;
          }
        }
        if (def.hop && !(e.under > 0)) {
          if (e.air > 0) { e.air -= step; if (e.air <= 0) { e.air = 0; e.walk = 0; } }
          else if (!e.lit && (e.walk += step) >= def.hop.every) { e.air = def.hop.len; S.events.push({ type: 'takeoff' }); }
        }
      }
      if (def.heals && !e.dead && !(e.stun > 0) && (e.mend = (e.mend || 0) + dt) >= def.heals.every) { // a stunned mender can't mend
        e.mend = 0;
        let any = false;
        for (const o of S.enemies) {
          if (o.dead || o === e || o.hp >= o.maxHp || Math.hypot(o.x - e.x, o.y - e.y) > def.heals.radius) continue;
          o.hp = Math.min(o.maxHp, o.hp + o.maxHp * def.heals.share * (ENEMIES[o.type].boss ? 0.25 : 1));
          any = true;
        }
        if (any) { S.fx.push({ type: 'ring', x: e.x, y: e.y, r: def.heals.radius, t: 0, mend: true }); S.events.push({ type: 'mend' }); }
      }
      if (def.calls && !e.dead && (e.call += dt) >= def.calls.every) {
        e.call = 0;
        for (let k = 0; k < def.calls.count; k++) spawn(S, def.calls.type, k, Math.max(0, e.d - 12 - k * 14));
        S.events.push({ type: 'call' });
      }
      [e.x, e.y] = foePoint(S, e);
      if (e.d >= S.path.len && !e.dead && S.wardLeft > 0 && !def.boss) {
        // Last light: the first walker to reach the door is turned back there, and does no harm.
        e.dead = true; S.wardLeft--;
        S.fx.push({ type: 'ring', x: e.x, y: e.y, r: 34, t: 0, fire: true });
        S.texts.push({ x: e.x, y: e.y - 30, text: 'Turned at the door', t: 0 });
        S.events.push({ type: 'ward' });
      }
      if (e.d >= S.path.len && !e.dead) {
        e.dead = true;
        S.leaked++;
        if (S.deedsRun) S.deedsRun.seasonLeak++;
        S.seasonLost = (S.seasonLost || 0) + Math.min(S.embers, def.harm);
        S.embers = Math.max(0, S.embers - def.harm);
        if (def.steal) {
          const took = Math.min(S.crowns, Math.round(def.steal * (S.stealMul || 1)));
          S.crowns -= took;
          if (took) S.texts.push({ x: e.x + 30, y: e.y - 20, text: '-' + took + ' crowns', t: 0, stolen: true });
        }
        if (def.boss) S.boss = null;
        S.shake = def.boss ? 1.6 : 1;
        S.fx.push({ type: 'ember', x: e.x, y: e.y, t: 0 });
        S.events.push({ type: 'leak', boss: !!def.boss });
      }
    }

    if (S.guards && S.guards.length) {
      for (const g of S.guards) {
        for (const e of S.enemies) if (!e.dead && e.heldBy === g && e.held) { e.hp -= g.dps * dt; if (e.hp <= 0) fell(S, e); }
        if (S.time >= g.until) for (const e of S.enemies) if (e.heldBy === g) e.heldBy = null;
      }
      S.guards = S.guards.filter((g) => S.time < g.until);
    }

    for (const p of posts) if (!p.hero) garrisonFight(S, p, dt);
    heroFight(S, dt);
    heroShoot(S, dt);

    const cairns = S.towers.filter((t) => t.kind === 'cairn').map((t) => [t, stats(t, S)]);
    for (const t of S.towers) {
      if (PASSIVE[t.kind] || POSTED[t.kind]) {
        t.fired = Math.max(0, t.fired - dt);
        // A cairn or a lamp earns its experience by the seconds foes walk in its reach.
        if (PASSIVE[t.kind]) { const rr = stats(t, S).range; if (S.enemies.some((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= rr)) gainXp(S, t, dt * 0.7); }
        continue;
      }
      const def = stats(t, S);
      // A keepers' cairn nearby speeds the reload; the best one counts, they don't stack.
      let aura = 0;
      for (const [c, cd] of cairns) if (Math.hypot(c.x - t.x, c.y - t.y) <= cd.range) aura = Math.max(aura, cd.aura + (S.time < (c.chantUntil || 0) ? 1 : 0));
      const aid = heroAid(S, t);
      t.boosted = aura > 0 || aid.boost > 0;
      t.heroed = aid.power > 0;
      t.cool -= dt * (1 + aura + aid.boost);
      if (aid.power) def.damage *= 1 + aid.power;
      t.fired = Math.max(0, t.fired - dt);
      if (t.cool > 0) continue;
      const all = S.enemies.filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= def.range);
      // A burst strikes everything near; the others aim, and can't aim at a shade nobody sees.
      const inRange = t.kind === 'signal' ? all : all.filter((e) => !unseen(e));
      if (!inRange.length) continue;
      if (t.kind === 'watch') {
        const target = pickTarget(t, inRange);
        S.shots.push({ x: t.x, y: t.y - 10, px: t.x, py: t.y - 10, target, damage: def.damage, pierce: def.pierce, burn: def.burn, by: t });
        S.events.push({ type: 'arrow' });
      } else if (t.kind === 'forge') {
        const fresh = inRange.filter((e) => !(e.burn && e.burn.time > 1)); // spread the fire when it can
        const target = pickTarget(t, fresh.length ? fresh : inRange);
        S.shots.push({ x: t.x, y: t.y - 8, px: t.x, py: t.y - 8, target, damage: def.damage, pierce: def.pierce, ember: true, burn: def.burn, splash: def.splash, by: t });
        S.events.push({ type: 'ember' });
      } else if (t.kind === 'ballista') {
        const target = pickTarget(t, inRange);
        S.shots.push({ x: t.x, y: t.y - 8, px: t.x, py: t.y - 8, target, damage: def.damage, pierce: def.pierce, bolt: true, burn: def.burn, by: t });
        S.events.push({ type: 'bolt' });
      } else if (t.kind === 'signal') {
        for (const e of inRange) {
          if (e.air > 0 && !S.buffs.nets) continue; // the burst stays on the ground
          stunFoe(e, def.stun * (ENEMIES[e.type].stunMul || 1));
          damage(S, e, def.damage, def.pierce, t);
        }
        S.fx.push({ type: 'ring', x: t.x, y: t.y, r: def.range, t: 0 });
        S.events.push({ type: 'burst' });
      }
      t.cool = def.cooldown;
      t.fired = 0.15;
    }

    for (const s of S.shots) {
      if (s.target.dead) { s.done = true; continue; }
      const dx = s.target.x - s.x;
      const dy = s.target.y - s.y;
      const dist = Math.hypot(dx, dy);
      const step = (s.bolt ? BOLT_SPEED : SHOT_SPEED) * dt;
      s.px = s.x; s.py = s.y;
      if (dist <= step + 4) {
        s.done = true;
        damage(S, s.target, s.damage, s.pierce, s.by);
        if (s.burn && !s.target.dead) s.target.burn = { dps: s.burn.dps, time: s.burn.time, by: s.by };
        if (s.splash) { // ember rain: everything close by catches too
          for (const e of S.enemies) if (!e.dead && e !== s.target && Math.hypot(e.x - s.target.x, e.y - s.target.y) <= s.splash) e.burn = { dps: s.burn.dps, time: s.burn.time, by: s.by };
          S.fx.push({ type: 'ring', x: s.target.x, y: s.target.y, r: s.splash, t: 0, fire: true });
        }
      } else {
        s.x += (dx / dist) * step;
        s.y += (dy / dist) * step;
      }
    }

    S.enemies = S.enemies.filter((e) => !e.dead);
    S.shots = S.shots.filter((s) => !s.done);
  }

  for (const f of S.fx) f.t += dt;
  S.fx = S.fx.filter((f) => f.t < (f.life || (f.type === 'emberfall' ? 0.9 : 0.6)));
  for (const tx of S.texts) tx.t += dt;
  S.texts = S.texts.filter((tx) => tx.t < (tx.life || 0.9));

  if (S.phase === 'wave') {
    if (S.embers <= 0) {
      S.phase = 'lost';
      closeWave(S, 'lost');
      S.events.push({ type: 'lost' });
    } else if (!S.queue.length && S.enemies.length === 0) {
      S.shots = [];
      S.guards = [];
      S.cameo = null; S.wardZone = null;
      for (const t of S.towers) { t.men = null; t.abAt = 0; t.chantUntil = 0; t.flareUntil = 0; t.rallyUntil = 0; } // the garrison rests between waves; abilities are ready again
      const sn = seasonOf(S);
      closeWave(S, 'held');
      S.earned.waves++;
      const thrift = (S.tal || {}).thrift ? Math.min(25, Math.floor(Math.max(0, S.crowns) * 0.05)) : 0;
      S.crowns += sn.waveBonus + thrift;
      S.texts.push({ x: W / 2, y: H / 2, text: 'Wave held  +' + (sn.waveBonus + thrift), t: 0, coin: true, big: true });
      if (S.hero) { const h = S.hero; if (h.hp <= 0) { h.d = h.goal; h.down = 0; } h.hp = heroStats(h, S).maxhp; h.skillAt = 0; h.skillUntil = 0; }
      if (S.night) S.nightHeld = (S.nightHeld || 0) + 1;
      if (S.night && S.wave >= sn.waves.length - 1) {
        // A night held: the next one comes, harder, after a market.
        S.night++;
        S.wave = 0;
        S.bossOff = false;
        const nx = seasonOf(S);
        S.crowns += nx.startBonus;
        S.embers = Math.min(S.maxEmbers, S.embers + nx.mend);
        S.offers = rollOffers(S);
        S.phase = 'market';
        S.events.push({ type: 'market' }, { type: 'nightstart', night: S.night });
      } else if (S.wave >= sn.waves.length - 1) {
        S.earned.seasons++;
        if (S.deedsRun && !S.deedsRun.seasonLeak) S.deedsRun.clean = true; // a whole season and nothing reached the hearth
        (S.stars ||= [])[S.season] = starsFor(S.seasonLost || 0);
        S.phase = isLastSeason(S) ? 'won' : 'turned';
        S.texts.push({ x: W / 2, y: H / 2 - 46, text: (S.stage ? 'Held!' : sn.name + ' held!'), t: 0, big: true, life: 2.5 });
        S.events.push({ type: S.phase === 'won' ? 'won' : 'seasonend' });
      } else {
        S.wave++;
        S.offers = rollOffers(S);
        S.phase = 'market';
        S.events.push({ type: 'market' });
      }
    }
  }
}

// ---------- saving a run ----------
// A run is saved whenever it is between waves. Closing the game mid-wave picks up
// again at the start of that wave, from the last save.

export function snapshot(S) {
  if (S.mode !== 'season' || !['prep', 'market', 'turned'].includes(S.phase)) return null;
  return {
    v: 1, season: S.season, wave: S.wave, phase: S.phase, crowns: S.crowns, embers: S.embers, maxEmbers: S.maxEmbers,
    unlocked: S.unlocked, buffs: S.buffs, freeTower: S.freeTower, spots: [...S.spots], extraLeft: S.extraLeft,
    bossOff: S.bossOff, offers: S.offers, rs: S.rs, killed: S.killed, leaked: S.leaked, spawned: S.spawned,
    earned: S.earned, groundTaken: S.groundTaken || 0, freeMove: !!S.freeMove, night: S.night || 0, nightHeld: S.nightHeld || 0, keptPaid: S.keptPaid || 0, killedPaid: S.killedPaid || 0, renownPaid: S.renownPaid || 0, diff: S.diff, marketSize: S.marketSize || 3, deedsRun: S.deedsRun, recap: S.recap || [], stars: S.stars || [], seasonLost: S.seasonLost || 0, ...(S.replay !== undefined ? { replay: S.replay } : {}), tal: S.tal || {}, wardLeft: S.wardLeft || 0, heroGuard: S.heroGuard || 0, ...(S.stage ? { stage: S.stage } : {}), ...(S.stageMods ? { stageMods: S.stageMods } : {}), ptsGiven: S.ptsGiven || 0, ...(S.route ? { route: S.route } : {}), ...(S.challenge ? { challenge: S.challenge } : {}), tough: S.tough || 1, noSpells: !!S.noSpells, stealMul: S.stealMul || 1, speedMul: S.speedMul || 1, cheap: S.cheap || {}, ...(S.hero ? { hero: { kind: S.hero.kind, goal: S.hero.goal, kills: S.hero.kills || 0, dealt: Math.round(S.hero.dealt || 0) } } : {}), towers: S.towers.map((t) => [t.kind, t.c, t.r, t.level, t.aim || null, t.path || 0, t.kills || 0, Math.round(t.dealt || 0), t.mcost ?? null, t.xcost ?? null, Number.isFinite(t.rally) ? t.rally : null, Math.round(t.xp || 0), t.cap || 0]),
  };
}

// A save that is broken, or from a version that can't be read, gives null and the game starts fresh.
export function restore(snap) {
  try { return checked(restoreRaw(snap)); } catch { return null; }
}
const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
function checked(S) {
  if (!S) return null;
  if (!int(S.season, 0, SEASONS.length - 1) || !int(S.wave, 0, 99) || !int(S.night || 0, 0, 9999)) return null;
  if (!['prep', 'market', 'turned'].includes(S.phase)) return null;
  if (!Number.isFinite(S.crowns) || !Number.isFinite(S.embers) || !(S.embers > 0)) return null;
  if (!DIFFS[S.diff]) S.diff = 'steady';
  if (!Array.isArray(S.offers)) S.offers = [];
  S.stars = Array.isArray(S.stars) ? S.stars.slice(0, 4).map((x) => (int(x, 0, 3) ? x : 0)) : [];
  S.seasonLost = int(S.seasonLost, 0, 999) ? S.seasonLost : 0;
  if (S.replay !== undefined && !(int(S.replay, 0, 3) && S.replay === S.season)) delete S.replay;
  if (S.stage && (!STAGES[S.stage] || (S.replay !== undefined ? S.replay : S.season) !== STAGES[S.stage].look)) return null;
  if (S.challenge && !CHALLENGES[S.challenge]) delete S.challenge;
  for (const k of ['tough', 'stealMul', 'speedMul']) if (!(Number.isFinite(S[k]) && S[k] >= 1 && S[k] <= 3)) S[k] = 1;
  if (!S.cheap || typeof S.cheap !== 'object') S.cheap = {};
  S.recap = Array.isArray(S.recap) ? S.recap.filter((x) => x && int(x.w, 0, 99) && Number.isFinite(x.lost) && Number.isFinite(x.turned) && Number.isFinite(x.came)).slice(-12) : [];
  const seen = new Set();
  for (const t of S.towers) {
    if (!TOWERS[t.kind] || !int(t.c, 0, COLS - 1) || !int(t.r, 0, ROWS - 1) || !int(t.level, 1, 4)) return null;
    if (t.level >= 3 && !TOWERS[t.kind].masters?.[t.path || 0]) return null;
    if (seen.has(t.c + ',' + t.r)) return null;
    seen.add(t.c + ',' + t.r);
  }
  return S;
}
function restoreRaw(snap) {
  if (!snap || snap.v !== 1 || !Array.isArray(snap.towers)) return null;
  const S = newGame({ mode: 'season' });
  for (const k of ['season', 'wave', 'phase', 'crowns', 'embers', 'maxEmbers', 'freeTower', 'extraLeft', 'bossOff',
    'offers', 'rs', 'killed', 'leaked', 'spawned', 'night', 'nightHeld', 'keptPaid', 'killedPaid', 'renownPaid', 'diff', 'marketSize', 'deedsRun', 'recap', 'groundTaken', 'freeMove', 'stars', 'seasonLost', 'replay', 'wardLeft', 'heroGuard', 'stage', 'challenge', 'tough', 'noSpells', 'stealMul', 'speedMul', 'cheap', 'stageMods', 'ptsGiven', 'route']) if (snap[k] !== undefined) S[k] = snap[k];
  if (snap.tal && typeof snap.tal === 'object') { S.tal = {}; for (const [k, v] of Object.entries(snap.tal)) if (Number.isFinite(v) || v === true) S.tal[k] = v; }
  if (S.stage && !STAGES[S.stage]) return null;
  if (S.season || S.stage) setRoadFor(S, S.season);
  if (S.stage && STAGES[S.stage]) { const r = STAGES[S.stage].rules; if (r.broadside) S.broadside = { ...r.broadside, next: r.broadside.every }; if (r.wardstone) S.wardstone = { ...r.wardstone }; } // a stage's own rules come back with the save
  S.unlocked = { ...S.unlocked, ...snap.unlocked };
  S.buffs = { ...S.buffs, ...snap.buffs };
  S.earned = { ...S.earned, ...snap.earned };
  S.spots = new Set(snap.spots);
  // A save from before forks (v0.54) may have a spot or tower where the second way now runs: the
  // spot goes, and the tower is paid back in full.
  const forkCells = new Set(S.fork ? S.fork.cells.map(([c, r]) => key(c, r)) : []);
  for (const k of [...S.spots]) if (forkCells.has(k)) S.spots.delete(k);
  for (const [kind, c, r, level, aim, path, kills, dealt, mcost, xcost, rally, xp, cap] of snap.towers) {
    if (forkCells.has(key(c, r)) && TOWERS[kind] && Number.isInteger(level) && level >= 1 && level <= 4) { try { S.crowns += towerWorth({ kind, level, path, mcost, xcost }); } catch { /* nothing to pay back */ } continue; }
    const [x, y] = cellCenter(c, r);
    S.towers.push({ kind, c, r, x, y, cool: 0, pop: 1, fired: 0, level, ...(aim ? { aim } : {}), ...(path ? { path } : {}), kills: kills || 0, dealt: dealt || 0, ...(Number.isFinite(mcost) ? { mcost } : {}), ...(Number.isFinite(xcost) ? { xcost } : {}), ...(Number.isFinite(rally) ? { rally } : {}), ...(Number.isFinite(xp) && xp > 0 ? { xp } : {}), ...(Number.isInteger(cap) && cap > 0 && cap <= 3 ? { cap } : {}) });
  }
  if (snap.hero && HEROES[snap.hero.kind]) {
    const h = makeHero(S, snap.hero.kind);
    if (h) { h.kills = Math.max(0, snap.hero.kills | 0); h.dealt = snap.hero.dealt || 0; if (Number.isFinite(snap.hero.goal)) h.d = h.goal = Math.max(0, Math.min(S.path.len, snap.hero.goal)); [h.x, h.y] = pointAt(S, h.d); h.hp = heroStats(h, S).maxhp; S.hero = h; }
  }
  return S;
}
