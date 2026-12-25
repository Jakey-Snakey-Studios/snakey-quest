/* Every line the story says, in one place, so any of them can be changed without touching the game. Only change the words between the quotes.
   Keep a line to 20 words or fewer: it has to be read in the middle of a walk or a fight. */

/* ---------- names ---------- */
/* the snake. If she is ever given a name, change it here and nowhere else */
export const SNAKE = 'The Snake';
const KING = 'Varkas', CAPTAIN = 'The Captain';
/* the captains of the hunt get a first and a last name from these. None of them may be the name of somebody in the story */
export const FIRST = ['Gorrik', 'Old Thorn', 'Hobb', 'Nettle', 'Crook', 'Mags', 'Bitter Wil', 'Tansy', 'Grubb', 'Pike', 'One Ear', 'Sorrel'];
export const LAST = ['The Biter', 'Bonepicker', 'The Damp', 'Half Price', 'Coldspoon', 'The Polite', 'Twice Hanged', 'Of No Address'];

/* Varkas, before anybody knows his name: when he is only heard, and when he is seen */
export const VOICE = 'A Voice', PALE = 'A Pale Knight';
/* ---------- story moments: each is heard once in a run. [who, line], [who, line] ---------- */
export const SCENES = {
  /* the first time she is called */
  snake: [[SNAKE, 'You called, so I came. Nobody has asked me that politely in a very long time.']],
  /* the forest: the Ruin King has fallen. He has no name yet */
  king: [[VOICE, 'That armour was mine once. You wear it badly, but at least you wear it.']],
  /* the village: the first toll, the first time the Gravelord calls the dead, and his fall */
  bell: [[SNAKE, 'That bell. I do not like that bell. Somebody used to call me with one.']],
  called: [[SNAKE, 'Three times. That is how he called me, Jakey. Please make it stop.']],
  gravelord: [[KING, 'I only rang the bell to see who would come. You did. And you brought her.']],
  /* the town has held for the first night */
  raid1: [[CAPTAIN, 'Morrow was a good gate man. He only ever opened it the once.']],
  /* the same, when Jakey let Morrow go */
  raid1Spared: [[CAPTAIN, 'You let him walk out through my gate. Good. Somebody should open one for Morrow.']],
  /* the mountain: the way in, and the Bridge Keeper has fallen */
  pass: [[SNAKE, 'I remember this mountain when it was smaller. So was I.']],
  golem: [[KING, 'They put that one there to keep me in. Thank you, Jakey. Do bring her down.']],
  /* the town has held for the second night, and the Captain gives him a sword */
  raid2: [[CAPTAIN, 'Take this sword. It has hung on my wall for years, waiting for somebody worth the trouble.']],
  /* the crypt: the way in, then each seal as it breaks */
  crypt: [[SNAKE, 'I know these stairs. I know every one of them. Do not ask me how. Not yet.']],
  /* the same moment when the Sage has already told him the truth */
  cryptTold: [[SNAKE, 'I know these stairs. The Sage told you why. I will tell you the rest when I am ready.']],
  seal1: [[KING, 'One. I can hear her from here. She still goes quiet when she is frightened.']],
  seal2: [[KING, 'Two. I built her a room with no doors, so that nothing could hurt her. She was not grateful.']],
  seal3: [[KING, 'Three. Come in, both of you. Leave my armour by the door, and I will let you walk home.']],
  /* in front of the great door */
  door: [[SNAKE, 'Wait. I have to say this before you go in.'], [SNAKE, 'I chose him first. I rode in his shadow, in that armour. He was kind, until he was afraid.'], [SNAKE, 'He wanted me for ever, so I left. I should have told you.'], [SNAKE, 'You never asked me to stay. That is why I did.']],
  /* and again, when the Sage has already told him */
  doorTold: [[SNAKE, 'Wait. You have heard it from the Sage. Now hear it from me.'], [SNAKE, 'I chose him first, and I was proud of it. He was kind, until he was afraid.'], [SNAKE, 'He wanted me for ever, so I left. I should have told you myself.'], [SNAKE, 'You never asked me to stay. That is why I did.']],
  /* the last fight: he steps out, he is half beaten, he falls */
  meet: [[KING, 'There you are, old girl. You look thin. Has the boy not been feeding you?']],
  /* the same, when she was given the Humming Stone */
  meetStone: [[KING, 'You are humming, old girl. The boy gave you a pebble? I gave you a mountain.'], [SNAKE, 'He asked me if I wanted it.']],
  half: [[KING, 'She will leave you too. She always leaves.'], [SNAKE, 'I left you. It is not the same thing.']],
  /* he takes the snake, and she comes back. Her words come first: they say what to do */
  stolen: [[SNAKE, 'Jakey! He holds on so tightly. Turn his blows aside, or step away late, and his grip slips.'], [KING, 'Come home, old girl. You still know the sound of my hand.']],
  freed: [[SNAKE, 'I came to you because I wanted to. Remember that. Now, shall we?']],
  demon: [[KING, 'For ever was shorter than I thought.'], [SNAKE, 'He never learned how to say goodbye. Come on, Jakey. I would like to see the sun.']],
};

