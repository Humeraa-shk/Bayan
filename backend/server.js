import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

const MONGO_URI = process.env.DATABASE_URL || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bayan";

mongoose.set("strictQuery", false);
mongoose.connect(MONGO_URI).then(() => {
  console.log("Connected to MongoDB");
}).catch((error) => {
  console.warn("MongoDB connection failed:", error.message);
});

const userSyncSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  dailyGoal: Number,
  reciter: String,
  translation: String,
  dailyReminder: String,
  theme: String,
  intent: String,
  notifications: {
    morningDhikr: Boolean,
    eveningReflection: Boolean,
    streakReminders: Boolean,
    newVerseAlerts: Boolean,
  },
  updatedAt: Date,
}, { timestamps: true });

const journalSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  ayahId: { type: String, required: true },
  date: { type: String, required: true },
  text: String,
  updatedAt: Date,
}, { timestamps: true });

const postSchema = new mongoose.Schema({
  postId: { type: String, required: true, unique: true },
  likes: { type: Number, default: 0 },
  comments: [
    {
      commentId: String,
      author: String,
      text: String,
      time: String,
      likes: Number,
      replies: [
        {
          replyId: String,
          author: String,
          text: String,
          time: String,
        },
      ],
    },
  ],
}, { timestamps: true });

const UserSync = mongoose.model("UserSync", userSyncSchema);
const JournalEntry = mongoose.model("JournalEntry", journalSchema);
const Post = mongoose.model("Post", postSchema);

const dailyCache = {
  verse: null,
  timestamp: 0,
};
const CACHE_TTL = 1000 * 60 * 15;
const QURAN_AUDIO_BASE = "https://audio.qurancdn.com";
const QURAN_AUDIO_FALLBACK_BASE = "https://verses.quran.com";
const DEFAULT_RECITATION_ID = process.env.QURAN_RECITATION_ID || "7";
const DEFAULT_CHAPTER_RECITER_ID = process.env.QURAN_CHAPTER_RECITER_ID || "7";
const FALLBACK_VERSE = {
  id: "94:5",
  surah: 94,
  ayah: 5,
  surahName: "Ash-Sharh",
  arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
  translation: "For indeed, with hardship will be ease.",
  tafsir: "This verse is a timeless reminder that ease accompanies every hardship, anchoring the heart in patience and trust.",
};

function quranCdnVersePath(surah, ayah) {
  return `Alafasy/mp3/${String(surah).padStart(3, "0")}${String(ayah).padStart(3, "0")}.mp3`;
}

function quranChapterFallbackUrl(surah) {
  return `https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/${surah}.mp3`;
}

function normalizeQuranAudioUrl(url) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${QURAN_AUDIO_BASE}/${url.replace(/^\/+/, "")}`;
}

async function fetchVerseAudioUrl(surah, ayah) {
  const fallbackPath = quranCdnVersePath(surah, ayah);
  const fallbackUrl = `${QURAN_AUDIO_BASE}/${fallbackPath}`;
  const backupUrl = `${QURAN_AUDIO_FALLBACK_BASE}/${fallbackPath}`;

  try {
    const verseKey = `${surah}:${ayah}`;
    const url = new URL(`https://api.quran.com/api/v4/recitations/${DEFAULT_RECITATION_ID}/by_ayah/${verseKey}`);
    url.searchParams.set("fields", "url,verse_key");

    const response = await fetch(url);
    if (!response.ok) throw new Error(`Quran.com audio lookup failed: ${response.status}`);
    const data = await response.json();
    const audioFile = data?.audio_files?.find((file) => file.verse_key === verseKey) || data?.audio_files?.[0];
    const audioUrl = normalizeQuranAudioUrl(audioFile?.url);

    return {
      url: audioUrl || fallbackUrl,
      fallbackUrl: backupUrl,
      source: audioUrl ? "quran.com" : "quran-cdn-fallback",
    };
  } catch (error) {
    console.warn("Quran.com audio proxy failed, using Quran CDN fallback.", error.message);
    return { url: fallbackUrl, fallbackUrl: backupUrl, source: "quran-cdn-fallback" };
  }
}

