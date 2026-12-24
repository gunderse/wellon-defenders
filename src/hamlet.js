import { DIFFS, ENEMIES, HEROES, heroRankOf, RANK_SEASON_XP, COMBOS } from './game.js';
// The hamlet between runs: what a run brings home, and what it buys for the next run.
// Pure rules, no screen or storage, so the tests can run them.

// The hamlet's chest is counted in crowns, like everything else in the Reach.
export const EARN = { wave: 8, boss: 40, season: 30, keptPer: 10 }; // and 1 crown home for every 10 still in hand
export const earnings = (earned) => earned.waves * EARN.wave + earned.bosses * EARN.boss + earned.seasons * EARN.season;

// Each building has levels; each level costs crowns from the chest and gives a perk to every run after.
export const BUILDINGS = {
  counting: {
    name: 'Counting house', icon: 'ic-f-chest',
    levels: [
      { cost: 80, blurb: 'Start each run with 30 more crowns' },
      { cost: 180, blurb: 'Start each run with 60 more crowns' },
    ],
  },
  smithy: {
    name: 'Smithy', icon: 'ic-b-smithy',
    levels: [
      { cost: 140, blurb: 'Know the bone ballista from the start' },
    ],
  },
  keepers: {
    name: "Keepers' house", icon: 'ic-f-fire',
    levels: [
      { cost: 120, blurb: 'The hearth holds 2 more embers' },
      { cost: 260, blurb: 'The hearth holds 4 more embers' },
    ],
  },
  forgeyard: {
    name: 'Forge yard', icon: 'tw-forge',
    levels: [{ cost: 180, blurb: 'Know the ember forge from the start' }],
  },
  lamphall: {
    name: "Lamplighters' hall", icon: 'tw-lamp',
    levels: [{ cost: 160, blurb: "Know the lamplighter's post from the start" }],
  },
  cross: {
    name: 'Market cross', icon: 'ic-b-carpenter',
    levels: [{ cost: 240, blurb: 'Every market lays out four offers, not three' }],
  },
};

// Deeds: things done once, across all runs, kept in the hamlet. Names are drafts.
export const DEEDS = [
  { id: 'firstwave', name: 'First light', blurb: 'Hold a wave', test: (S) => S.earned.waves > 0 || !!S.night },
  { id: 'breck', name: 'Sent home', blurb: 'Drive off Lord Breck', test: (S) => !!S.deedsRun?.off.breck },
  { id: 'greatauger', name: 'Clear skies', blurb: 'Drive off the great brown Auger', test: (S) => !!S.deedsRun?.off.greatauger },
  { id: 'dreid', name: 'Stone turned', blurb: 'Drive off Dreid', test: (S) => !!S.deedsRun?.off.dreid },
  { id: 'vile', name: 'Into the dark', blurb: 'Drive off Vile', test: (S) => !!S.deedsRun?.off.vile },
  { id: 'master', name: 'Master builder', blurb: 'Upgrade a tower to its master level', test: (S) => !!S.deedsRun?.mastered },
  { id: 'clean', name: 'Not one step', blurb: 'Hold a whole season with nothing reaching the hearth', test: (S) => !!S.deedsRun?.clean },
  { id: 'year', name: 'A year held', blurb: 'Hold all four seasons', test: (S) => (S.phase === 'won' && S.replay === undefined) || !!S.night },
  { id: 'hard', name: 'The hard way', blurb: 'Hold a year on Hard', test: (S) => ((S.phase === 'won' && S.replay === undefined) || !!S.night) && S.diff === 'hard' },
  { id: 'night', name: 'Night watch', blurb: 'Hold five waves of the Long Night', test: (S) => (S.nightHeld || 0) >= 5 },
];
// Marks the deeds a run has done for the first time; returns them.
export function newDeeds(H, S) {
  H.deeds = H.deeds || {};
  const got = DEEDS.filter((d) => !H.deeds[d.id] && d.test(S));
  for (const d of got) H.deeds[d.id] = true;
  return got;
}

// The hamlet's renown: every run adds to it, and each level of renown gives a talent point.
// Numbers are drafts.
export const RENOWN = { wave: 2, boss: 10, season: 10 };
export const MAX_LEVEL = 20;
export const renownFor = (earned) => earned.waves * RENOWN.wave + earned.bosses * RENOWN.boss + earned.seasons * RENOWN.season;
export const renownToNext = (lv) => 40 + 20 * lv; // from level lv to lv + 1
export function levelOf(H) {
  let lv = 0, left = H.renown || 0;
  while (lv < MAX_LEVEL && left >= renownToNext(lv)) { left -= renownToNext(lv); lv++; }
  return { lv, into: left, need: lv < MAX_LEVEL ? renownToNext(lv) : 0 };
}