/* ---------- the rule of each part of a boss fight, big in the middle, once in a fight: [title, what to do] ---------- */
export const RULES = {
  hammer_king: ['He Throws His Hammer', 'Hit Him Before He Gets It Back'],
  hammer_demon: ['He Throws His Sword', 'Hit Him Before It Comes Back'],
  call: ['He Calls The Dead', 'An Explosion Stops Him'],
  open: ['The Graves Open', ''],
  stopped: ['The Call Is Broken', 'Now, While He Reels'],
  dead: ['The Dead Shield Him', 'Put Them Down, Or Strike From Behind'],
  leap: ['He Leaps', 'Get Out Of The Pink Ring'],
  cracked: ['His Hide Is Cracked', 'Bolts And Heavy Blows Bite Deeper'],
  climb: ['She Climbs Out Of Sight', 'Get Out Of The Pink Ring'],
  stolen: ['He Has Taken The Snake', 'Counter Him, Or Dodge At The Last Moment, Twice'],
  back: ['She Is Yours Again', ''],
  kneel: ['He Kneels', 'Go To Him And Call Her'],
};

/* ---------- the Sage tells him the truth before the crypt: [what is said, the button under it] ---------- */
export const TRUTH = [
  ['Wait a moment. You should know who it is you carry. She lived under this mountain before there were kings. Then she met one, and she liked him. His name was Varkas. He wore that armour, and she rode in his shadow, as she rides in yours.', 'What Happened?'],
  ['He tried to keep her for ever. That was all. It was enough, and she left. He could not bear it, so he refused to die until she came back. People got tired of waiting, and sealed him in.', 'And The Seals?'],
  ['They are rotting. They keep him in, but they also keep him from dying. So break them yourself, all three, and then he can be ended like anybody else. He will ask you for her, and for the armour. Be polite. Say no.', 'I Will'],
];
export const ASK_TRUTH = 'Ask About The Snake';

/* ---------- the Captain, at each step of the story ---------- */
export const ORDERS = {
  home: 'Dead? You are certain? Then the forest road is ours again. And somebody, you say, is asking after your armour. My grandmother had a name for him. Varkas. She used it to get me to bed. Take this, you have earned it twice over. But no word has come from the next village for a month. Take the north road and see why.',
  vhome: 'A bell, and the dead getting up for it. And Varkas again. My grandmother would be unbearable. You say they came down from the mountains? Then that is where you go next. The pass has been shut since before I was born. Rest first.',
  raid1: 'Listen. Do you hear that? The bell stopped, so they have come to see who stopped it. Morrow is leading them. He kept the gate in that village, until he heard his mother calling from the graveyard. So he opened it. The square is yours, the same as the first night. Say when.',
  phome: 'A crypt, under the mountain? Then the old story is true. Varkas, the king who would not die, so they sealed him in. Now the seals are rotting. Somebody has to break them properly and end him, before he walks out by himself. There is nobody else to send, Jakey. I am sorry.',
  raid2: 'I can see torches all the way up the pass. Varkas knows your name now, and he is sending everything he has left. After tonight, there will be nobody between you and him. Say when.',
  ccamps: 'Three seals, three keepers. Break them all, rotten or not. He cannot be ended while one of them holds. And the spiders have a queen. Do not let her corner you.',
  cboss: 'The door is open. I have nothing left to teach you. Do not let Varkas talk you out of that armour. Come back.',
};
/* the quest line in the corner and in the journal */
export const QUESTS = {
  raid1: 'The dead have followed the road to the castle, with Morrow in front. Tell the Captain when you are ready to hold the square.',
  ccamps: 'Three rotting seals hold Varkas in, and keep him from dying. Break the one who guards each.',
  cboss: 'The great door is open. End Varkas for good.',
};

/* ---------- the ten in the town ----------
   One line each for six moments, in this order:
   1 the forest is free, 2 the bell has stopped, 3 the first night is won, 4 the pass is open, 5 the second night is won, 6 it is over */
