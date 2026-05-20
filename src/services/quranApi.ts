import {
  getCurrentUser,
  signIn,
  signOut,
  signUp,
  socialSignIn,
} from "@/lib/auth";

export const fetchDailyBayan = async (surahNumber = 94) => {
  const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,en.sahih,ar.alafasy`);
  const json = await res.json();
  return json.data;
};

export type UserPreferences = {
  onboarded?: boolean;
  intent?: "Peace" | "Guidance" | "Knowledge" | "Consistency" | "Patience" | "Gratitude" | "Strength";
  dailyGoal?: number;
  dailyReminder?: string;
  reciter?: string;
  translation?: string;
  theme?: "Light" | "Dark" | "System";
};

export type NotificationSettings = {
  morningDhikr: boolean;
  eveningReflection: boolean;
  streakReminders: boolean;
  newVerseAlerts: boolean;
};

const PREFS_KEY = "bayan.prefs";
const NOTIFS_KEY = "bayan.notifications";

const defaultPreferences: UserPreferences = {
  onboarded: true,
  intent: "Peace",
  dailyGoal: 1,
  dailyReminder: "08:00 AM",
  reciter: "Mishary Rashid Alafasy",
  translation: "Saheeh International",
  theme: "System",
};

const defaultNotifications: NotificationSettings = {
  morningDhikr: true,
  eveningReflection: true,
  streakReminders: true,
  newVerseAlerts: false,
};

function readStoredObject<T extends object>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...(JSON.parse(raw) as Partial<T>) } : fallback;
  } catch {
    return fallback;
  }
}

function writeStoredObject<T extends object>(key: string, value: T) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}

// Local client-side API while the backend is disconnected.
export const auth = {
  current: getCurrentUser,
  signIn,
  signUp,
  signOut,
  social: socialSignIn,
};

export const getPreferences = (): UserPreferences => readStoredObject(PREFS_KEY, defaultPreferences);

export const savePreferences = (updates: Partial<UserPreferences>): UserPreferences => {
  const next = { ...getPreferences(), ...updates };
  writeStoredObject(PREFS_KEY, next);
  return next;
};

export const getNotifications = (): NotificationSettings =>
  readStoredObject(NOTIFS_KEY, defaultNotifications);

export const saveNotifications = (settings: NotificationSettings): NotificationSettings => {
  const next = { ...defaultNotifications, ...settings };
  writeStoredObject(NOTIFS_KEY, next);
  return next;
};

export type Reflection = {
  id: string;
  ayahId: string;
  text: string;
  createdAt: string;
};

const JOURNAL_KEY = "bayan.journal";
const REFLECTIONS_KEY = "bayan.reflections";
const READ_KEY = "bayan.read";

const verseBank: VerseSnippet[] = [
  {
    id: "1:1",
    surah: 1,
    surahName: "Al-Fatihah",
    ayah: 1,
    arabic: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
    translation: "In the name of Allah, the Entirely Merciful, the Especially Merciful.",
    snippet: "In the name of Allah, the Entirely Merciful, the Especially Merciful.",
    context: "The opening of the Quran and the beginning of recitation.",
  },
  {
    id: "2:255",
    surah: 2,
    surahName: "Al-Baqarah",
    ayah: 255,
    arabic: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ",
    translation: "Allah - there is no deity except Him, the Ever-Living, the Sustainer of existence.",
    snippet: "Allah - there is no deity except Him, the Ever-Living, the Sustainer of existence.",
    context: "Ayat al-Kursi, a verse of Allah's majesty and protection.",
  },
  {
    id: "2:286",
    surah: 2,
    surahName: "Al-Baqarah",
    ayah: 286,
    arabic: "لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا",
    translation: "Allah does not burden a soul beyond that it can bear.",
    snippet: "Allah does not burden a soul beyond that it can bear.",
    context: "A reminder of mercy, capacity, and trust during hardship.",
  },
  {
    id: "13:28",
    surah: 13,
    surahName: "Ar-Ra'd",
    ayah: 28,
    arabic: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
    translation: "Unquestionably, by the remembrance of Allah hearts are assured.",
    snippet: "Unquestionably, by the remembrance of Allah hearts are assured.",
    context: "Often turned to for peace, anxiety, and spiritual stillness.",
  },
  {
    id: "14:7",
    surah: 14,
    surahName: "Ibrahim",
    ayah: 7,
    arabic: "لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ",
    translation: "If you are grateful, I will surely increase you.",
    snippet: "If you are grateful, I will surely increase you.",
    context: "A verse about gratitude and increase.",
  },
  {
    id: "94:5",
    surah: 94,
    surahName: "Ash-Sharh",
    ayah: 5,
    arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
    translation: "For indeed, with hardship will be ease.",
    snippet: "For indeed, with hardship will be ease.",
    context: "A verse of hope and resilience.",
  },
  {
    id: "2:153",
    surah: 2,
    surahName: "Al-Baqarah",
    ayah: 153,
    arabic: "يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ",
    translation: "O you who have believed, seek help through patience and prayer.",
    snippet: "Seek help through patience and prayer.",
    context: "For prayer, patience, discipline, and carrying heavy days.",
  },
  {
    id: "3:139",
    surah: 3,
    surahName: "Ali 'Imran",
    ayah: 139,
    arabic: "وَلَا تَهِنُوا وَلَا تَحْزَنُوا",
    translation: "So do not weaken and do not grieve.",
    snippet: "So do not weaken and do not grieve.",
    context: "For sadness, grief, and rebuilding strength.",
  },
  {
    id: "25:74",
    surah: 25,
    surahName: "Al-Furqan",
    ayah: 74,
    arabic: "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ",
    translation: "Our Lord, grant us from among our spouses and offspring comfort to our eyes.",
    snippet: "Grant us from our spouses and offspring comfort to our eyes.",
    context: "For family, marriage, children, and home.",
  },
  {
    id: "39:53",
    surah: 39,
    surahName: "Az-Zumar",
    ayah: 53,
    arabic: "لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ",
    translation: "Do not despair of the mercy of Allah.",
    snippet: "Do not despair of the mercy of Allah.",
    context: "For forgiveness, guilt, shame, and returning to Allah.",
  },
];

const topicIndex: Record<string, string[]> = {
  anxiety: ["13:28", "2:286", "94:5"],
  gratitude: ["14:7", "1:1"],
  patience: ["2:153", "2:286", "94:5"],
  family: ["25:74", "2:286"],
  hope: ["94:5", "13:28"],
  guidance: ["1:1", "2:255"],
};

const intentIndex: { terms: string[]; verseIds: string[] }[] = [
  { terms: ["anxiety", "anxious", "panic", "worried", "worry", "stress", "stressed", "overthinking"], verseIds: ["13:28", "2:286", "94:5"] },
  { terms: ["sad", "sadness", "grief", "loss", "crying", "heartbroken", "depressed", "weak"], verseIds: ["3:139", "94:5", "13:28"] },
  { terms: ["forgive", "forgiveness", "sin", "sins", "guilt", "shame", "mercy", "repent"], verseIds: ["39:53", "1:1"] },
  { terms: ["family", "parents", "mother", "father", "marriage", "spouse", "children", "home"], verseIds: ["25:74", "2:286"] },
  { terms: ["prayer", "pray", "salah", "sabr", "patient", "patience", "discipline"], verseIds: ["2:153", "94:5"] },
  { terms: ["work", "job", "exam", "study", "tired", "hardship", "difficult", "strength"], verseIds: ["94:5", "2:286", "3:139"] },
  { terms: ["thank", "thanks", "grateful", "gratitude", "blessing", "blessings"], verseIds: ["14:7", "1:1"] },
  { terms: ["protect", "protection", "fear", "safe", "safety", "night"], verseIds: ["2:255", "13:28"] },
  { terms: ["guide", "guidance", "confused", "lost", "decision", "choice"], verseIds: ["1:1", "2:255", "13:28"] },
];

export const searchVerses = async (q: string): Promise<VerseSnippet[]> => {
  const query = q.trim().toLowerCase();
  if (!query) return verseBank;

  const verseMatch = query.match(/^(\d{1,3})\s*:\s*(\d{1,3})$/);
  if (verseMatch) {
    const id = `${Number(verseMatch[1])}:${Number(verseMatch[2])}`;
    return verseBank.filter((verse) => verse.id === id);
  }

  const topicIds = topicIndex[query];
  if (topicIds) {
    return verseBank.filter((verse) => topicIds.includes(verse.id));
  }

  const textMatches = verseBank.filter((verse) =>
    [verse.id, verse.surahName, verse.translation, verse.snippet, verse.context ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(query),
  );
  if (textMatches.length > 0) return textMatches;

  const words = query.split(/[^a-z0-9]+/).filter(Boolean);
  const intentIds = new Set<string>();
  for (const { terms, verseIds } of intentIndex) {
    if (terms.some((term) => words.includes(term) || query.includes(term))) {
      verseIds.forEach((id) => intentIds.add(id));
    }
  }
  if (intentIds.size > 0) {
    return verseBank.filter((verse) => intentIds.has(verse.id));
  }

  return verseBank.filter((verse) => ["13:28", "94:5", "2:286"].includes(verse.id));
};
export const getReflections = async (ayahId?: string): Promise<Reflection[]> => {
  const reflections = readStoredObject<{ items: Reflection[] }>(REFLECTIONS_KEY, { items: [] }).items;
  return ayahId ? reflections.filter((entry) => entry.ayahId === ayahId) : reflections;
};

export const saveReflectionEntry = async (ayahId: string, text: string): Promise<Reflection> => {
  const entry: Reflection = {
    id: crypto.randomUUID(),
    ayahId,
    text,
    createdAt: new Date().toISOString(),
  };
  const current = await getReflections();
  writeStoredObject(REFLECTIONS_KEY, { items: [entry, ...current] });
  return entry;
};

export const getUserStats = async () => {
  const log = readStoredObject<Record<string, string[]>>(READ_KEY, {});
  const entries = Object.entries(log).filter(([, ayahs]) => ayahs.length > 0);
  return {
    streak: computeStreak(log),
    longestStreak: computeLongestStreak(log),
    totalReads: entries.reduce((total, [, ayahs]) => total + ayahs.length, 0),
    lastReadDate: entries.map(([date]) => date).sort().at(-1) ?? null,
  };
};
export const getStreak = () => 1;
export const updateUserStreak = async (ayahId = "daily") => {
  const today = new Date().toISOString().slice(0, 10);
  const log = readStoredObject<Record<string, string[]>>(READ_KEY, {});
  log[today] = Array.from(new Set([...(log[today] || []), ayahId]));
  writeStoredObject(READ_KEY, log);
  return { streak: computeStreak(log), completedToday: true };
};
export const getDailyVerse = async () => ({ id: "1", surah: 94, surahName: "Ash-Sharh", ayah: 5, arabic: "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا", translation: "For indeed, with hardship [will be] ease.", snippet: "For indeed, with hardship [will be] ease." });
export const getJournalEntry = (ayahId: string) =>
  readStoredObject<Record<string, string>>(JOURNAL_KEY, {})[ayahId] ?? null;
export const saveJournalEntry = (ayahId: string, text: string) => {
  const journal = readStoredObject<Record<string, string>>(JOURNAL_KEY, {});
  journal[ayahId] = text;
  writeStoredObject(JOURNAL_KEY, journal);
  return text;
};
export const getRecitation = async (ayahId = "94:5", reciter = "Mishary Rashid Alafasy") => {
  const [surah = "94", ayah = "5"] = ayahId.includes(":") ? ayahId.split(":") : ["94", "5"];
  const fullSurahUrl = `https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/${Number(surah)}.mp3`;

  try {
    const response = await fetch(`/api/quran/audio/${Number(surah)}`);
    if (!response.ok) throw new Error("Quran.com chapter audio endpoint failed");
    const data = (await response.json()) as { url?: string };
    return data.url || fullSurahUrl;
  } catch {
    return fullSurahUrl;
  }
};

function computeStreak(log: Record<string, string[]>): number {
  let streak = 0;
  const date = new Date();
  while (true) {
    const key = date.toISOString().slice(0, 10);
    if (!log[key]?.length) return streak;
    streak += 1;
    date.setDate(date.getDate() - 1);
  }
}

function computeLongestStreak(log: Record<string, string[]>): number {
  const days = new Set(
    Object.entries(log)
      .filter(([, ayahs]) => ayahs.length > 0)
      .map(([date]) => date),
  );
  let longest = 0;
  for (const day of days) {
    let current = 0;
    const date = new Date(`${day}T00:00:00`);
    while (days.has(date.toISOString().slice(0, 10))) {
      current += 1;
      date.setDate(date.getDate() + 1);
    }
    longest = Math.max(longest, current);
  }
  return longest;
}
export interface VerseSnippet {
  id: string;
  surah: number;
  surahName: string;
  ayah: number;
  arabic: string;
  translation: string;
  snippet: string;
  context?: string;
}
export interface Ayah {
  id: string;
  surah: number;
  surahName: string;
  ayah: number;
  arabic: string;
  translation: string;
}
