// The story of the year: short scenes before each season and after it, told by Ouldeon,
// with Erwin Teluron beside the Reeve. Canon from Eric's Wellon story bible: Ouldeon introduces
// tales in a voice between Hitchcock and Serling, sets mood not plot, and "The light shines upon
// us today" is a warning. Every line here is Claude's draft until Eric approves it.

export const SPEAKERS = {
  ouldeon: { name: 'Ouldeon', pic: 'pt-ouldeon' },
  erwin: { name: 'Erwin Teluron', pic: 'pt-erwin' },
  gideon: { name: 'Gideon Castell', pic: 'pt-gideon' },
  simonus: { name: 'Simonus', pic: 'pt-simonus' },
  pike: { name: 'Pike Daggert', pic: 'pt-pike' },
  fox: { name: 'The Fox', pic: 'pt-fox' },
  eryss: { name: 'Eryss', pic: 'pt-eryss' },
};

// look: how the title painting is tinted behind the scene (one per season).
export const SCENES = {
  greenrise: {
    title: 'Greenrise', kicker: 'The year begins', look: 'spring',
    lines: [
      ['ouldeon', 'Good evening. You have found the Far Reach, or it has found you. Either way, sit. You are the Reeve now: keeper of this road, and of this hearth. The hearth is warm, and it will need to stay that way.'],
      ['ouldeon', 'East of here the trees have gone grey. The well water tastes of copper. The Wither does not hurry. It does not need to.'],
      ['ouldeon', 'What comes up your road this spring were farmers once. Black eyes now, and a walk like a clock winding down. Turn them back. Do not hate them.'],
      ['erwin', "I brought the ember. Build what you need, Reeve. My hammer will hold the road while your towers go up."],
      ['ouldeon', 'And somewhere behind them, Lord Breck smells a profit. Some men always do. Begin.'],
      ["ouldeon", "One more thing. The fire in your hearth was lit from an ember Erwin's mother gave him. Fires like that are rare. Things in the dark can smell them."],
    ],
  },
  held0: {
    title: 'Greenrise holds', kicker: 'After the first season', look: 'spring',
    lines: [
      ['ouldeon', 'Hmm. The road held. People usually say that right before it doesn\'t.'],
      ['erwin', 'Breck\'s men ran home with light pockets. They\'ll remember this hill.'],
      ['ouldeon', 'Summer turns to gold, and gold draws birds. Sleep while you can.'],
      ["erwin", "Breck was paid before he ever marched, Reeve. Paid in advance, to bring back our fire."],
      ["ouldeon", "Who pays a man like Breck before the work is done? Hold on to that question. It grows heavier."],
    ],
  },
  goldturn: {
    title: 'Goldturn', kicker: 'The second season', look: 'gold',
    lines: [
      ['ouldeon', 'Goldturn. The fields are heavy and the sky is busy.'],
      ['ouldeon', 'The Augers have their own tongue and no use for yours. They hop, they fly, and they land where you did not build.'],
      ['ouldeon', 'One of them is large, and brown, and answers to Vile. Light your lamps. An Auger in the light stays on the ground.'],
      ['erwin', 'Then we keep it bright.'],
    ],
  },
  held1: {
    title: 'Goldturn holds', kicker: 'After the second season', look: 'gold',
    lines: [
      ['ouldeon', 'The great bird went home angry. Angry birds come back.'],
      ['ouldeon', 'But something heavier walks ahead of them now. You will hear it before you see it.'],
      ["erwin", "They'll be back. Birds always remember where the warm places are."],
    ],
  },
  ironmonth: {
    title: 'Ironmonth', kicker: 'The third season', look: 'iron',
    lines: [
      ['ouldeon', 'Ironmonth. The light shines upon us today.'],
      ['ouldeon', 'That is not a blessing, Reeve. Dreid walks your road this season, in gold, with stone giants on either side.'],
      ['ouldeon', 'Nine feet of rock does not feel an arrow. Bring something heavier. Bring fire.'],
      ['erwin', 'I split the ember once to light five forges. I can do it again.'],
    ],
  },
  held2: {
    title: 'Ironmonth holds', kicker: 'After the third season', look: 'iron',
    lines: [
      ['ouldeon', 'Dreid turned back. Not beaten. Turned. There is a difference, and Dreid knows it better than you do.'],
      ['erwin', 'Stone breaks. Steel holds. Mine does, anyway.'],
      ["ouldeon", "Dreid wanted the fire for the stone. Vile wants it out. Two masters, one hearth. Yours."],
    ],
  },
  deepcold: {
    title: 'Deepcold', kicker: 'The last season', look: 'snow',
    lines: [
      ['ouldeon', 'Deepcold. The snow makes everything quiet, which is how you know something large is walking.'],
      ['ouldeon', 'Vile does not come down a road. Vile comes down a valley. Five hundred feet of polished armor, and the ground splits where the sword falls.'],
      ['ouldeon', 'Your towers will look very small. They are. Small things have held before.'],
      ['erwin', 'Keep the fire lit, Reeve. Whatever happens, keep it lit.'],
    ],
  },
  yearheld: {
    title: 'The year holds', kicker: 'The end of the year', look: 'snow',
    lines: [
      ['ouldeon', 'Hmm. The snow is only snow again.'],
      ['ouldeon', 'A whole year, and the hearth never went out. I would say well done, but then you would expect it every time.'],
      ['ouldeon', 'Greenrise comes round. It always does.'],
      ["erwin", "The Wither pulled back a mile this winter. The old farmers say it hasn't done that in their lifetimes."],
      ["ouldeon", "A warm fire at the edge of a cold country. That is all a Reeve is, in the end. It is enough."],
    ],
  },
};
// v0.40: the story's thread through the year. Halfway through each season (after its third wave) a
// short scene on the road follows the ember: who wants it, and why. All drafts (Claude's), built on
// the bible's Erwin, who carries the ember his mother gave him. The hero you chose adds a line of
// their own side story (HERO_MID), so each hero has a four-part arc across the year.
Object.assign(SCENES, {
  mid0: {
    title: 'A deserter talks', kicker: 'Greenrise, halfway', look: 'spring',
    lines: [
      ['ouldeon', 'Your militia caught one of Breck\'s men in the ditch. He is very young and very talkative.'],
      ['erwin', 'He says Breck isn\'t after the market. He wants the fire. My mother\'s ember.'],
      ['ouldeon', 'A fire is a strange thing to steal. Unless someone has told you what it is worth.'],
    ],
  },
  mid1: {
    title: 'Birds over the hearth', kicker: 'Goldturn, halfway', look: 'gold',
    lines: [
      ['ouldeon', 'Watch the Augers between waves. They circle. Not the towers. The hearth.'],
      ['erwin', 'They\'re looking at the fire, Reeve. Like they\'re counting it.'],
      ['ouldeon', 'Augers answer to Vile. And Vile has never liked a light it did not make.'],
    ],
  },
  mid2: {
    title: 'The light shines', kicker: 'Ironmonth, halfway', look: 'iron',
    lines: [
      ['ouldeon', 'Dreid stopped on the ridge tonight and looked down at your hearth for a long time.'],
      ['erwin', 'That ember is the last thing my mother gave me. Nobody takes it.'],
      ['ouldeon', 'Stone wants a heart to walk. Dreid thinks your fire would do. Dreid is probably right.'],
    ],
  },
  mid3: {
    title: 'Where the light ends', kicker: 'Deepcold, halfway', look: 'snow',
    lines: [
      ['ouldeon', 'Walk to the edge of your hearth\'s light tonight, Reeve. Then one step past it.'],
      ['ouldeon', 'Colder, yes? That is the Wither. It stops where your fire reaches. It always has.'],
      ['erwin', 'So that\'s why they all want it. Put it out, and the Wither walks in.'],
      ['ouldeon', 'Now you know what you are holding. Hold it.'],
    ],
  },
});
// The hero you chose, halfway through each season: a side story in four lines. Drafts.
export const HERO_MID = {
  gideon: [
    'I watched farmers turn grey once. I ran. I am not running now.',
    'The Augers nest where my people slept. When this is done, I will burn the nest.',
    'Dreid. I know that walk. I broke once in front of it. Erwin told me to keep walking.',
    'In the forest we kept one fire lit all winter. I know how to keep a fire, Reeve.',
  ],
  simonus: [
    'I played for a farmer tonight. He remembered his daughter\'s name, and he wept. Happy tears, I think.',
    'The birds sing too, you know. Badly. Every one of them in a different key.',
    'I played a jig at the golems. Not one of them danced. Tough crowd, stone.',
    'Snow muffles a lute something awful. I will just have to play louder.',
  ],
  pike: [
    'Breck\'s writ of passage is a forgery. I know. I made it. Not for him, mind.',
    'Galley says the Augers stole the Wren\'s flag. Galley says a lot of things.',
    'Gold robes and stone guards. Give me a week and I could forge the both of them.',
    'Snow is bad for ink and worse for sails. I am staying anyway.',
  ],
  fox: [
    'Breck\'s purse is lighter tonight. You are welcome.',
    'By day I sit at a lord\'s table and listen. Someone there is paying the Augers.',
    'A Keeper made my mask. The Keepers have no love for Dreid, and neither do I.',
    'Cassius Wren is at a dinner tonight, bored to tears. The Fox is here.',
  ],
  eryss: [
    'My mother held the ward sixty years and never left the castle. I am learning why she stayed.',
    'The Herdsman\'s Lantern rose crooked tonight. Something large is flying.',
    'Stone that walks is old magic. I have read of it. Nobody I read lived to write a second book.',
    'Snow on the ward-stone. My mother said that is when it listens best.',
  ],
};
export const midKey = (season, hero) => `mid${season}-${hero}`;
// Stages off the year's road: a few words from Ouldeon the first time each is played.
Object.assign(SCENES, {
  doves: {
    title: "Dove's Landing", kicker: 'A stage off the road', look: 'spring', stage: true,
    lines: [
      ['ouldeon', "Dove's Landing on market day. Bread, cloth, iron, gossip. Everything a deserter could want, and most of it unguarded."],
      ['erwin', 'I grew up on these streets. My uncle\'s forge is still lit. Use it.'],
      ['ouldeon', 'Mind your purse, Reeve. Breck\'s men count faster than they walk.'],
    ],
  },
  bridge: {
    title: 'Cresswall Bridge', kicker: 'A stage off the road', look: 'gold', stage: true,
    lines: [
      ['ouldeon', 'Ten years ago a star fell on Cresswall Bridge and broke it in two. The east has been quiet ever since. Too quiet.'],
      ['ouldeon', 'There is not much ground here to build on. Augers do not need ground. Remember that.'],
    ],
  },
  holdfast: {
    title: 'The Holdfast', kicker: 'A stage off the road', look: 'iron', stage: true,
    lines: [
      ['ouldeon', 'The Keepers own nothing, swear to no crown, and never lock their gate. Admirable. Inconvenient tonight.'],
      ['ouldeon', 'They will lend you their hearth and their stones. The golems will try to take both.'],
    ],
  },
  anchorhead: {
    title: 'Anchorhead Fields', kicker: 'A stage off the road', look: 'snow', stage: true,
    lines: [
      ['ouldeon', 'Anchorhead. A walled city, once, ringed with little farms. Vile split the ground here with one stroke of a sword.'],
      ['ouldeon', 'The night is long and the cold gets into the timber. Hold if you can. Few have.'],
      ['erwin', 'Then we will be the few.'],
    ],
  },
});
// v0.40: the three heroes' own stages. Drafts.
Object.assign(SCENES, {
  saltmere: {
    title: 'Saltmere Docks', kicker: 'A stage off the road', look: 'spring', stage: true,
    lines: [
      ['ouldeon', 'Saltmere. Tar, salt and stolen goods, and a short man in a long coat who will tell you the goods are not stolen.'],
      ['pike', 'The Wren\'s at anchor, Reeve, and her cannon\'s loaded. Galley fires when I whistle. I whistle a lot.'],
      ['ouldeon', 'Breck wants the cargo. Pike wants Breck to want it. Somewhere in that is a plan.'],
    ],
  },
  ruins: {
    title: 'The Forestman Ruins', kicker: 'A stage off the road', look: 'gold', stage: true,
    lines: [
      ['ouldeon', 'This was a village in the trees once. Rope bridges, platforms, braziers. Dreid\'s army came. Now it is this.'],
      ['gideon', 'My people built here for longer than anyone remembers. The Augers have the tallest tree now. I want it back.'],
      ['ouldeon', 'The old platforms still stand. Your towers will see further from up there. So will the Augers.'],
    ],
  },
  greyveil: {
    title: 'Castle Greyveil', kicker: 'A stage off the road', look: 'iron', stage: true,
    lines: [
      ['ouldeon', 'Castle Greyveil, where a warden has held the ward-stone for longer than anyone remembers. Twelve of them, one after another.'],
      ['eryss', 'The ward slows anything that comes near the hearth, and makes it bleed. It cannot stop Dreid. It was never meant to.'],
      ['ouldeon', 'Dreid wants the stone. The stone wants a warden. Tonight it has one. And you.'],
    ],
  },
});
// A hero's first time on your road: played the first time each is chosen. Lines are drafts, built on
// the story bible: Gideon is the Last Forestman ("I came anyhow" is his creed). Eric 20 Dec: don't
// mention Thenmore with Gideon; that part of his story is unfinished. Simonus's song gives listeners
// back their memories and takes his own, but he doesn't remember his past, doesn't realise it, and
// doesn't understand the cost (Eric 20 Dec); only others hint at it. Erwin's mother gave him the
// ember; she never carried it in her bare hands (Eric 20 Dec).
// Pike Daggert is a forger, five foot two and a half, with a ship, the Wren, and a first mate, Galley.
// The Fox is a nobleman by day and a masked thief by night; a Keeper made the mask, and its ear tore in
// Aldenmere. Eryss is the twelfth warden of Greyveil; her mother Queen Morwen held the ward sixty years;
// she reads the stars, the Herdsman's Lantern among them; "The cage is not the castle."
Object.assign(SCENES, {
  'meet-gideon': {
    title: 'The Last Forestman', kicker: 'A hero joins', look: 'spring', hero: true,
    lines: [
      ['ouldeon', 'You will not see this one arrive. That is rather the point.'],
      ['gideon', 'The forestmen are gone, Reeve. All but one. I have watched your road from the trees for three days.'],
      ['gideon', 'When the forest burned, I could not save it. I was not enough. I came anyhow.'],
      ['ouldeon', 'Treat the trees kindly while the forestman is here. They are on loan.'],
    ],
  },
  'meet-simonus': {
    title: 'A song on the road', kicker: 'A hero joins', look: 'gold', hero: true,
    lines: [
      ['ouldeon', 'A bard. Of course. Every hearth in the Reach gets one in the end, like damp.'],
      ['simonus', 'Damp does not keep time, old one. I do. Simonus, at your service. Pale lute, sweet voice, and a song for every road.'],
      ['simonus', 'When I play, people remember who they were. Even the grey ones on your road, for a moment. Lovely, isn\'t it? Play on, I say.'],
      ['ouldeon', 'He woke in a field four years ago with that lute and nothing else. He has never once wondered why. I have.'],
    ],
  },
  'meet-pike': {
    title: 'The forger', kicker: 'A hero joins', look: 'iron', hero: true,
    lines: [
      ['ouldeon', 'Five foot two and a half. Do not mention the half.'],
      ['pike', 'Pike Daggert. I forge papers, Reeve, not swords. But a man who learned his trade on a dock knows how to hold one.'],
      ['pike', "Send them to me three at a time. And if it gets bad, the Wren's cannon owes me a favour. Galley will see to it."],
    ],
  },
  'meet-fox': {
    title: 'The Fox', kicker: 'A hero joins', look: 'snow', hero: true,
    lines: [
      ['ouldeon', 'Count your crowns. Then count them again after this one leaves the room.'],
      ['fox', 'Unkind. Accurate, but unkind. By day I have a dull name and a duller house. By night they call me The Fox.'],
      ['fox', 'A Keeper made this mask, and Aldenmere tore the ear. Quick feet, two knives, and smoke when it matters. I will be where I am needed.'],
    ],
  },
  'meet-eryss': {
    title: 'The warden', kicker: 'A hero joins', look: 'snow', hero: true,
    lines: [
      ['ouldeon', 'The warden of Greyveil, out from behind her walls. The stars must be saying something unpleasant.'],
      ['eryss', "They usually are. The Herdsman's Lantern hangs low tonight, Reeve. Low means hold."],
      ['eryss', 'My mother kept the ward for sixty years. I keep it now. The cage is not the castle. Let me show you what a ward can do on an open road.'],
    ],
  },
});