// The talent tree: three branches of four, each step opened by the one above it.
// The last of each branch is a special. Names and numbers are drafts.
export const BRANCHES = [
  { id: 'wardens', name: 'Wardens', blurb: 'The towers' },
  { id: 'hearth', name: 'Hearth', blurb: 'The hearth, the militia and the Reeve\'s hand' },
  { id: 'purse', name: 'Purse', blurb: 'Crowns' },
  { id: 'heroes', name: 'Heroes', blurb: 'Erwin and Gideon' },
  { id: 'lore', name: 'Lore', blurb: 'The Reeve\'s spells' },
];
export const TALENTS = {
  sharp: { branch: 'wardens', tier: 0, max: 2, name: 'Sharp eyes', icon: 'tw-watch2', blurb: (r) => `Towers reach ${5 * r}% further` },
  steady: { branch: 'wardens', tier: 1, max: 2, name: 'Steady hands', icon: 'tw-ballista2', blurb: (r) => `Towers that shoot hit ${6 * r}% harder` },
  timber: { branch: 'wardens', tier: 2, max: 1, name: 'Seasoned timber', icon: 'ic-b-carpenter', blurb: () => 'Towers cost 10% less to build' },
  masters: { branch: 'wardens', tier: 3, max: 1, special: true, name: 'Master smiths', icon: 'ic-b-smithy', blurb: () => 'Master levels cost a fifth less, and Erwin\'s aid to towers near him is doubled' },
  coals: { branch: 'hearth', tier: 0, max: 2, name: 'Deep coals', icon: 'ic-f-fire', blurb: (r) => `The hearth holds ${r} more ${r === 1 ? 'ember' : 'embers'}` },
  drill: { branch: 'hearth', tier: 1, max: 2, name: 'Village drill', icon: 'fg-militia', blurb: (r) => `Militiamen have ${25 * r}% more life` },
  quick: { branch: 'hearth', tier: 2, max: 1, name: 'Quick hands', icon: 'ic-sp-emberfall', blurb: () => 'Spells come back a fifth sooner' },
  lastlight: { branch: 'hearth', tier: 3, max: 1, special: true, name: 'Last light', icon: 'dtr-hearth', blurb: () => 'The first walker to reach the hearth each season is turned at the door and does no harm' },
  purse: { branch: 'purse', tier: 0, max: 2, name: 'Full purses', icon: 'ic-cart', blurb: (r) => `Start each run with ${20 * r} more crowns` },
  bounty: { branch: 'purse', tier: 1, max: 2, name: 'Bounty', icon: 'ic-f-chest', blurb: (r) => `${r} more ${r === 1 ? 'crown' : 'crowns'} for each foe turned back` },
  thrift: { branch: 'purse', tier: 2, max: 1, name: 'Thrift', icon: 'ic-crown', blurb: () => 'Each wave held pays 5% of the crowns in hand, up to 25' },
  hardy: { branch: 'heroes', tier: 0, max: 2, name: 'Hardy', icon: 'pt-erwin', blurb: (r) => `Heroes have ${20 * r}% more life` },
  keen: { branch: 'heroes', tier: 1, max: 2, name: 'Keen edge', icon: 'pt-gideon', blurb: (r) => `Heroes strike ${15 * r}% harder` },
  ready: { branch: 'heroes', tier: 2, max: 1, name: 'Ready hands', icon: 'ic-ember', blurb: () => "A hero's skill comes back a quarter sooner" },
  stand: { branch: 'heroes', tier: 3, max: 1, special: true, name: 'Still standing', icon: 'ic-r-watchman', blurb: () => 'The first time a hero falls each season, they stay up; and a fallen hero comes back twice as fast' },
  kindle: { branch: 'lore', tier: 0, max: 2, name: 'Kindling', icon: 'ic-sp-emberfall', blurb: (r) => `Ember fall hits ${25 * r}% harder` },
  muster: { branch: 'lore', tier: 1, max: 2, name: 'Longer watch', icon: 'ic-sp-watch', blurb: (r) => `Called watchmen hold ${r} ${r === 1 ? 'second' : 'seconds'} longer and hit harder` },
  wide: { branch: 'lore', tier: 2, max: 1, name: 'Wide hands', icon: 'ic-b-bell', blurb: () => 'Ember fall reaches a quarter wider' },
  stars: { branch: 'lore', tier: 3, max: 1, special: true, name: 'Falling star', icon: 'ic-b-watchfire', blurb: () => 'Ember fall burns twice as long and stuns all it lands on' },
  favour: { branch: 'purse', tier: 3, max: 1, special: true, name: 'Carpenters\' guild', icon: 'tw-watch', blurb: () => 'The first tower of every season is free' },
  // v0.36: each branch's last row is a fork, two specials side by side, and only one can be learned.
  quarter: { branch: 'wardens', tier: 3, max: 1, special: true, name: 'Quartermaster', icon: 'ic-b-carpenter', blurb: () => 'A tower\'s first upgrade costs a third less' },
  banked: { branch: 'hearth', tier: 3, max: 1, special: true, name: 'Banked fire', icon: 'ic-f-fire', blurb: () => 'Each wave held mends one ember, up to the hearth\'s full' },
  chest: { branch: 'purse', tier: 3, max: 1, special: true, name: 'War chest', icon: 'ic-f-chest', blurb: () => 'Each new season brings 50 more crowns' },
  wind: { branch: 'heroes', tier: 3, max: 1, special: true, name: 'Second wind', icon: 'ic-ember', blurb: () => 'Heroes catch their breath three times as fast between blows' },
  lore: { branch: 'lore', tier: 3, max: 1, special: true, name: 'Ready lore', icon: 'ic-sp-watch', blurb: () => 'Every spell is ready again when a wave is sent' },
};
// Two talents on the same row of a branch are a fork: learning one closes the other.
export const forkOf = (id) => Object.keys(TALENTS).find((k) => k !== id && TALENTS[k].branch === TALENTS[id].branch && TALENTS[k].tier === TALENTS[id].tier) || null;
// Points: one for each level of renown, and (v0.50, Eric 21 Dec) one for every season held in a year.
export const pointsOf = (H) => levelOf(H).lv + (H.heldPts || 0) - Object.values(H.talents || {}).reduce((a, b) => a + b, 0);
// A talent can be learned when a point is free, it has ranks left, and the one above it in its branch is learned.
export function canLearn(H, id) {
  const t = TALENTS[id];
  if (!t || pointsOf(H) <= 0) return false;
  const have = (H.talents || {})[id] || 0;
  if (have >= t.max) return false;
  const other = forkOf(id);
  if (other && ((H.talents || {})[other] || 0) > 0) return false; // the other side of the fork was taken
  if (t.tier === 0) return true;
  const above = Object.keys(TALENTS).find((k) => TALENTS[k].branch === t.branch && TALENTS[k].tier === t.tier - 1);
  return ((H.talents || {})[above] || 0) >= 1;
}
export function learn(H, id) {
  if (!canLearn(H, id)) return false;
  (H.talents ||= {})[id] = (H.talents[id] || 0) + 1;
  return true;
}
// Talents can be taken back at no cost, to try another way.
export function unlearnAll(H) { H.talents = {}; }
// What the talents give a run (game.js reads these from S.tal).
export function talentPerks(H) {
  const r = (k) => (H.talents || {})[k] || 0;
  const tal = {};
  if (r('sharp')) tal.reach = 0.05 * r('sharp');
  if (r('steady')) tal.dmg = 0.06 * r('steady');
  if (r('timber')) tal.build = 0.1;
  if (r('masters')) { tal.masters = 0.2; tal.apprentice = 1; }
  if (r('drill')) tal.mhp = 0.25 * r('drill');
  if (r('quick')) tal.spells = 0.2;
  if (r('lastlight')) tal.ward = 1;
  if (r('bounty')) tal.bounty = r('bounty');
  if (r('thrift')) tal.thrift = 1;
  if (r('favour')) tal.favour = 1;
  if (r('hardy')) tal.heroLife = 0.2 * r('hardy');
  if (r('keen')) tal.heroStr = 0.15 * r('keen');
  if (r('ready')) tal.heroSkill = 0.25;
  if (r('stand')) { tal.heroGuard = 1; tal.heroBack = 1; }
  if (r('kindle')) tal.emberDmg = 0.25 * r('kindle');
  if (r('muster')) tal.watchHold = r('muster');
  if (r('wide')) tal.spellWide = 0.25;
  if (r('stars')) tal.emberStun = 1;
  if (r('quarter')) tal.firstUp = 1 / 3;
  if (r('banked')) tal.mendWave = 1;
  if (r('chest')) tal.seasonCrowns = 50;
  if (r('wind')) tal.heroRegen = 1;
  if (r('lore')) tal.spellsFresh = 1;
  return { tal, crowns: 20 * r('purse'), embers: r('coals') };
}

