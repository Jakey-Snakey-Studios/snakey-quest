/* How hard the game is, in one place. Only numbers live here: the other files read them, and each line says who does. */

/* THE DIAL. 1 = as it is now. 1.2 = a harder game: every foe hits 20% harder and has 10% more health. .8 = the same the other way.
   It reaches every foe, captain and boss, in the story and in a quick battle. Read by foeK() in hero.js */
export const DIAL = 1;
/* how much of the dial goes to damage and to health. Health takes half, so a harder game does not become a longer one */
export const DIAL_TO = { dmg: 1, hp: .5 };

/* one plain foe at level 1 with nothing on top, and how the fight is dealt out. config.js starts from these; the tuning panel can still change them.
   bite: the one-button fight hurts this much more for each blow. atOnce: attackers at once where no place says otherwise. fin: health for an execution */
export const FIGHT = { health: 60, damage: 10, bite: 1.4, atOnce: 3, fin: 6 };

/* foes by level: what they start with in the story, and what each level adds. Small foes add less for every level past later (the level the pass begins at). Captains, big foes and bosses never do */
export const FOE = { hp: 1.2, hpLevel: .13, dmg: 1.1, dmgLevel: .1, later: 10.5, hpLevelLater: .10 };

/* the three settings, in order: gentle, as it was meant, cruel. crowd: attackers at once, more or fewer. eager: how soon they come again */
export const SETTING = { hp: [.75, 1, 1.15], dmg: [.6, 1, 1.4], crowd: [-1, 0, 1], eager: [.8, 1, 1.35] };

/* by place: forest, village, pass, crypt. crowd: attackers at once. windUp: how long their wind-ups are (1 = full length). over: how many levels a saved place may rise above its own top level. again: one more attacker in the first two places in a later run */
export const AREA = { crowd: [2, 3, 4, 4], windUp: [1, .97, .93, .9], over: 2, again: 1 };

/* each kind of foe against a plain one: health and damage. enemies.js */
export const BODY = {
  goblin: { hp: .5, dmg: .6 }, ghoul: { hp: 1, dmg: 1 }, thrower: { hp: .55, dmg: .9 }, stalker: { hp: .75, dmg: 1.15 }, shield: { hp: 1.6, dmg: 1.1 }, hexer: { hp: .9, dmg: 1.5 }, spider: { hp: .45, dmg: .7 }, fallen: { hp: 1.9, dmg: 1.25 },
  dragonkin: { hp: 6, dmg: 2.5 }, troll: { hp: 9, dmg: 3.5 },
  /* the five bosses */ king: { hp: 90, dmg: 3.2 }, gravelord: { hp: 90, dmg: 2.7 }, golem: { hp: 105, dmg: 3 }, queen: { hp: 80, dmg: 3 }, demon: { hp: 125, dmg: 2.8 },
};
/* and what the two who throw their weapon do with their bare hands */
export const BARE = { king: 2.3, demon: 2.2 };

/* captains. hp, dmg: every captain at once, on top of his own numbers (those stand beside his name in story.js, favours.js and the areas).
   hunt, huntDmg: the ones who come for a bounty hunt. winDmg, winLevels: what each time he has beaten Jakey gives him. back: one who got away and is met again */
export const CAPTAIN = { hp: 1, dmg: 1, hunt: { goblin: 16, shield: 10, stalker: 14, dragonkin: 3.8, troll: 2.8, fallen: 9 }, huntDmg: 1.45, winDmg: .1, winLevels: 1, back: { hp: 1.1, dmg: 1.08 } };

/* help. LIGHT: health in a healing light, and how often a small foe leaves one. POTION: the part of his health it gives back */
export const LIGHT = { heal: 20, chance: .07 }, POTION = { heal: .5 };

/* after a fall: how many foes stand before a captain he had already reached, and the part of his gold he loses */
export const RETRY = { camp: 5, gold: .08 };

/* the rules of the named pieces (hero.js says which piece has which, gear.js does them). Damage is for a plain sword, times his own.
   big: how much of it a big foe or a boss takes. fight: a fight is over when nobody has been within near metres for gap seconds */
export const RULE = {
  fight: { near: 22, gap: 5 },
  line: { dmg: 8, every: .5, secs: 3, far: 4.5, wide: .6, big: .35 }, ice: { dmg: 26, near: 3, big: .5 }, spark: { dmg: 40, reach: 6 }, debt: { under: .5, heal: 2.5 }, next: { more: 2 }, bow: { near: 4, push: 8 },
  first: { push: 9 }, spite: { push: 8 }, warm: { after: 4, rate: .025 },
  drink: { storm: 1 / 3 }, fang: { heal: 4, every: .4 }, look: { dmg: 30, reach: 5 },
};
/* moving the + work from one piece to another: the part of its price the Armourer asks */
export const MOVE = .4;
