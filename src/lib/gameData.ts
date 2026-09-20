// LINGAUX Games data — ported from the WordPlay standalone module.
export type Word = { word: string; hint: string; def: string; cat: string; level: string };
export type GameId = "scramble" | "match" | "quiz" | "hangman" | "memory" | "flash" | "review";
export type Mascot = "owl" | "robot" | "dragon";
export type Accent = "us" | "gb" | "au";

const RAW_TXT =
`cat|A small pet that meows|a small furry animal that purrs|animals|easy
dog|Man's best friend|a common pet that barks|animals|easy
fish|Swims in water|an animal that lives and breathes in water|animals|easy
bird|Has wings and feathers|a warm-blooded animal with wings and feathers|animals|easy
horse|You can ride it|a large animal that people ride|animals|easy
lion|King of the jungle|a large wild cat that roars|animals|easy
bear|Big, furry and strong|a large animal with thick fur|animals|easy
duck|Quacks and swims|a water bird with a flat beak|animals|easy
mouse|Small and squeaks|a very small rodent|animals|easy
apple|A red fruit|a round fruit with crisp flesh|food|easy
milk|White drink|a white liquid produced by cows|food|easy
cup|Small container for drinking|a small open container for drinks|food|easy
bread|Baked from flour|a food baked from flour and water|food|easy
egg|Has a shell, a hen makes it|an oval food with a shell from hens|food|easy
cheese|Made from milk|a dairy food made from pressed milk|food|easy
rice|White grains, a staple food|small white grains eaten with many meals|food|easy
tea|Hot drink from leaves|a hot drink made by steeping leaves|food|easy
delicious|Tastes great|highly pleasant to taste|food|medium
ingredient|Part of a recipe|one of the things used to make a dish|food|medium
recipe|How to cook something|a list of instructions for cooking|food|medium
seasoning|Adds flavor|salt, herbs or spices that add flavor|food|medium
appetite|Hunger for food|a desire or hunger for food|food|medium
house|Where you live|a building people live in|home|easy
door|You open it to enter|a movable barrier to a room or building|home|easy
chair|You sit on it|a seat with a back and legs|home|easy
table|You eat on it|a flat surface supported by legs|home|easy
bed|You sleep in it|furniture used for sleeping|home|easy
lamp|Gives light indoors|a device that gives light|home|easy
window|Lets light in|an opening in a wall fitted with glass|home|easy
furniture|Things like chairs and tables|movable items such as chairs and tables|home|medium
closet|Room for clothes|a small storage space for clothes|home|medium
staircase|Steps between floors|a set of steps linking floors|home|medium
appliance|Kitchen machines|a device such as a fridge or oven|home|medium
water|What you drink|a clear liquid that we drink|nature|easy
green|Color of grass|the color of grass|nature|easy
sun|Shines in the sky|the star that gives light and heat|nature|easy
tree|Has leaves and roots|a tall plant with a trunk|nature|easy
blue|Color of the sky|the color of a clear sky|nature|easy
star|Shines at night|a bright light in the night sky|nature|easy
moon|Rules the night sky|the natural satellite of Earth|nature|easy
rain|Water falling from clouds|water drops falling from the sky|nature|easy
sky|Above the clouds|the space above the earth|nature|easy
cloud|Fluffy and white, up high|a visible mass of water droplets|nature|easy
hill|Small mountain|a raised area of land, lower than a mountain|nature|easy
breeze|Gentle wind|a light, gentle wind|nature|medium
meadow|Grassy field|an open field of grass|nature|medium
horizon|Where sky meets earth|the line where sky and ground appear to meet|nature|medium
valley|Low land between hills|low land between hills or mountains|nature|medium
book|You read this|a set of printed pages that you read|school|easy
pen|Writes with ink|a tool used to write with ink|school|easy
desk|School table for writing|a table used for writing or working|school|easy
pencil|Writes, can be erased|a writing tool with graphite|school|easy
answer|Replies to a question|a response to a question|school|easy
student|Learns at school|a person who studies at a school|school|easy
knowledge|What you know|information and understanding gained through experience|school|medium
purpose|A reason for doing|the reason something is done|school|medium
mystery|Something unexplained|something that is hard to understand|school|medium
library|Books are kept here|a place where books are kept for reading|school|medium
semester|Half of a school year|one of two terms in a school year|school|medium
diploma|Proof of graduation|a certificate of completed study|school|medium
assignment|Task from a teacher|a piece of work set by a teacher|school|medium
happy|Feeling joy|feeling or showing pleasure|feelings|easy
sad|Feeling low|feeling unhappy or sorrowful|feelings|easy
tired|Needs rest|needing sleep or rest|feelings|easy
angry|Feeling mad|feeling or showing strong displeasure|feelings|easy
kind|Nice to others|friendly, generous and considerate|feelings|easy
brave|Not afraid|ready to face danger without fear|feelings|medium
bright|Very smart|quick to learn; clever; full of light|feelings|medium
curious|Wants to know|eager to know or learn something|feelings|medium
grateful|Thankful|feeling or showing appreciation|feelings|medium
patience|Staying calm while waiting|the ability to wait without frustration|feelings|medium
comfort|State of ease|a state of physical ease and relief of stress|feelings|medium
worried|Nervous about something|anxious or troubled about something|feelings|medium
confident|Believes in yourself|feeling sure about your own abilities|feelings|medium
proud|Pleased with an achievement|feeling pleasure about your achievements|feelings|medium
run|Move fast on foot|to move quickly using your legs|actions|easy
walk|Move on foot, slowly|to move at a regular pace on foot|actions|easy
jump|Push off the ground|to spring off the ground|actions|easy
sing|Make music with your voice|to make musical sounds with the voice|actions|easy
dance|Move to music|to move your body rhythmically to music|actions|easy
sleep|Rest with eyes closed|to rest while unconscious|actions|easy
celebrate|Party for success|to mark a special occasion joyfully|actions|medium
whisper|Speak very softly|to speak in a very soft voice|actions|medium
discover|Find something new|to find something for the first time|actions|medium
imagine|Form a mental picture|to form a picture in your mind|actions|medium
persuade|Talk someone into it|to convince someone to do something|actions|medium
encourage|Give someone confidence|to give support and confidence to someone|actions|medium
achieve|Reach a goal|to successfully reach a goal|actions|medium
improve|Make better|to make or become better|actions|medium
journey|A long trip|an act of traveling from one place to another|travel|medium
adventure|An exciting experience|an unusual and exciting experience|travel|medium
luggage|Bags for travel|bags and suitcases taken on a trip|travel|medium
passport|Travel ID document|an official document for international travel|travel|medium
ticket|Shows you can travel|a pass that allows you to travel|travel|medium
airport|Where planes take off|a place where planes take off and land|travel|medium
hotel|Stay while traveling|a building that provides lodging|travel|medium
destination|The end of a trip|the place you are traveling to|travel|medium
hand|At the end of your arm|the body part used to hold things|body|easy
head|Top of your body|the part of the body with the brain|body|easy
arm|Connects shoulder and hand|the limb between shoulder and wrist|body|easy
heart|Pumps blood|the organ that pumps blood|body|easy
shoulder|Top of your arm|the joint where the arm meets the body|body|medium
stomach|Digests food|the organ that digests food|body|medium
muscle|Gives your body strength|body tissue that moves or supports|body|medium
breath|Air in and out|the air taken in and out when breathing|body|medium
meeting|People gather to talk|a gathering of people to discuss something|business|medium
salary|Money you earn monthly|regular payment for work|business|medium
deadline|When it must be done|the latest time to finish something|business|medium
colleague|Someone you work with|a person you work with|business|medium
budget|Money plan|a plan of how to spend money|business|medium
negotiate|Talk to reach a deal|to discuss to reach an agreement|business|hard
economy|How a country manages money|the system of money and trade in a country|business|hard
investment|Money put in to grow|money put into something to gain profit|business|hard
serendipity|A happy accident|finding something great without looking for it|abstract|hard
ephemeral|Lasts a short time|lasting for a very short time|abstract|hard
resilience|Bounce back|the ability to recover quickly from difficulties|abstract|hard
eloquent|Speaks beautifully|fluent and persuasive in speaking or writing|abstract|hard
meticulous|Very careful with detail|showing great attention to detail|abstract|hard
ambiguous|Can be read two ways|open to more than one interpretation|abstract|hard
benevolent|Kind and generous|well-meaning and kindly|abstract|hard
candid|Honest and direct|truthful and straightforward|abstract|hard
diligent|Hard-working|showing steady and careful effort|abstract|hard
pragmatic|Practical|dealing with things in a practical way|abstract|hard
tenacious|Never gives up|tending to keep a firm hold; determined|abstract|hard
vivid|Intensely clear|producing powerful images in the mind|abstract|hard
zealous|Very enthusiastic|having great energy and passion for a cause|abstract|hard
subtle|Not obvious|so delicate as to be hard to notice|abstract|hard
transparent|You can see through it|allowing light through; open and honest|abstract|hard
courage|Strength in fear|the ability to do something in spite of fear|abstract|hard
piece of cake|Very easy task|idiom: something that is very easy to do|idioms|easy
hit the sack|Go to sleep|idiom: to go to bed to sleep|idioms|medium
spill the beans|Reveal a secret|idiom: to tell a secret|idioms|medium
under the weather|Feeling ill|idiom: feeling slightly ill|idioms|medium
once in a blue moon|Very rarely|idiom: very rarely|idioms|hard
break a leg|Good luck|idiom: an expression meaning good luck|idioms|hard
look after|Take care of|phrasal verb: to take care of someone or something|phrasal|easy
give up|Stop trying|phrasal verb: to stop trying to do something|phrasal|medium
run out of|Have no more left|phrasal verb: to have none left|phrasal|medium
get along|Have a good relationship|phrasal verb: to have a good relationship|phrasal|medium
bring up|Raise or mention|phrasal verb: to raise children or mention a topic|phrasal|medium
turn down|Refuse an offer|phrasal verb: to refuse an offer|phrasal|medium
look up to|Admire someone|phrasal verb: to respect and admire someone|phrasal|hard
`;

