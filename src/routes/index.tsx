import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GlobalContext } from "@/components/AppShell";
import { AyahCard } from "@/components/AyahCard";
import { ProgressRing } from "@/components/ProgressRing";
import { StreakStrip } from "@/components/StreakStrip";
import { AudioPlayer } from "@/components/AudioPlayer";
import { ReflectionJournal } from "@/components/ReflectionJournal";
import { SegmentedControl } from "@/components/SegmentedControl";
import { CommunityPanel } from "@/components/Community";
import { computeStreak, getReadLog, type Ayah } from "@/lib/quran-api";
import { getDailyVerse, updateUserStreak, getPreferences, getRecitation, getUserStats } from "@/services/quranApi";
import { toast } from "sonner";

const fallbackDailyAyah: Ayah = {
  id: "94:5",
  surah: 94,
  surahName: "Ash-Sharh",
  ayah: 5,
  arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
  translation: "For indeed, with hardship will be ease.",
  tafsir:
    "This verse is a timeless reminder that ease accompanies every hardship, anchoring the heart in patience and trust.",
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Today — Bayan" },
      {
        name: "description",
        content: "Your daily ayah, reflection, streak, and recitation in one calm view.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const [ayah, setAyah] = useState<Ayah | null>(null);
  const [readLog, setReadLog] = useState<Record<string, string[]>>({});
  const [view, setView] = useState<"reflection" | "community">("reflection");
  const [reciter, setReciter] = useState("Mishary Rashid Alafasy");
  const [goal, setGoal] = useState(1);
  const [audioSrc, setAudioSrc] = useState<string | undefined>();

  const { streakCount, setStreakCount, dailyProgress, setDailyProgress, readToday, setReadToday } = useContext(GlobalContext);

  useEffect(() => {
    const handlePrefsChange = () => {
      const prefs = getPreferences();
      if (prefs.reciter) setReciter(prefs.reciter);
      if (prefs.dailyGoal) setGoal(prefs.dailyGoal);
    };
    window.addEventListener("bayan:prefs", handlePrefsChange);
    return () => window.removeEventListener("bayan:prefs", handlePrefsChange);
  }, []);

  useEffect(() => {
    getDailyVerse()
      .then(setAyah)
      .catch(() => {
        setAyah(fallbackDailyAyah);
        toast("Unable to load today's verse. Showing Ash-Sharh 94:5 instead.");
      });
  }, []);

  useEffect(() => {
    if (ayah) {
      getRecitation(ayah.id, reciter).then(setAudioSrc);
    }
  }, [ayah, reciter]);

  useEffect(() => {
    if (streakCount > 0 || readToday) return;
    getUserStats()
      .then((stats) => {
        setStreakCount(stats.streak);
      })
      .catch(() => {
        // Fallback to local streak
        const log = getReadLog();
        setReadLog(log);
        setStreakCount(computeStreak(log));
      });
  }, [streakCount, readToday, setStreakCount]);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const todayReads = readLog[today]?.length || 0;
    setDailyProgress(Math.min(todayReads / goal, 1));
  }, [readLog, goal, setDailyProgress]);

  const streak = streakCount > 0 ? streakCount : computeStreak(readLog);
  const todayReads = Math.round(dailyProgress * goal);
  const progress = dailyProgress;

  const handleMark = async () => {
    if (!ayah) return;
    const result = await updateUserStreak(ayah.id);
    const updatedLog = getReadLog();
    setReadLog(updatedLog);
    setStreakCount(result.streak);
    setReadToday(true);
    const dateKey = new Date().toISOString().slice(0, 10);
    const reads = updatedLog[dateKey]?.length || 0;
    setDailyProgress(Math.min(reads / goal, 1));
    toast.success(`Marked as read ✨`, {
      description:
        result.streak > 1 ? `${result.streak}-day streak — keep going.` : "Your streak begins today.",
    });
  };

  const greeting = greetingForNow();

  return (
    <div className="space-y-6">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <p suppressHydrationWarning className="text-[11px] uppercase tracking-[0.22em] text-gold">{greeting}</p>
          <h1 className="font-display text-3xl text-teal">Bayan</h1>
        </div>
        <ProgressRing
          value={progress}
          label={`${todayReads}/${goal}`}
          sub={todayReads >= goal ? "Complete" : "Today"}
        />
      </motion.header>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="font-display text-lg text-teal">Your week</h2>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <span className={`font-medium ${streak > 0 ? "animate-pulse text-orange-500" : "text-gold"}`}>
              {streak} 🔥
            </span> day streak
          </span>
        </div>
        <StreakStrip readLog={readLog} />
      </section>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="font-display text-lg text-teal">Verse of the day</h2>
          <span suppressHydrationWarning className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            {new Date().toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
            })}
          </span>
        </div>
        {ayah ? (
          <AyahCard ayah={ayah} variant="hero" showMarkRead={!readToday} onMarkRead={handleMark} />
        ) : (
          <div className="glass shadow-soft rounded-3xl p-6">
            <div className="bayan-skeleton mb-4 h-5 w-1/3" />
            <div className="bayan-skeleton mb-2 ml-auto h-7 w-3/4" />
            <div className="bayan-skeleton mb-2 ml-auto h-7 w-2/3" />
            <div className="bayan-skeleton mt-5 h-4 w-full" />
            <div className="bayan-skeleton mt-2 h-4 w-5/6" />
          </div>
        )}
      </section>

      <section className="space-y-3">
        <SegmentedControl
          value={view}
          onChange={(v) => setView(v as "reflection" | "community")}
          options={[
            { id: "reflection", label: "My Reflection" },
            { id: "community", label: "Community" },
          ]}
        />

        <AnimatePresence mode="wait">
          {view === "reflection" ? (
            <motion.div
              key="reflection"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
            >
              {ayah && <ReflectionJournal ayahId={ayah.id} />}
            </motion.div>
          ) : (
            <motion.div
              key="community"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="space-y-3"
            >
              <CommunityPanel />
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {ayah && (
        <AudioPlayer
          surah={ayah.surah}
          ayah={ayah.ayah}
          src={audioSrc}
          title={ayah.surahName}
          subtitle={reciter}
        />
      )}
    </div>
  );
}

type CommunityReply = {
  id: string;
  author: string;
  text: string;
  time: string;
};

type CommunityComment = {
  id: string;
  author: string;
  text: string;
  time: string;
  likes: number;
  liked: boolean;
  replies: CommunityReply[];
};


function greetingForNow() {
  const h = new Date().getHours();
  if (h < 5) return "Late night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 20) return "Good evening";
  return "Good night";
}