export const PEOPLE = {
  captain: [
    'The forest road is ours. I slept four hours last night. I had forgotten you could do that.',
    'Eat something before tonight. Nobody ever held a square on an empty stomach, though I have seen it tried.',
    'I counted heads this morning. The same number as last night. I counted twice, to enjoy it.',
    'Varkas. I said that name out loud today, and the candles did nothing at all. I was almost disappointed.',
    'They came with everything, and we still have a gate. Go and tell him that, in person.',
    'I have locked my sword in a chest. I know where the key is. Let us see.'],
  smith: [
    'Clear woods means charcoal. Charcoal means steel. You have no idea how happy that makes a man.',
    'You stopped a bell, I hear. Shame. I could have made something useful out of it.',
    'Somebody dented the anvil last night. With a head. I am leaving it in. It is good luck.',
    'That armour of yours is older than my trade. Whoever made it was not thinking of you.',
    'Nine swords to mend, and nobody to bury. I will take that trade every time.',
    'First order of the day was a plough. A plough! I had to ask which end goes down.'],
  trader: [
    'Two carts came through this morning, and neither was on fire. I hardly knew what to write down.',
    'The village is safe? Then somebody there owes me for forty blankets. I will be gentle about it.',
    'They trampled a whole crate of turnips. Nobody wept. I have marked it down as a victory.',
    'The pass is open. My father talked about pepper the way other men talk about love.',
    'I priced the damage. Then I looked at who was still standing, and tore the page up.',
    'You ended a king, and you have no receipt. I will have to put it down as sundries.'],
  healer: [
    'I picked herbs this morning with nobody chasing me. My basket has never been so neat.',
    'The ones who got up for that bell can lie down now. That is medicine too, small one.',
    'Sprains, splinters, and one man who fainted before it began. A good night, by my count.',
    'Mountain air is good for the chest. What lives in it is not. Breathe the one, avoid the other.',
    'Everyone wants something to help them sleep. I told them it is called winning.',
    'Show me your hands. Steady. Now you may fall over. I will be right here.'],
  sergeant: [
    'This is a proper gate. Thick. I knew a gate once that was only as good as its keeper.',
    'Morrow kept our gate. He heard his mother calling from the graveyard, and he let her in.',
    'I put Morrow beside his mother. I said a few words. He never liked long speeches.',
    'Stone giants now? In my day a bridge stayed where you left it.',
    'You kept your feet under you the whole night. I noticed. I notice everything. Do not smile.',
    'I have nobody left to shout at. The recruits are terrified. I have started being nice to them.'],
  scout: [
    'I have been up on the wall. Nothing moving in the trees but trees. I checked them twice.',
    'Torches on the village road, and nobody living holds one. I would sharpen something tonight.',
    'I counted them coming in, and I counted them going out. The second number was very short.',
    'I can see the pass from the wall now. It looks back. I do not care for that.',
    'From the wall you looked about this big. They still went round you. Remember that.',
    'Nothing on any road. I watched until dark to be sure. I watched the sunset, if you must know.'],
  engineer: [
    'Your gate hinges squeaked. I have fixed them. You are welcome. Now nobody will hear you come home late.',
    'A bell that size needs four men and a frame. One dead man rang it alone. I am impressed.',
    'The gate held for an hour. I said it would hold for ten minutes. I like being wrong.',
    'You broke the Bridge Keeper? Somebody carved that, joint by joint. I would have loved one look at his knees.',
    'Three things are still on fire, and two of them are mine. A quiet night, all told.',
    'I am building a bench. It does not throw anything, or explode. I may have lost my touch.'],
  gem: [
    'Safe woods, they tell me. Stones never noticed the difference, but I did. I have opened a window.',
    'That bell was cracked. I could hear it from here. Nobody should be woken by a cracked bell.',
    'Four weeks in chains, and they never once asked what I do. I was almost offended.',
    'I can see my mountain from the square. It looks smaller without the chains.',
    'One of them dropped a tooth with gold in it. I have returned the tooth.',
    'Your armour has a mark inside the collar. A V. I polished round it. You can decide.'],
  warden: [
    'Quiet forest, quiet town. A man could grow old here. Terrible. Come and hit something.',
    'I had a wager on that bell ringing for ever. You owe me six silver.',
    'Your square makes a fine pit. Good sight lines. Poor seating. I will speak to the Captain.',
    'I took bets on you and the Bridge Keeper. I lost. I have never been so pleased to lose.',
    'I watched through a crack in the door. Best fight in thirty years, and not one seat sold.',
    'So that is it? No more kings? Give it a week. There is always somebody who fancies the chair.'],
  sage: [
    'The trees are sleeping better. So is your shadow. Have you noticed? It has stopped twitching.',
    'She flinched each time that bell rang. Old friends know how to call us. So do old enemies.',
    'The dead walked a long way to see you. One of them only wanted to go home.',
    'You took that well. Most people shout. Varkas shouted, as I understand it, for about a hundred years.',
    'The way down is open, and she is not afraid. I asked her. She is only sad.',
    'She could be anywhere in the world tonight. Look behind you. See where she chose to sleep.'],
};

/* what some of them say in place of the line above when Morrow was let go: { who: { which moment: line } } */
export const SPARED = {
  sergeant: { 3: 'I followed Morrow as far as the road. He was humming. He never used to hum.' },
  scout: { 3: 'One of them walked home last night, slowly, on his own. I did not count him.' },
};

