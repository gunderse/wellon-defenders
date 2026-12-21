// Character sheets for the heroes, from the Heroes of Wellon ledger in the Wellon library
// (gunderse/wellon-library src/heroes.js, 21 Dec 2026). Its notes hold here too: the six ability
// scores, the traits and some wording are Claude's drafts; Gideon's sword is never named; Simonus
// doesn't know what his song costs; Erwin's mother never carried the ember in her bare hands.
export const ABILITY_NAMES = [["might","Might"],["agility","Agility"],["endurance","Endurance"],["lore","Lore"],["wits","Wits"],["presence","Presence"]];
export const SHEETS = {
 "gideon": {
  "title": "The Last Forestman",
  "facts": [
   [
    "Calling",
    "Forestman, archer"
   ],
   [
    "Home",
    "The forestmen’s village, burned"
   ],
   [
    "Height",
    "Just under six feet"
   ],
   [
    "Sworn to",
    "The forestmen’s last quest"
   ]
  ],
  "quote": "The forestmen are gone, Reeve. All but one.",
  "tale": [
   "Dreid’s army burned the forestmen’s village. Gideon survived by swimming downriver, buried everyone, and swore over their graves to finish their last quest.",
   "Alance saved him from a falling boulder at Alancia Peak. Dreid broke him once, and Erwin talked him back. \"I was not enough. I came anyhow.\""
  ],
  "scores": {
   "might": 13,
   "agility": 16,
   "endurance": 13,
   "lore": 10,
   "wits": 14,
   "presence": 12
  },
  "gear": [
   "An oaken longbow across his back",
   "A belt of reptile scales",
   "A green jerkin with faded gold thread, patched with black",
   "A long, travel-stained black wool cape"
  ],
  "looks": "A kind, tired face, tousled dark-brown hair, light stubble, hazel-grey eyes.",
  "traits": [
   [
    "Ideal",
    "Finish what the forestmen started"
   ],
   [
    "Bond",
    "The graves he dug"
   ],
   [
    "Flaw",
    "Believes he was not enough"
   ]
  ]
 },
 "erwin": {
  "title": "The blacksmith of Dove’s Landing",
  "facts": [
   [
    "Calling",
    "Blacksmith"
   ],
   [
    "Home",
    "Dove’s Landing"
   ],
   [
    "Height",
    "Over six and a half feet"
   ],
   [
    "Kin",
    "Aunt Calla, Uncle Aldric"
   ]
  ],
  "quote": "Twenty years at the anvil and the fire never once went out. Point me at the road.",
  "tale": [
   "When Erwin was eight, his mother Dessa gave him an ember, and he carried it to Dove’s Landing in a pouch at his neck. From that one fire came a forge whose steel never breaks.",
   "When the war came, he split the ember to light five forges and armed five hundred swords. And when Gideon had given up, it was Erwin who told him: \"Keep walking.\""
  ],
  "scores": {
   "might": 18,
   "agility": 11,
   "endurance": 16,
   "lore": 10,
   "wits": 12,
   "presence": 14
  },
  "gear": [
   "A forging hammer at his belt",
   "A blackened, cracked leather apron",
   "A small leather pouch on a cord, holding the ember",
   "Leather braces over a tan wool tunic"
  ],
  "looks": "Close-cropped brown beard flecked with grey, grey-blue eyes, forearms scarred by the forge.",
  "traits": [
   [
    "Ideal",
    "Steel should outlast the hand that made it"
   ],
   [
    "Bond",
    "The ember his mother gave him"
   ],
   [
    "Flaw",
    "Tells people to keep walking when they need to sit down"
   ]
  ]
 },
 "simonus": {
  "title": "The bard",
  "facts": [
   [
    "Calling",
    "Bard"
   ],
   [
    "Home",
    "None he remembers"
   ],
   [
    "Travels with",
    "Olenchial (Olen), a scribe"
   ],
   [
    "Found",
    "In a field, four years ago"
   ]
  ],
  "quote": "When I play, people remember who they were. Lovely, isn’t it? Play on, I say.",
  "tale": [
   "Simonus woke in a field four years ago with a lute and nothing else. He has never once wondered why. Ouldeon has.",
   "When he plays, the people listening remember who they were, even the grey ones on the road, for a moment. He calls it a gift and plays on."
  ],
  "scores": {
   "might": 10,
   "agility": 13,
   "endurance": 12,
   "lore": 16,
   "wits": 13,
   "presence": 18
  },
  "gear": [
   "A pale teardrop lute with a carved rosette, SIMON gouged into its back",
   "A plum-purple linen tunic",
   "A patchwork grey-brown wool cloak with a brass clasp",
   "Brown knee boots"
  ],
  "looks": "Short, roughly cut black hair, brown eyes, no facial hair, a calm half-smile.",
  "traits": [
   [
    "Ideal",
    "Every road deserves a song"
   ],
   [
    "Bond",
    "His lute, and Olen"
   ],
   [
    "Flaw",
    "Never asks where he came from"
   ]
  ]
 },
 "eryss": {
  "title": "Warden of Greyveil",
  "facts": [
   [
    "Calling",
    "Twelfth warden of the Ward-Stone"
   ],
   [
    "Home",
    "Castle Greyveil"
   ],
   [
    "Mother",
    "Queen Morwen"
   ],
   [
    "Age",
    "Late forties"
   ]
  ],
  "quote": "The cage is not the castle.",
  "tale": [
   "The wardens of Greyveil are always women of one line, twelve generations so far. Her mother, Queen Morwen, kept the ward for sixty years. \"We are not royalty, Eryss. We are architecture.\"",
   "Eryss reads the stars, the Herdsman’s Lantern among them. When it hangs low, she says, it means hold."
  ],
  "scores": {
   "might": 9,
   "agility": 12,
   "endurance": 12,
   "lore": 18,
   "wits": 17,
   "presence": 14
  },
  "gear": [
   "A brass telescope",
   "Star charts and well-thumbed books",
   "A thin gold pendant",
   "A purple velvet gown, or for the road a dark dress and heavy cloak"
  ],
  "looks": "Brown hair braided into a crown with pearls, dark brown eyes, a soft, freckled face, a calm, weighing gaze.",
  "traits": [
   [
    "Ideal",
    "Count everything. Trust the counting"
   ],
   [
    "Bond",
    "Her mother’s letters"
   ],
   [
    "Flaw",
    "Reads the stars before she reads people"
   ]
  ]
 },
 "pike": {
  "title": "The forger",
  "facts": [
   [
    "Calling",
    "Forger, captain of the Wren"
   ],
   [
    "Home",
    "The docks of Saltmere"
   ],
   [
    "Height",
    "Five foot two and a half"
   ],
   [
    "First mate",
    "Galley Laas"
   ]
  ],
  "quote": "I forge papers, Reeve, not swords. But a man who learned his trade on a dock knows how to hold one.",
  "tale": [
   "Pike was left on a dock at twelve. Captain Garr Marlin took him in and taught him, and was later lost at sea. Now Pike captains the Wren.",
   "He can make a page say anything, and make anyone believe it. Do not mention the half."
  ],
  "scores": {
   "might": 15,
   "agility": 11,
   "endurance": 16,
   "lore": 11,
   "wits": 17,
   "presence": 15
  },
  "gear": [
   "A cutlass",
   "A quill and inks, and ink on his fingers",
   "An olive wide-brim hat with a curled maroon feather",
   "A long brown leather frock coat with brass buttons",
   "A gold ring"
  ],
  "looks": "Wiry, long grey-streaked hair, a short grey goatee, warm brown eyes, a big grin.",
  "traits": [
   [
    "Ideal",
    "Paper beats steel, given time"
   ],
   [
    "Bond",
    "The Wren, and Galley"
   ],
   [
    "Flaw",
    "Do not mention the half"
   ]
  ]
 },
 "fox": {
  "title": "Nobleman by day, thief by night",
  "facts": [
   [
    "Calling",
    "Thief"
   ],
   [
    "By day",
    "A name Ouldeon will not write down"
   ],
   [
    "Mask",
    "Made by Keeper Marek"
   ],
   [
    "Age",
    "About thirty-two"
   ]
  ],
  "quote": "Unkind. Accurate, but unkind.",
  "tale": [
   "At nineteen he tried to steal the Chalice of Remembered Maren. Keeper Gerren was waiting for him, with tea.",
   "Keeper Marek made his mask, and one ear of it was torn on the rooftops of Aldenmere. He is a thief, not a soldier: quick feet, two knives, and smoke when it matters."
  ],
  "scores": {
   "might": 11,
   "agility": 18,
   "endurance": 12,
   "lore": 12,
   "wits": 16,
   "presence": 16
  },
  "gear": [
   "Two knives",
   "A dark leather fox mask, its left ear torn",
   "A black leather jerkin and soft boots",
   "A coil of rope and a satchel"
  ],
  "looks": "Lean, swept-back auburn hair, olive-hazel eyes, light stubble, a half-smile.",
  "traits": [
   [
    "Ideal",
    "Take only what will not be missed"
   ],
   [
    "Bond",
    "The mask, and the Keepers"
   ],
   [
    "Flaw",
    "Cannot leave a locked door alone"
   ]
  ]
 }
};