export const badgeKey = (where, c) => `${where}:${c}`;
export const newHamlet = () => ({ v: 1, renown: 0, talents: {}, tales: {}, stageStars: {}, badges: {}, chest: 0, built: { counting: 0, smithy: 0, keepers: 0, forgeyard: 0, lamphall: 0, cross: 0 }, runs: 0, years: 0, best: null, night: 0, turned: 0, deeds: {}, seen: {}, stars: [0, 0, 0, 0] });

// A hamlet read back from storage: anything missing or broken is put right, so an old or damaged
// save never stops the game. Something that isn't a hamlet at all gives a fresh one.
export function cleanHamlet(H) {
  if (!H || typeof H !== 'object' || H.v !== 1) return newHamlet();
  const fresh = newHamlet();
  const n = (v, lo = 0) => (Number.isFinite(v) && v >= lo ? Math.floor(v) : lo);
  const out = { ...fresh, ...H };
  out.heldPts = Math.min(200, n(H.heldPts));
  out.combos = {};
  for (const cb of COMBOS) if (H.combos && H.combos[cb.id]) out.combos[cb.id] = true;
  out.heroXp = {};
  for (const k of Object.keys(HEROES)) if (H.heroXp && n(H.heroXp[k])) out.heroXp[k] = Math.min(100000, n(H.heroXp[k]));
  out.chest = n(H.chest); out.runs = n(H.runs); out.years = n(H.years); out.night = n(H.night); out.turned = n(H.turned);
  out.built = {};
  for (const k of Object.keys(BUILDINGS)) out.built[k] = Math.min(n((H.built || {})[k]), BUILDINGS[k].levels.length);
  out.deeds = {};
  for (const d of DEEDS) if (H.deeds && H.deeds[d.id]) out.deeds[d.id] = true;
  out.seen = {}; // foes met, for the Reeve's ledger
  for (const k of Object.keys(ENEMIES)) if (H.seen && H.seen[k]) out.seen[k] = true;
  out.stars = [0, 1, 2, 3].map((i) => Math.min(3, n((H.stars || [])[i])));
  // Renown came in v0.26: an older hamlet gets renown for what it had already done.
  out.renown = H.renown === undefined ? n(H.runs) * 12 + n(H.years) * 40 + Object.keys(out.deeds).length * 10 : n(H.renown);
  out.stageStars = {};
  for (const [k, v] of Object.entries(H.stageStars || {})) if (/^[a-z]{1,16}$/.test(k)) out.stageStars[k] = Math.min(3, n(v));
  out.badges = {};
  for (const [k, v] of Object.entries(H.badges || {})) if (v === true && /^[a-z0-9]{1,16}:(heroic|iron)$/.test(k)) out.badges[k] = true;
  out.tales = {}; // story scenes seen, for the hamlet's Tales
  for (const [k, v] of Object.entries(H.tales || {})) if (v === true && /^[a-z0-9]{1,16}$/.test(k)) out.tales[k] = true;
  out.talents = {};
  for (const k of Object.keys(TALENTS)) { const v = n((H.talents || {})[k]); if (v) out.talents[k] = Math.min(v, TALENTS[k].max); }
  // Learned in order only, and no more than the level allows; anything else is handed back.
  for (const k of Object.keys(TALENTS).sort((a, b) => TALENTS[a].tier - TALENTS[b].tier)) {
    if (!out.talents[k]) continue;
    const have = out.talents[k]; delete out.talents[k];
    for (let i = 0; i < have; i++) if (!learn(out, k)) break;
  }
  if (!H.best || typeof H.best !== 'object' || !Number.isInteger(H.best.season) || H.best.season < 0 || H.best.season > 3) out.best = null;
  return out;
}