/* ---------- two of them talking when he walks by: [who, who, [[first, answer], ...]]. One of these is heard at each visit ---------- */
export const PAIRS = [
  ['captain', 'sergeant', [
    ['You are standing in my spot, Sergeant.', 'I am standing in the shade, Captain. It is where your spot happens to be.'],
    ['How many recruits today?', 'Two. One of them is a scarecrow. He is the better listener.'],
    ['Do you ever sleep?', 'I lie down and disapprove of the ceiling. It is much the same thing.']]],
  ['trader', 'scout', [
    ['How many carts on the road?', 'Three. One of them is yours. The horse is driving.'],
    ['You ate one of my apples.', 'I was scouting it.'],
    ['Did you see who took my ladder?', 'Yes. From up here I had a very good view.']]],
  ['smith', 'trader', [
    ['I need iron.', 'You always need iron. Nobody ever walks up to me and needs turnips.'],
    ['What do I owe you?', 'I wrote it on the wall. That wall. All of it.'],
    ['Your stall is crooked.', 'The stall is straight. It is the town that leans.']]],
];

/* ---------- the people who move back into a place he has saved: the name, and the one thing they say ---------- */
export const FOLK = {
  forest: [
    ['The Charcoal Burner', 'Quiet, is it not? I keep turning round to see what is wrong.'],
    ['The Woodcutter', 'They left forty axes behind. I had only the one. I have never been so rich.'],
    ['The Mushroom Picker', 'The red ones are poison. The brown ones are poison too. I mostly come for the walk.']],
  village: [
    ['The Grave Digger', 'I put them all back. I left a note on each, asking them to stay.'],
    ['The Miller', 'The rats kept the mill for a month. They did the accounts better than I did.'],
    ['The Farmer', 'One cow came home. She will not tell me where she has been.']],
  pass: [
    ['The Goatherd', 'I went up with twelve goats and came down with fourteen. I am asking no questions.'],
    ['The Toll Keeper', 'The bridge is out, so I only charge people to look at it.'],
    ['The Pepper Seller', 'Forty years since anybody bought pepper up here. I may have to drop the price.']],
  crypt: [
    ['The Candle Man', 'Somebody has to put them out at night. They burned for nine kings and nobody said thank you.'],
    ['The Stone Reader', 'I came to copy the names. Most of them are spelled wrong. I have not told them.']],
};
/* Morrow himself, at his mother's grave in the village, if he was let go */
export const MORROW_HOME = ['Morrow', 'She is only sleeping now. I will sit until I am tired. Shut the gate when you go.'];

/* ---------- who stands with him when the town is attacked: one thing for each favour he has done [name, what it does] ---------- */
export const HELP = {
  smith: ['Fire Baskets', 'foes who brush past them burn'],
  trader: ['A Crate Of Potions', 'three of them, by the statue'],
  healer: ['A Healing Basket', 'two more healing lights after every wave'],
  sergeant: ['Knives From The Wall', 'the watch throws them where the crowd is thickest'],
  scout: ['Blades In The Ground', 'four patches that cut and slow whoever walks there'],
  engineer: ['The Barricade', 'a cart and stakes that shut the west side'],
  gem: ['A Storm Stone', 'the storm bar is full when it starts'],
  warden: ['One More Round', 'once in the night, you get back up'],
  sage: ['A Quiet Corner', 'magic comes back faster'],
};
export const WITH_YOU = 'Standing With You', ALONE = 'Nobody stands with you yet. Every favour you finish in town puts one thing in the square.', MORE = 'Every favour you finish adds one more. Whoever leads them comes a little stronger for it.';
export const UP_AGAIN = 'Nobody is out in my pit until I say so. Up!';

/* ---------- two choices, both kept ---------- */
export const MORROW = {
  name: 'Morrow, Who Opened The Gate',
  kneel: 'Wait. Please. I can hear her. She is out there in the dark again.',
  text: 'He has let go of his sword. He is looking past you, at the gate. He says that he shut it at sundown once, and did not hear her knock. He says that he only wants to go and sit with her.',
  spare: 'Let Him Go To Her', end: 'End It', spareWhy: 'He Goes Home', endWhy: 'He Rests Here',
  spared: 'Thank you. I will not be late this time.',
};
export const STONE = {
  ask: 'There it is. It says my name, every time. It is saying yours now, is it not? And hers. I would like it very much. But you are the one who carried it down. Who keeps it?',
  toGem: 'Give It To The Gem Cutter', toSnake: 'Give It To The Snake', longer: 'She Stays Longer', got: 'She Stays 4 Seconds Longer',
  gem: 'To her? Well. She has been lonely longer than I have. Mind she does not swallow it.',
  kept: 'Give it here. There, it only wanted company. This one is quieter, and it is yours.',
  snake: 'It knows a song I had forgotten. I will stay a little longer now, when you call.',
};
/* how the choices are written in the journal: { which: [name, { choice: [short, long] }] } */
export const CHOICES = {
  morrow: ['Morrow, Who Opened The Gate', { spared: ['Let Go', 'He walked home, to sit by his mother’s grave.'], ended: ['Laid To Rest', 'The Sergeant put him beside his mother.'] }],
  stone: ['The Humming Stone', { gem: ['The Gem Cutter', 'It only wanted company. So did the Gem Cutter.'], snake: ['The Snake', 'She hums to it when she thinks nobody can hear.'] }],
};