// Short lines a hero says on the road: when you move them, when they use their skill, when they fall.
// Shown over the hero, and spoken when recorded (keys bark-<hero>-<when>-<n>). Drafts.
export const BARKS = {
  erwin: { move: ['On my way.', "I'll hold here."], skill: ['Split the ember!'], down: ['Not yet. Not yet.'] },
  gideon: { move: ['Into the trees.', 'I see them.'], skill: ['Loose!'], down: ['Keep walking.'] },
  simonus: { move: ['A new stage, then.', 'Mind the tempo.'], skill: ['Listen!'], down: ['A sour note.'] },
  pike: { move: ['Aye, aye.', 'Drop anchor here.'], skill: ['Broadside!'], down: ['Man overboard.'] },
  fox: { move: ['Already there.', 'Watch this.'], skill: ['Smoke!'], down: ['Ow. Rude.'] },
  eryss: { move: ['The stars agree.', 'Here, then.'], skill: ['The ward holds!'], down: ['Not like this.'] },
};
export const barkKey = (hero, when, i) => `bark-${hero}-${when}-${i + 1}`;

// What a hero says when you tap their face on the hero screen (Eric, 20 Dec: "when selected each
// character should say something in character"). Drafts; voiced as pick-<hero>.
export const HERO_PICK = {
  erwin: "Twenty years at the anvil and the fire never once went out. Point me at the road.",
  gideon: "I have walked worse roads than this one. Put me in the trees and watch the road go quiet.",
  simonus: "Pick me and I'll sing. Every road deserves a song, and this one needs several.",
  pike: "Pike Daggert, captain of the Wren. My papers say I'm a hero. I wrote them, but still.",
  fox: "The Fox, at your service. Don't check your pockets until after the battle.",
  eryss: "I have read every account of the Wither ever written. Let us give it a better ending.",
};
export const pickKey = (hero) => `pick-${hero}`;