export const RAW_WORDS: Word[] = RAW_TXT.trim().split("\n").map((line) => {
  const [word, hint, def, cat, level] = line.split("|");
  return { word, hint, def, cat, level };
});

export const CATS = [
  { id: "all", name: "All Topics", icon: "🎯" },
  { id: "animals", name: "Animals", icon: "🐾" },
  { id: "food", name: "Food & Drink", icon: "🍎" },
  { id: "home", name: "Home", icon: "🏠" },
  { id: "nature", name: "Nature", icon: "🌿" },
  { id: "school", name: "School", icon: "📚" },
  { id: "feelings", name: "Feelings", icon: "💡" },
  { id: "actions", name: "Actions", icon: "🏃" },
  { id: "travel", name: "Travel", icon: "✈️" },
  { id: "body", name: "Body & Health", icon: "🧍" },
  { id: "business", name: "Business", icon: "💼" },
  { id: "abstract", name: "Big Words", icon: "💭" },
  { id: "idioms", name: "Idioms", icon: "💬" },
  { id: "phrasal", name: "Phrasal Verbs", icon: "🔁" },
];

export const DIFFS = ["easy", "medium", "hard"] as const;
export const PER_GAME = 10;
export const XP_CORRECT = 10;
export const DAYS_DOUBLE = 7;
export const GAME_IDS = ["scramble", "match", "quiz", "hangman", "memory", "flash", "review"] as const;