/* ---------- things to read, four to each area. by: a hint for the journal while it is still out there ---------- */
export const NOTES = {
  f0: { by: 'By A Well', name: 'A Note On The Well', text: 'To whoever keeps washing their boots in this well: we can taste it. Signed, the West Camp.' },
  f1: { by: 'On A Cart, West', name: 'An Answer On The Cart', text: 'To the West Camp: those were not boots. That was the soup. Signed, the cook.' },
  f2: { by: 'On A Cart, North', name: 'A Vote', text: 'The cook has gone. He took the pot, the spoon and the salt. He says we never deserved him. Shall we say sorry? For: 1. Against: 14.' },
  f3: { by: 'On A Broken Wall', name: 'Scratched On The Wall', text: 'I cook for the big one now. He eats rocks. He has never once complained. I have never been so happy. The cook.' },
  v0: { by: 'By A Well', name: 'A Notice', text: 'The gate is shut at sundown. No exceptions, not even for family. Morrow, Keeper Of The Gate.' },
  v1: { by: 'On A Tall Grave', name: 'A Gravestone', text: 'Edda Morrow. She was nearly home. Under it, scratched with a key: the gate was shut, and I did not hear her knock.' },
  v2: { by: 'On A Mill Door', name: 'The Miller’s Book', text: 'Flour, nine sacks. Morrow came by again, to ask if I had heard a woman at the gate last night. I told him it was the wind. It was not the wind.' },
  v3: { by: 'On A Stone Table', name: 'A Page Under The Bell', text: 'Three times the bell rang, and she called me by the name that only she uses. I was too late once. I am going to open it.' },
  p0: { by: 'On A Stone Table, East', name: 'Hild’s Book, First Page', text: 'Hild, mason. The king pays well and sleeps badly. He wants a room with no doors. I asked him how he would get out. He said that it was not for him.' },
  p1: { by: 'Cut In Crystal, West', name: 'Hild’s Mark', text: 'She got out, of course. You cannot wall in a shadow. Now he will not die, and he will not stop asking for her. We held a vote. I brought the stone.' },
  p2: { by: 'On A Cart By A Bridge', name: 'Hild’s Book, Last Page But One', text: 'Three seals, three keepers, one bridge, and one big fellow to mind it. I gave him my father’s knees. He should last.' },
  p3: { by: 'On A Stone Table, Past The Bridge', name: 'Hild’s Book, Last Page', text: 'It is done. I shut Varkas in with my own hands. He thanked me for the good work. I have not picked up a hammer since.' },
  c0: { by: 'On A Coffin In A Hall', name: 'The First King', text: 'Here lies the first king under the mountain. He asked her leave before he dug. She said yes. She liked to be asked.' },
  c1: { by: 'On A Coffin, West', name: 'Nine Names', text: 'Nine kings, and nine dates. Under every one, in the same small letters: the snake came to the funeral.' },
  c2: { by: 'On A Stone Table In The Cells', name: 'A Picture In Stone', text: 'Older than any king. A great snake sleeps round the roots of the mountain. A small one sits beside her and keeps watch. This was her home first.' },
  c3: { by: 'On The Last Coffin', name: 'The Coffin With No Name', text: 'It was made to fit a king. There is no king in it. There is only a shed skin, very old, and folded very neatly.' },
};
export const NOTE_STORIES = { forest: 'The Cook', village: 'Morrow And His Mother', pass: 'The Mason', crypt: 'The First One Here' };
export const READER = { ask: 'I Have Read Them All', text: 'All sixteen? Most people only read the parts with their own name in. So you know it now. The king did not find her under the mountain. She was here first, and she let him in. Keep this. It is for people who look twice.', take: 'Thank You', left: 'The Sage would like to hear about these, when you have found all sixteen.' };

/* ---------- pieces with a name of their own ---------- */
export const NAMED = {
  f10: 'The Cook’s Spoon', v13: 'Sundown', p11: 'Hild’s Chisel', c10: 'The Ninth King’s Sword', c11: 'The Ninth King’s Plate', c12: 'The Folded Skin',
  sword: 'Morrow’s Sword', key: 'Morrow’s Key', reader: 'The Second Look', coat: 'Forty Blankets',
};
/* what is said over a chest that holds no gear */
export const CHEST = { f12: 'A Page Of Old Sword Drill', f13: 'A Very Old Bottle', v12: 'The Watch’s Training Book', p12: 'Honey From Before The War', p13: 'A Letter On How To Stand', c13: 'The King’s Own Lessons' };

/* ---------- things worth saving for ---------- */
export const DEAR = {
  coat: 'I had forty blankets on a cart that caught fire. One of them did not burn. I had it made into a coat. It is not cheap.',
  second: ['Set A Second Stone', 'One more effect, for good. Once for each charm.'],
  fund: [
    ['The Statue Fund: The Stone', 'The town wants a statue of somebody. First it needs something to stand on.', 'We have a stone table. It is a start.'],
    ['The Statue Fund: The Statue', 'The mason has begun. He asks if you could look a little taller.', 'It looks nothing like you. We ran out of stone at the ears.'],
    ['The Statue Fund: The Lights', 'Colours and fire baskets, so that people can find it in the dark.', 'There. Now you can see how little it looks like you.']],
};

