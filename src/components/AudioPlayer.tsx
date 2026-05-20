import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Headphones, LoaderCircle, Pause } from "lucide-react";

type AudioPlayerProps = {
  surah?: number;
  ayah?: number;
  src?: string;
  title?: string;
  subtitle?: string;
};

export function AudioPlayer({ surah = 94, src, title = "Listen", subtitle }: AudioPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const fallbackSrc = useMemo(() => {
    return `https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/${surah}.mp3`;
  }, [surah]);

  const audioLabel = title.replace(/\s*[·-]\s*\d+$/, "");
  const reciterLabel = subtitle || "Mishary Rashid Alafasy";

  const playBayanAudioStream = () => {
    setShowInfo(true);
    window.setTimeout(() => setShowInfo(false), 2600);

    const win = window as any;
    if (win.bayanAudioInstance) {
      win.bayanAudioInstance.pause();
      if (playing) {
        setPlaying(false);
        return;
      }
    }

    const audio = new Audio(src && src.endsWith(".mp3") ? src : fallbackSrc);
    win.bayanAudioInstance = audio;
    setLoading(true);

    audio.addEventListener("ended", () => {
      setPlaying(false);
      setLoading(false);
    });
    audio.addEventListener("error", () => {
      if (audio.src !== fallbackSrc) {
        const fallbackAudio = new Audio(fallbackSrc);
        win.bayanAudioInstance = fallbackAudio;
        fallbackAudio.addEventListener("ended", () => setPlaying(false));
        fallbackAudio
          .play()
          .then(() => {
            setLoading(false);
            setPlaying(true);
          })
          .catch((error: unknown) => {
            setLoading(false);
            setPlaying(false);
            console.error("Unable to play full surah audio.", error);
          });
        return;
      }
      setLoading(false);
      setPlaying(false);
    });

    audio
      .play()
      .then(() => {
        setLoading(false);
        setPlaying(true);
      })
      .catch((error: unknown) => {
        setLoading(false);
        setPlaying(false);
        console.error("Unable to play full surah audio.", error);
      });
  };

  return (
    <div className="fixed bottom-28 right-5 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {showInfo && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className="w-fit max-w-[240px] rounded-2xl border border-gold/20 bg-background/95 px-4 py-3 text-right shadow-glass backdrop-blur-2xl"
          >
            <p className="text-xs font-semibold text-teal">
              {playing ? "Playing full surah" : "Full surah recitation"}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{audioLabel}</p>
            <p className="truncate text-[11px] text-muted-foreground">{reciterLabel}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={playBayanAudioStream}
        whileTap={{ scale: 0.94 }}
        className="bg-gradient-teal shadow-glass animate-gentle-float flex h-14 w-14 items-center justify-center rounded-full text-cream"
        aria-label={`Play full Surah ${audioLabel} by ${reciterLabel}`}
      >
        {loading ? (
          <LoaderCircle size={22} className="animate-spin" />
        ) : playing ? (
          <Pause size={22} fill="currentColor" />
        ) : (
          <Headphones size={22} strokeWidth={1.8} />
        )}
      </motion.button>
    </div>
  );
}