// Cameos: what a hero you didn't choose says when turning up for a moment in a wave. Drafts.
export const CAMEOS = {
  erwin: ['Thought you could use a hammer.', 'Steel holds, Reeve!'],
  gideon: ['From the trees, Reeve.', 'You did not see me.'],
  simonus: ['A verse for the road!', 'Remember who you were!'],
  pike: ['The Wren sends her regards!', 'Galley, fire!'],
  fox: ['Did someone drop this?', 'Never here. Never was.'],
  eryss: ['The ward holds here, too.', 'The stars said you would need me.'],
};
export const cameoKey = (hero, i) => `cameo-${hero}-${i + 1}`;

// v0.38: the hero you chose answers a cameo, a beat after it speaks. A pair of their own where the
// bible gives them a history; otherwise one of the hero's general replies. All drafts (Claude's).
// Keys reply-<hero>-<cameo> for a pair, reply-<hero>-<n> for a general one.
export const CAMEO_REPLIES = {
  erwin: { gideon: 'Keep walking, forestman.', simonus: 'Play loud enough for both of us.', pike: 'Is that coin real, Pike?', fox: 'Give it back when the road is clear.', eryss: 'Glad of the ward, Warden.', any: ['Good timing.', 'Stay close, then.'] },
  gideon: { erwin: 'Erwin. You taught me to keep walking.', simonus: 'Your song again. I still know the words.', fox: 'I heard you coming. Barely.', any: ['Welcome to the trees.', 'Quiet, now. Watch the road.'] },
  simonus: { erwin: 'Erwin! A verse about a hammer, then.', gideon: 'The forestman! I have a song about you. Well, about trees.', eryss: 'Warden! You look like a ballad I have not written yet.', any: ['An audience!', 'Stay for the chorus.'] },
  pike: { fox: 'Hands where I can see them, thief.', erwin: 'Smith! I could use a new anchor.', any: ['Ha! The more the merrier.', 'Mind the cannon.'] },
  fox: { pike: 'Pike Daggert. Still forging other men\'s names?', eryss: 'A warden out of her castle. The stars must be odd tonight.', any: ['I was never here, either.', 'Charmed. Truly.'] },
  eryss: { simonus: 'Your song moves the stars, bard.', gideon: 'Last of the forestmen. Not the last of anything else.', any: ['The cage is not the castle.', 'I read you in the stars this morning.'] },
};
export const replyKey = (hero, cameo, i) => (CAMEO_REPLIES[hero] && CAMEO_REPLIES[hero][cameo] ? `reply-${hero}-${cameo}` : `reply-${hero}-${i + 1}`);
// v0.38: the hero you chose says a word when a boss walks onto the road. Drafts; Gideon has his own
// for Dreid (the bible: Dreid's torture broke him, and Erwin talked him back).
export const BOSS_LINES = {
  erwin: { any: 'Big one. Stand with me.' },
  gideon: { dreid: 'Dreid. I came anyhow.', any: 'I see it. Hold the line.' },
  simonus: { any: 'Now that is a crowd.' },
  pike: { any: 'All hands! Something ugly off the bow!' },
  fox: { any: 'That one I will not try to rob.' },
  eryss: { vile: 'Vile. The stars warned me of you.', any: 'The ward will hold. Mostly.' },
};
export const bossLineKey = (hero, boss) => (BOSS_LINES[hero] && BOSS_LINES[hero][boss] ? `boss-${hero}-${boss}` : `boss-${hero}`);