/* ---------- captains: [the first time, after they have beaten him, when they fall] ---------- */
export const BANTER = {
  /* the forest */
  'Grizzle Redcap': ['Red hat. Big knife. Small boy. This will not take long.', 'Back again? I told everyone about you. They laughed for an hour.', 'Mind the hat. It is a good hat.'],
  'Hollow Ned': ['Hit the shield. Everyone does. I have had it nineteen years.', 'You again. The shield remembers you. So do I.', 'Nineteen years, and you went round it.'],
  'Ulgra Ashhand': ['Magic only tickles. Bring me something warmer, little knight.', 'I kept your place by the fire. You left in such a hurry.', 'Warm. At last.'],
  /* the village. She is the mother Morrow heard */
  'Mother Morrow': ['Have you seen my boy? He always opens the gate for me.', 'You came back. My boy never comes back.', 'If you see him, tell him to come in. It is late.'],
  'Brakka The Loud': ['BRAKKA! That is my name! I SAID, BRAKKA!', 'YOU AGAIN! SPEAK UP THIS TIME!', 'Oh. It is quiet.'],
  'Rasp': ['Hush. I was listening to you breathe. You do it far too loudly.', 'I know how you step now. You lean to the left.', 'I never heard you.'],
  /* the two nights in the town */
  'Morrow, Who Opened The Gate': ['I heard my mother calling. I only opened it for her.', 'I can still hear her. Stand aside, please. She will be cold.', 'She has stopped calling. Thank you.'],
  'Skarn Ashhand': ['Ulgra was my sister. She owed me money. So now you do.', 'Ulgra fell over once and stayed down. You should learn from her.', 'Call it even.'],
  'The Whisperer': ['He told me your name, Jakey. He says it as if it were his.', 'He knew you would get up. He is very pleased with you.', 'He will have to speak for himself now.'],
  /* the pass */
  'Sixteeth': ['I had thirty-two once. I keep a list of who took them.', 'There you are. You are on the list now.', 'That makes five.'],
  'Vexa Kinslayer': ['I had four sisters and a throne to share. Now I have a cave.', 'You remind me of my sisters. They got up once, too.', 'Do not tell my sisters. They would only gloat.'],
  'Dregg The Patient': ['Take your time. I have been standing here since the spring.', 'I said you would be back. I did not even sit down.', 'Well. That was worth the wait.'],
  /* the crypt */
  'Ser Dregan The Unwashed': ['A guest! Forgive the smell. I swore not to wash until the king rose.', 'Still clean, I see. Give it time down here.', 'A bath, then. Finally.'],
  'The Pale Cantor': ['Hush. He likes the hymn sung softly, and you are off the beat.', 'Again, from the second verse. You died in the middle of it.', 'No encore, then.'],
  /* the favours */
  'Mudjaw Hammerhand': ['Good hammer. Cracks nuts. Cracks knights. Same noise.', 'Little nut came back. Still in shell.', 'Hammer heavy now. You carry.'],
  'Aldric, Who Carried The Colours': ['Stand fast. The watch is coming. The watch is always coming.', 'Fall in, lad. You are late. We are all late.', 'Tell the Sergeant I still had them.'],
  'Old Grindstone': ['Round and round and round. Who woke the stone?', 'Stone turns. You turn. Everything turns to flour.', 'Stop. Good. Stop.'],
  'The One Who Listens': ['It says my name. It says it so much better than you would.', 'It told me you would come back. It tells me everything.', 'Quiet. I had forgotten quiet.'],
  'Torvin The First': ['I hit. That is all I do. Do not ask about my brother.', 'Same plan as last time. It worked, did it not?', 'Tell the Warden we were good for it.'],
  'Tarn The Second': ['You looked at him first. Everybody does.', 'You looked at him first again. You never learn.', 'You looked at me. Nobody looks at me.'],
  'The Charmer': ['Such an old, tired snake. I know a tune she used to dance to.', 'She did not dance last time. She only watched you fall.', 'She never danced for him, either.'],
};
/* the ones with made up names, from the hunt: one of each is picked */
export const HUNTED = [
  ['I heard there was money for my head. I was hoping for more.', 'You are the one with the snake? I expected somebody taller.', 'My mother said I would meet a knight one day. She did not mean it kindly.', 'Nobody sent me. I do this for the love of it.'],
  ['Still walking? I told them I had finished you.', 'I wear something of yours now. Guess what.', 'Twice in one life. You must enjoy this.'],
  ['Tell the Captain I was the expensive one.', 'I should have stayed a baker.', 'Fair. That was fair.'],
];

/* ---------- the camps ----------
   What is said about the rule of a camp comes up in the middle of a fight: 8 words or fewer */