export const GAMES_META: Record<GameId, { name: string; icon: string; tip: string }> = {
  scramble: { name: "Word Scramble", icon: "🔤", tip: "15s per word" },
  match: { name: "Match Pairs", icon: "🔗", tip: "90s to finish" },
  quiz: { name: "Word Quiz", icon: "🧠", tip: "15s per question" },
  hangman: { name: "Guess the Word", icon: "🪢", tip: "15s per word" },
  memory: { name: "Memory Cards", icon: "🃏", tip: "90s to finish" },
  flash: { name: "Flashcards", icon: "🎴", tip: "study mode" },
  review: { name: "Review Mistakes", icon: "🔁", tip: "15s per question" },
};

export function shuffle<T>(a: T[]): T[] {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

const pad = (n: number) => String(n).padStart(2, "0");
export const todayKey = () => {
  const d = new Date();
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
};
export const dayOfYear = () => {
  const n = new Date();
  return Math.floor((n.getTime() - new Date(n.getFullYear(), 0, 0).getTime()) / 864e5);
};

export function getPool(db: Word[], diff: string, cat: string): Word[] {
  const bs: Word[][] = [[], [], [], []];
  db.forEach((w) => {
    if (w.cat === cat && w.level === diff) bs[0].push(w);
    else if (cat !== "all" && w.cat === cat) bs[1].push(w);
    else if (w.level === diff) bs[2].push(w);
    else bs[3].push(w);
  });
  for (const b of bs) if (b.length) return shuffle(b);
  return [];
}

export function getReviewPool(mistakes: Record<string, number>, db: Word[]): Word[] | null {
  const words = Object.keys(mistakes);
  if (!words.length) return null;
  const pool = db.filter((w) => mistakes[w.word]);
  return shuffle(pool.slice(0, 6));
}

/* ==================== QUESTS ==================== */
export interface Quest {
  idx: number;
  metric: "correct" | "played" | "gamesN" | "reviewed" | "known" | "xp" | "streak";
  target: number;
  name: string;
  icon: string;
  xp: number;
}

const QUEST_TMPL: Omit<Quest, "idx">[] = [
  { metric: "correct", target: 15, name: "Sharpshooter", icon: "🎯", xp: 30 },
  { metric: "played", target: 3, name: "Round Tripper", icon: "🎮", xp: 20 },
  { metric: "gamesN", target: 3, name: "Variety Hour", icon: "🌈", xp: 25 },
  { metric: "reviewed", target: 5, name: "Mistake Crusher", icon: "🔁", xp: 25 },
  { metric: "known", target: 8, name: "Word Hoarder", icon: "⭐", xp: 25 },
  { metric: "xp", target: 150, name: "XP Machine", icon: "💸", xp: 35 },
  { metric: "streak", target: 6, name: "Hot Streaker", icon: "🔥", xp: 30 },
];

export const QUEST_LABELS: Record<Quest["metric"], string> = {
  correct: "correct answers",
  played: "games played",
  gamesN: "different games",
  reviewed: "words reviewed",
  known: "words mastered",
  xp: "XP earned today",
  streak: "answer streak",
};

const daySeed = dayOfYear();
export function todaysQuests(): Quest[] {
  return [0, 1, 2].map((i) => {
    const q = QUEST_TMPL[(daySeed + i) % QUEST_TMPL.length];
    return { idx: (daySeed + i) % QUEST_TMPL.length, ...q };
  });
}

export function questProg(q: Quest, d: { correct: number; played: number; games: Record<string, number>; reviewed: number; known: number; xp: number; streak: number }): number {
  switch (q.metric) {
    case "correct": return Math.min(d.correct, q.target);
    case "played": return Math.min(d.played, q.target);
    case "gamesN": return Math.min(Object.keys(d.games).length, q.target);
    case "reviewed": return Math.min(d.reviewed, q.target);
    case "known": return Math.min(d.known, q.target);
    case "xp": return Math.min(d.xp, q.target);
    case "streak": return Math.min(d.streak, q.target);
    default: return 0;
  }
}

/* ==================== LEVELS / ACHIEVEMENTS ==================== */
export const LEVELS = [
  { xp: 0, name: "Novice Learner", icon: "🌱" },
  { xp: 100, name: "Word Explorer", icon: "🧭" },
  { xp: 250, name: "Vocabulary Builder", icon: "🛠️" },
  { xp: 500, name: "Language Hiker", icon: "🥾" },
  { xp: 1000, name: "Word Weaver", icon: "🧶" },
  { xp: 1800, name: "Fluency Apprentice", icon: "🔧" },
  { xp: 3000, name: "Blue Ribbon", icon: "🎖️" },
  { xp: 5000, name: "Word Sage", icon: "🦉" },
  { xp: 8000, name: "Grammar Master", icon: "👨‍🏫" },
  { xp: 12000, name: "English Alchemist", icon: "⚗️" },
];

export function levelIndex(xp: number): number {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  return i;
}

export interface Ach {
  id: string;
  icon: string;
  name: string;
  desc: string;
}

export const ACH: Ach[] = [
  { id: "first_steps", icon: "🐣", name: "First Steps", desc: "Play your first game" },
  { id: "hot10", icon: "🔥", name: "On Fire", desc: "Answer 10 in a row" },
  { id: "centurion", icon: "💯", name: "Centurion", desc: "Score 100+ in one game" },
  { id: "collector", icon: "🧰", name: "Collector", desc: "Earn 500 XP" },
  { id: "scholar", icon: "🎓", name: "Scholar", desc: "Earn 2000 XP" },
  { id: "word_master", icon: "📚", name: "Word Master", desc: "Master 25 words" },
  { id: "vocab_guru", icon: "🧠", name: "Vocabulary Guru", desc: "Master 50 words" },
  { id: "owl", icon: "🦉", name: "Bookworm", desc: "Review 10 mistakes correctly" },
  { id: "grind", icon: "🗓️", name: "Addicted", desc: "Play 3 days in a row" },
  { id: "explorer", icon: "🗺️", name: "Explorer", desc: "Play every game" },
  { id: "legend", icon: "🏆", name: "Legend", desc: "100% accuracy in a game" },
  { id: "rising_star", icon: "🌟", name: "Rising Star", desc: "Reach level 5" },
];

/* ==================== STORAGE ==================== */
export const LSK = {
  best: "lingaux_games_best",
  xp: "lingaux_games_xp",
  ach: "lingaux_games_ach",
  mistakes: "lingaux_games_mistakes",
  known: "lingaux_games_known",
  settings: "lingaux_games_settings",
  meta: "lingaux_games_meta",
};

export interface UserSettings {
  name: string;
  mascot: Mascot;
  accent: Accent;
  speed: number;
  sound: boolean;
  voiceURI: string;
}

export interface DailyStats {
  date: string;
  played: number;
  correct: number;
  streak: number;
  games: Record<string, number>;
  known: number;
  reviewed: number;
  xp: number;
  claimed: number[];
}

export interface MetaStats {
  played: number;
  correct: number;
  wrong: number;
  reviewCorrect: number;
  perfectRounds: number;
  bestStreak: number;
  lastDay: string;
  history: Record<string, number>;
  playedByGame: Record<string, number>;
  daily: DailyStats;
}

export interface GameState {
  diff: string;
  cat: string;
  timed: boolean;
  game: GameId | null;
  score: number;
  streak: number;
  bigStreak: number;
  total: number;
  correct: number;
  best: Record<string, number>;
  totalXP: number;
  achievements: Record<string, string>;
  mistakes: Record<string, number>;
  known: string[];
  settings: UserSettings;
}

export function defaultSettings(): UserSettings {
  return { name: "Learner", mascot: "owl", accent: "us", speed: 1, sound: true, voiceURI: "" };
}

export function defaultState(): GameState {
  return {
    diff: "easy",
    cat: "all",
    timed: false,
    game: null,
    score: 0,
    streak: 0,
    bigStreak: 0,
    total: 0,
    correct: 0,
    best: {},
    totalXP: 0,
    achievements: {},
    mistakes: {},
    known: [],
    settings: defaultSettings(),
  };
}

export function defaultMeta(): MetaStats {
  return {
    played: 0,
    correct: 0,
    wrong: 0,
    reviewCorrect: 0,
    perfectRounds: 0,
    bestStreak: 0,
    lastDay: "",
    history: {},
    playedByGame: {},
    daily: { date: "", played: 0, correct: 0, streak: 0, games: {}, known: 0, reviewed: 0, xp: 0, claimed: [] },
  };
}

export function loadState(): GameState {
  const st = defaultState();
  try {
    const json = JSON.parse(window.localStorage.getItem(LSK.settings) || "{}");
    st.settings = { ...st.settings, ...json };
    st.best = JSON.parse(window.localStorage.getItem(LSK.best) || "{}");
    st.totalXP = parseInt(window.localStorage.getItem(LSK.xp) || "0", 10) || 0;
    st.achievements = JSON.parse(window.localStorage.getItem(LSK.ach) || "{}");
    st.mistakes = JSON.parse(window.localStorage.getItem(LSK.mistakes) || "{}");
    st.known = JSON.parse(window.localStorage.getItem(LSK.known) || "[]");
  } catch {
    /* ignore corrupt storage */
  }
  return st;
}

export function loadMeta(): MetaStats {
  const m = defaultMeta();
  try {
    const json = JSON.parse(window.localStorage.getItem(LSK.meta) || "null");
    if (json && typeof json === "object") Object.assign(m, json);
  } catch {
    /* ignore corrupt storage */
  }
  return m;
}

export function saveState(st: GameState) {
  try {
    window.localStorage.setItem(LSK.settings, JSON.stringify(st.settings));
    window.localStorage.setItem(LSK.best, JSON.stringify(st.best));
    window.localStorage.setItem(LSK.xp, String(st.totalXP));
    window.localStorage.setItem(LSK.ach, JSON.stringify(st.achievements));
    window.localStorage.setItem(LSK.mistakes, JSON.stringify(st.mistakes));
    window.localStorage.setItem(LSK.known, JSON.stringify(st.known));
  } catch {
    /* storage full or unavailable */
  }
}

export function saveMeta(m: MetaStats) {
  try {
    window.localStorage.setItem(LSK.meta, JSON.stringify(m));
  } catch {
    /* storage full or unavailable */
  }
}