// After each season holds, the hero you chose has a last word, added to the end of that scene
// (Erwin already speaks in them). Keys held<n>-<hero>. Drafts.
export const HELD_LINES = {
  gideon: ['The first road I have held since the forest burned. It will not be the last.', 'Augers in the open. The forest taught me patience with birds.', 'Dreid burned my home. I am glad to have made Dreid walk away.', 'A year. Erwin would say keep walking. I will.'],
  simonus: ['A good first verse. The song gets harder from here, they always do.', 'Gold fields, brown wings. I will have a song of it by Ironmonth.', 'Stone does not listen to music. I played anyway.', 'A whole year! Someone should write it down. I will sing it instead.'],
  pike: ['First job done, and nobody paid me. Story of my life.', 'Birds. I hate birds. Always have.', "Iron's honest. Doesn't lie, doesn't forge. I almost respect it.", 'A year without a forged word. Galley will never believe it.'],
  fox: ['Not a single purse lifted all season. I am almost proud.', 'The big bird had a gold ring on one claw. Had.', 'Dreid wears gold. Dreid will notice some of it missing.', "A year of honest work. Don't tell anyone in Aldenmere."],
  eryss: ['The first season holds. My mother would have said: again.', 'The birds fly against the stars tonight. I do not like it.', 'Iron and stone. A ward is neither, and it held.', 'A year. The cage is not the castle, Reeve, and the road is not the cage.'],
};
export const heldKey = (season, hero) => `held${season}-${hero}`;

export const SEASON_SCENES = ['greenrise', 'goldturn', 'ironmonth', 'deepcold'];
// In the order they happen, for the hamlet's list of tales.
export const TALE_ORDER = ['greenrise', 'mid0', 'held0', 'doves', 'saltmere', 'goldturn', 'mid1', 'held1', 'bridge', 'ruins', 'ironmonth', 'mid2', 'held2', 'holdfast', 'greyveil', 'deepcold', 'mid3', 'yearheld', 'anchorhead', 'meet-gideon', 'meet-simonus', 'meet-pike', 'meet-fox', 'meet-eryss'];

// The file name of a line's recording, without folder or type: the scene and the line's number
// from 1, e.g. 'greenrise-3' is voice/greenrise-3.mp3. tools/voice-script.mjs writes the same keys.
export const voiceKey = (id, i) => `${id}-${i + 1}`;