export const CAMP = {
  /* the first time he sees a camp that has not seen him */
  sly: 'They have not seen you. Come from behind.',
  caught: 'Caught Off Guard',
  /* one of them has a horn: how it begins, he is dead in time, he was not */
  horn: ['Stop the one with the horn. Be quick.', 'No horn. Nobody else is coming.', 'Too late. The horn has called more.'],
  /* somebody is tied up by the fire: how it begins, free */
  free: ['Stay by the captive and cut the ropes.', 'Loose! I will keep my head down.'],
  /* braziers that wake the dead: how it begins, all of them are out */
  raise: ['Break the braziers. They wake the dead.', 'The fires are out. The dead lie down.'],
  /* hold the ground: how it begins, held */
  hold: ['Hold this ground. Stay inside the light.', 'You held. Here comes their captain.'],
  /* the words by the pointer */
  signs: { horn: 'The Horn', raise: 'Brazier', hold: 'Hold Here' },
  thanks: 'Speak To {who} By The Fire', hear: 'Hear {who} Out', near: ['Not Here', 'Clear The Camp First'], path: ['Not Yet', 'Deal With The Patrol First'], away: '{who} Got Away',
};
/* a captain who runs from a lost fight, and the first thing he says when he is found again */
export const FLED = ['I have just remembered somewhere I need to be.', 'This is not running. This is a long step back.', 'Keep the camp. I never liked the smell.'];
export const RETURNED = ['You kept the camp. I kept the grudge.', 'I ran once. My knees will not allow it twice.', 'I have practised since then. Mostly the running, but still.'];

/* ---------- the way home, when Varkas is dead ----------
   A spoken line is [who, line]. Each is on screen for about three seconds, so keep them short */
export const ENDING = {
  /* at the stair behind the throne: the short way out of the crypt */
  way: 'Go Home', wayText: 'It is quiet down here now. The air that comes down the stairs is cold and clean. It must be morning.', out: 'Walk Out Into The Morning', stay: 'Not Yet',
  card: 'The Sun Is Coming Up',
  /* he comes in at the gate */
  gate: [CAPTAIN, 'Ring the bell! No. No bells. Just open the gate.'],
  /* at the gate, when Morrow was let go, and when he was not */
  spared: ['Morrow', 'I only came to hold the gate for you. Then I am going back to her.'],
  ended: 'Leave the gate up today. Morrow would have liked to see it open.',
  captain: [CAPTAIN, 'It is quiet. Do you hear it? You did that. Go and sit down.'],
  /* the people he brought home, each at his own place: [when their favour is done, when it is not] */
  people: {
    scout: ['I took my three marks down. Nothing bad sleeps out there now.', 'I saw you from an hour off. You were walking slowly. Good.'],
    sergeant: ['The colours are up, where Aldric would see them. Back straight, Jakey.', 'Back straight, Jakey. People are looking. Let them look.'],
    warden: ['Both brothers at once! I still tell people. It gets better every time.', 'No fights today. I am as surprised as you are.'],
    gem: ['It still says my name. This morning, it said good morning first.', 'I cleaned the window, to see who would come through that gate. You did.'],
    healer: ['Your flowers are in my window. They open in the daytime now.', 'Nobody needed me this morning. What a lovely way to be useless.'],
    sage: ['She remembered, down there, because you sat still. Few people do.', 'Your shadow came home with you. I did wonder.'],
    trader: ['Every ledger adds up this morning. I checked, and then I danced.', 'Breakfast is free today. Do not tell anyone I said so.'],
    smith: ['Hear that? My father’s hammer. It has not sounded like that in years.', 'I have a whole day, and nothing is on fire. Come by later.'],
    engineer: ['Smell that? Bread. That is your mill, turning.', 'I oiled the gate for you. You did not notice. That is how you know.'],
  },
  /* the Gem Cutter, when the snake was given the Humming Stone */
  gemSnake: 'I can hear it humming in your shadow. They sound happy.',
  /* by the fire: as he comes to it, as she settles (the first when she has the Humming Stone), and after something far off has answered */
  fire: [SNAKE, 'The Sage says I could be anywhere in the world. I looked. It is mostly wet.'],
  /* the same, when the Sage was never freed */
  fireAlone: [SNAKE, 'I could be anywhere in the world, Jakey. I looked. It is mostly wet.'],
  humming: [SNAKE, 'It is humming, Jakey. It only does that when I am happy.'],
  settle: [SNAKE, 'Do not get up. I am only making myself comfortable.'],
  answer: [SNAKE, 'That was not me, Jakey.'],
  /* big in the middle when he is back in the town: [title, what he got] */
  gift: ['Home', '1000 Gold, And Nobody Will Let You Pay For Supper'],
  /* the names rolling by */
  roll: { faster: 'Hold To Go Faster', skip: 'Skip', thanks: 'Thank You For Playing' },
  /* the page after them */
  did: 'What You Did', sum: 'The king is gone. One small knight did that.', next: 'Still To Do', none: 'Nothing. You did every bit of it.',
  /* what is left: [when there is one, when there are more]. {n} how many, {where} the place, {who} the person */
  left: {
    chest: ['Open The Last Chest In {where}', 'Find {n} Chests In {where}'],
    statue: ['Pass The Last Trial In {where}', 'Pass {n} Trials In {where}'],
    note: ['Read The Last Note In {where}', 'Find {n} Notes In {where}'],
    person: ['Free {who} In {where}', 'Free {n} People In {where}'],
    favour: ['Do A Favour For {who}', 'Do {n} Favours In Town'],
    captain: ['Find {who} In {where}', 'Find {n} Captains Who Got Away'],
  },
  again: 'See The Ending Again',
};

