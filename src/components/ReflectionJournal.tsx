import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Pencil, Check } from "lucide-react";
import { getJournalEntry, saveJournalEntry, getReflections, saveReflectionEntry, type Reflection } from "@/services/quranApi";

interface Props {
  ayahId: string;
}

export function ReflectionJournal({ ayahId }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [reflectionsLog, setReflectionsLog] = useState<Array<{
    id: string;
    text: string;
    date: string;
    day: string;
    time: string;
  }>>([]);

  const handleSave = () => {
    if (!text.trim()) return;
    const now = new Date();
    const newEntry = {
      id: Date.now().toString(),
      text: text.trim(),
      date: now.toLocaleDateString(undefined, { month: "long", day: "numeric" }),
      day: now.toLocaleDateString(undefined, { weekday: "long" }),
      time: now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    };
    setReflectionsLog((prev) => [newEntry, ...prev]);
    setText("");
    saveJournalEntry(ayahId, newEntry.text);
    saveReflectionEntry(ayahId, newEntry.text).catch(console.error);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass shadow-soft overflow-hidden rounded-3xl"
    >
      <button
        onClick={() => setOpen((o) => !o)}
        className="haptic flex w-full items-center justify-between px-5 py-4 text-left"
      >
        <span className="flex items-center gap-2.5">
          <span className="bg-gradient-gold flex h-8 w-8 items-center justify-center rounded-full text-teal">
            <Pencil size={14} />
          </span>
          <span>
            <p className="font-display text-base text-teal">Reflection journal</p>
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              Private to you
            </p>
          </span>
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }}>
          <ChevronDown size={16} className="text-teal/60" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-gold/15 px-5 pb-5 pt-4 space-y-5">
              <div className="flex flex-col gap-3">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Capture your heart's response…"
                  rows={5}
                  className="bayan-input min-h-[120px] resize-none leading-relaxed"
                />
                <div className="flex justify-end">
                  <button
                    onClick={handleSave}
                    className="haptic bg-gradient-gold rounded-full px-5 py-2 text-sm font-medium text-teal shadow-soft"
                  >
                    Save
                  </button>
                </div>
              </div>

              {reflectionsLog.length > 0 && (
                <div className="mt-6">
                  <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                    Historical Record
                  </p>
                  <div className="space-y-3">
                    {reflectionsLog.map((entry, idx) => (
                      <motion.div
                        key={entry.id}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="glass shadow-soft flex flex-col gap-2 rounded-2xl p-4 text-sm leading-relaxed"
                      >
                        <div className="flex items-center justify-between border-b border-gold/15 pb-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-teal">
                            {entry.day}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] text-muted-foreground">
                              {entry.date} · {entry.time}
                            </span>
                            <button
                              onClick={() => setText(entry.text)}
                              className="text-[10px] font-medium text-teal hover:underline uppercase tracking-widest"
                            >
                              Edit
                            </button>
                          </div>
                        </div>
                        <p className="text-foreground/90">{entry.text}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