async function fetchChapterAudioUrl(surah) {
  const fallbackUrl = quranChapterFallbackUrl(surah);

  try {
    const response = await fetch(
      `https://api.quran.com/api/v4/chapter_recitations/${DEFAULT_CHAPTER_RECITER_ID}/${surah}`,
    );
    if (!response.ok) throw new Error(`Quran.com chapter audio lookup failed: ${response.status}`);

    const data = await response.json();
    const audioUrl = data?.audio_file?.audio_url;

    return {
      url: audioUrl || fallbackUrl,
      fallbackUrl,
      source: audioUrl ? "quran.com" : "quran-audio-fallback",
    };
  } catch (error) {
    console.warn("Quran.com chapter audio proxy failed, using full-surah fallback.", error.message);
    return { url: fallbackUrl, fallbackUrl, source: "quran-audio-fallback" };
  }
}

async function fetchDailyVerse() {
  if (dailyCache.verse && Date.now() - dailyCache.timestamp < CACHE_TTL) {
    return dailyCache.verse;
  }

  try {
    const response = await fetch("https://api.quran.com/api/v4/verses/by_key/94:5?language=en&translations=131");
    if (!response.ok) throw new Error("Failed to fetch remote verse");
    const data = await response.json();
    const verse = data?.verse;
    if (!verse) throw new Error("Unexpected verse payload");

    const mapped = {
      id: verse.verse_key,
      surah: parseInt(verse.verse_key.split(":")[0], 10),
      ayah: parseInt(verse.verse_key.split(":")[1], 10),
      surahName: verse.chapter_name_arabic || "Ash-Sharh",
      arabic: verse.text_uthmani || FALLBACK_VERSE.arabic,
      translation: verse.translations?.[0]?.text || FALLBACK_VERSE.translation,
      tafsir: FALLBACK_VERSE.tafsir,
    };

    dailyCache.verse = mapped;
    dailyCache.timestamp = Date.now();
    return mapped;
  } catch (error) {
    console.warn("Verse proxy failed, using fallback.", error.message);
    return FALLBACK_VERSE;
  }
}

app.post("/api/user/sync", async (req, res) => {
  const {
    userId = "anonymous",
    dailyGoal,
    reciter,
    translation,
    dailyReminder,
    theme,
    intent,
    notifications,
  } = req.body;

  const record = await UserSync.findOneAndUpdate(
    { userId },
    {
      dailyGoal,
      reciter,
      translation,
      dailyReminder,
      theme,
      intent,
      notifications,
      updatedAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  res.json(record);
});

app.post("/api/journal", async (req, res) => {
  const { userId = "anonymous", ayahId, date, text, updatedAt } = req.body;
  if (!ayahId || !date || !text) {
    return res.status(400).json({ error: "Missing required journal payload" });
  }

  const entry = await JournalEntry.findOneAndUpdate(
    { userId, ayahId, date },
    { text, updatedAt: updatedAt ? new Date(updatedAt) : new Date() },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  res.json(entry);
});

app.get("/api/quran/daily", async (_req, res) => {
  const verse = await fetchDailyVerse();
  res.json(verse);
});

app.get("/api/quran/audio/:surah/:ayah", async (req, res) => {
  const surah = Number.parseInt(req.params.surah, 10);
  const ayah = Number.parseInt(req.params.ayah, 10);

  if (!Number.isInteger(surah) || !Number.isInteger(ayah) || surah < 1 || surah > 114 || ayah < 1) {
    return res.status(400).json({ error: "Invalid surah or ayah number" });
  }

  const audio = await fetchVerseAudioUrl(surah, ayah);
  res.json(audio);
});

app.get("/api/quran/audio/:surah", async (req, res) => {
  const surah = Number.parseInt(req.params.surah, 10);

  if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
    return res.status(400).json({ error: "Invalid surah number" });
  }

  const audio = await fetchChapterAudioUrl(surah);
  res.json(audio);
});

app.patch("/api/posts/:id/like", async (req, res) => {
  const postId = req.params.id;
  const post = await Post.findOneAndUpdate(
    { postId },
    { $inc: { likes: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  res.json(post);
});

app.post("/api/posts/:postId/comments/:commentId/reply", async (req, res) => {
  const { postId, commentId } = req.params;
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ error: "Reply text is required" });
  }

  const post = await Post.findOne({ postId });
  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  const comment = post.comments.find((comment) => comment.commentId === commentId);
  if (!comment) {
    return res.status(404).json({ error: "Comment not found" });
  }

  comment.replies.push({ replyId: `${commentId}-${Date.now()}`, author: "You", text, time: "now" });
  await post.save();

  res.json(comment);
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Bayan backend listening on http://localhost:${port}`);
});