/* ---------- the opening of a new story, and the lessons in the first siege ----------
   A spoken line is [who, line]. learn: the words beside the button. A name ending in Old is for the Classic Combat Style */
export const OPENING = {
  /* high over the square, the Captain, Jakey walking the other way, his sword */
  indoors: [CAPTAIN, 'Indoors! All of you! Leave the pots. The pots will be fine!'],
  bell: [CAPTAIN, 'And why is nobody ringing the bell? Somebody ring the bell!'],
  you: [CAPTAIN, 'Jakey! Indoors! That means you as well!'],
  plan: [CAPTAIN, 'Or take the square by yourself. That is also a plan.'],
  /* the lessons are over */
  hold: [CAPTAIN, 'Good. Now do that until the gate opens.'],
  skip: 'Hold To Skip',
  learn: {
    strike: 'Strike', counter: 'Counter When The Sign Shows', dodge: 'Pink Ring: Dodge Away', stun: 'Stun A Foe', finish: 'Strike Until It Glows, Then Strike Again',
    guard: 'Guard Just As The Blow Lands', dodgeOld: 'Pink Ring: Roll Away', glow: 'Finish A Glowing Foe',
    cobra: 'Call The Cobra', bolt: 'Throw A Magic Bolt', boom: 'Throw Them All Back', boomOld: 'Then Let Go, To Throw Them All Back',
    potion: 'Drink A Potion', shield: 'Stun The Shield Bearer First', shieldOld: 'Kick The Shield Bearer First', skill: 'Spend Your Skill Point In The Journal',
  },
};

/* ---------- the chapters: the first way in to a place, the last look at it when it is saved, and the first night by the fire ---------- */
export const CHAPTER = {
  /* under the name of the place, the first time he walks in */
  cards: { forest: 'Three Camps And A Ruin', village: 'Where The Bell Rings', pass: 'The Road That Was Shut', crypt: 'Three Seals And A Great Door' },
  /* the place is saved: one line, [who, line] */
  close: {
    forest: [SNAKE, 'Listen. Birds. I had forgotten they did that in the morning.'],
    village: [SNAKE, 'No bell this morning. Let them all sleep in.'],
    pass: [SNAKE, 'The road goes both ways again. Now people can complain about the hill.'],
  },
  /* the first time he is home after the Ruin King: as she comes up beside him, and as her first gold ring shows */
  fire: [[SNAKE, 'Sit down, Jakey. Nobody is chasing us tonight.'], [SNAKE, 'Look, a gold ring. I get one whenever something terrible stops.']],
};

/* ---------- sealed chests, the roads on, and what is close by ---------- */
export const SEAL = {
  shut: 'Sealed',
  /* what he has to do, one for each kind */
  how: { lamps: 'Light All The Braziers With Bolts. Be Quick', stones: 'Touch The Stones In Order. One Light, Two, Three', rock: 'An Explosion Would Break The Cracked Stone', ring: 'Stand In The Ring Of Light' },
  touch: 'Touch The Stone', out: 'The Fires Went Out. Try Again', wrong: 'Wrong Stone. Start With One Light', stay: 'Stay In The Light',
  open: 'The Seal Breaks', can: 'The Chest Is Yours', gift: 'Something Old In The Chest', point: 'One Skill Point',
};
export const WAY = {
  use: 'Take The Road', climb: 'Climb The Stair', opens: ['A Way Opens', 'Behind Where It Fell'], sign: 'The Short Way Home', on: 'The Road On',
  title: 'The Road On', text: 'The road runs on into the dark. It forks here.',
  /* the next place is not open yet: the Captain has not heard, a raid is on, or the Sage is waiting */ shutText: 'The road forks here. One way runs on into the dark, but the town needs you first. The other goes home.',
  up: 'The Old Stair', upText: 'Cold air comes down the steps. It smells of snow and morning. This way is shorter.',
  home: 'The Short Way Home', stay: 'Stay Here',
};
export const NEAR = 'Something Is Hidden Close By';
/* places with a name of their own, besides the camps. Shown once, the first time he comes near. Where they are is in finds.js, in this order */
export const SPOTS = { forest: ['The Crossroads', 'The Quiet Glade'], village: ['The Market Square', 'The Lane'], pass: ['The Fork', 'The Cut'], crypt: ['The Hall Of Pillars', 'The King’s Store'] };