export function perks(H) {
  const tp = talentPerks(H);
  return {
    crowns: ([0, 30, 60][H.built.counting] || 0) + tp.crowns,
    ballista: H.built.smithy >= 1,
    embers: ([0, 2, 4][H.built.keepers] || 0) + tp.embers,
    tal: tp.tal,
    forge: (H.built.forgeyard || 0) >= 1,
    lamp: (H.built.lamphall || 0) >= 1,
    market: (H.built.cross || 0) >= 1,
  };
}

export const nextLevel = (H, k) => BUILDINGS[k].levels[H.built[k] || 0] || null;
export const canBuy = (H, k) => { const n = nextLevel(H, k); return !!n && H.chest >= n.cost; };

export function buy(H, k) {
  if (!canBuy(H, k)) return false;
  H.chest -= nextLevel(H, k).cost;
  H.built[k] = (H.built[k] || 0) + 1;
  return true;
}

// A run ends: bank its earnings, and keep a record in the Hall of the Remembered.
// `reached` is how far it got, as a number to compare: season * 10 + waves held in it.
// Crowns a run brings home from what was left in hand. A year that went on into the
// Long Night already brought its share home once, so only what was gained since counts.
export const keptHome = (S) => Math.max(0, Math.floor(Math.max(0, S.crowns) / EARN.keptPer) - (S.keptPaid || 0));
export function bankRun(H, S) {
  S.newDeeds = newDeeds(H, S);
  const rate = (DIFFS[S.diff] || DIFFS.steady).earn; // easier years bring less home
  // A replayed season brings home half its earnings and nothing of the crowns it started with.
  const got = S.replay !== undefined ? Math.round(earnings(S.earned) * rate * 0.5) : Math.round((earnings(S.earned) + keptHome(S)) * rate);
  H.chest += got;
  const was = levelOf(H).lv;
  S.renownGot = Math.round(renownFor(S.earned) * (S.replay !== undefined ? 0.5 : 1)) - (S.renownPaid || 0);
  H.renown = (H.renown || 0) + Math.max(0, S.renownGot);
  S.levelUp = levelOf(H).lv - was;
  H.turned = (H.turned || 0) + S.killed - (S.killedPaid || 0);
  // Hero ranks: the hero who walked this run earns from it (half for a replay, nothing in the Long Night's tail).
  if (S.hero && S.hero.kind && !S.night) {
    const held = (S.stars || []).filter((n) => n > 0).length;
    const xp = Math.round(((S.hero.kills || 0) + RANK_SEASON_XP * held) * (S.replay !== undefined ? 0.5 : 1));
    const was = heroRankOf(((H.heroXp ||= {})[S.hero.kind]) || 0);
    H.heroXp[S.hero.kind] = (H.heroXp[S.hero.kind] || 0) + xp;
    S.heroXpGot = xp; S.rankUp = heroRankOf(H.heroXp[S.hero.kind]) - was;
  }
  if (S.night) {
    // The rest of a run that went on past a held year: the run and the year were counted then.
    H.night = Math.max(H.night || 0, S.nightHeld || 0);
    return got;
  }
  if (S.replay !== undefined) { // a season or stage played alone: its stars count, the record of years doesn't
    const won = (S.stars || [])[S.season] || 0;
    if (S.stage) (H.stageStars ||= {})[S.stage] = Math.max((H.stageStars || {})[S.stage] || 0, won);
    else H.stars = [0, 1, 2, 3].map((i) => Math.max((H.stars || [])[i] || 0, (S.stars || [])[i] || 0));
    // A challenge held for the first time earns its badge and 30 renown.
    if (S.challenge && S.phase === 'won') {
      const b = badgeKey(S.stage || `s${S.season}`, S.challenge);
      if (!(H.badges ||= {})[b]) { H.badges[b] = true; H.renown = (H.renown || 0) + 30; S.badgeNew = S.challenge; S.renownGot = (S.renownGot || 0) + 30; S.levelUp = levelOf(H).lv - was; }
    }
    return got;
  }
  H.runs++;
  if (S.phase === 'won') H.years++;
  H.stars = [0, 1, 2, 3].map((i) => Math.max((H.stars || [])[i] || 0, (S.stars || [])[i] || 0)); // the best of each season
  const reached = S.season * 10 + (S.phase === 'won' ? 10 : S.wave);
  if (!H.best || reached > H.best.reached) H.best = { reached, season: S.season, wave: S.wave, won: S.phase === 'won' };
  return got;
}

// Before a held year goes on into the Long Night: mark what has been banked, so it isn't banked twice.
export function markBanked(S) {
  S.renownPaid = renownFor(S.earned);
  S.keptPaid = Math.floor(Math.max(0, S.crowns) / EARN.keptPer);
  S.killedPaid = S.killed;
}

// The lines of the record shown on the title card and in the hamlet.
export function records(H) {
  const out = [];
  if (!H.runs) return out;
  out.push(`Runs: ${H.runs}`, `Years held: ${H.years}`);
  if (H.night) out.push(`Longest night: ${H.night} ${H.night === 1 ? 'wave' : 'waves'}`);
  if (H.turned) out.push(`Turned back in all: ${H.turned}`);
  const deeds = Object.keys(H.deeds || {}).length;
  if (deeds) out.push(`Deeds: ${deeds} of ${DEEDS.length}`);
  return out;
}
