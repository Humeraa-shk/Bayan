import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Bell,
  BookOpen,
  Languages,
  LogOut,
  Moon,
  Volume2,
  Sunrise,
  Sunset,
  Flame,
  Sparkles,
  ChevronRight,
  Plus,
  Minus,
} from "lucide-react";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import {
  auth,
  getNotifications,
  saveNotifications,
  getPreferences,
  savePreferences,
  type NotificationSettings,
  type UserPreferences,
} from "@/services/quranApi";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Bayan" },
      { name: "description", content: "Personalize your daily ritual, recitation, and reminders." },
    ],
  }),
  component: SettingsPage,
});

const NOTIF_ITEMS: {
  key: keyof NotificationSettings;
  icon: typeof Bell;
  label: string;
  desc: string;
}[] = [
  { key: "morningDhikr", icon: Sunrise, label: "Morning Dhikr", desc: "A gentle 6:30 AM nudge." },
  { key: "eveningReflection", icon: Sunset, label: "Evening Reflection", desc: "Wind down at sunset." },
  { key: "streakReminders", icon: Flame, label: "Streak Reminders", desc: "Don't break the chain." },
  { key: "newVerseAlerts", icon: Sparkles, label: "New Verse Alerts", desc: "Featured weekly verses." },
];

const RECITERS = [
  "Mishary Rashid Alafasy",
  "Abdul Rahman As-Sudais",
  "Saad Al-Ghamdi",
  "Maher Al-Muaiqly",
  "Hani Ar-Rifai",
];

const TRANSLATIONS = [
  "Saheeh International",
  "Yusuf Ali",
  "Pickthall",
  "Dr. Ghali",
];

const FOCUSES = ["Peace", "Patience", "Gratitude", "Strength", "Guidance"];

const THEMES = ["Light", "Dark", "System"];

function formatTime(time: string): string {
  const [hour, minute] = time.split(":");
  const h = parseInt(hour);
  const ampm = h >= 12 ? "PM" : "AM";
  const displayHour = h % 12 || 12;
  return `${displayHour}:${minute} ${ampm}`;
}

function parseTime(displayTime: string): string {
  const match = displayTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) return "08:00";
  let hour = parseInt(match[1]);
  const minute = match[2];
  const ampm = match[3].toUpperCase();
  if (ampm === "PM" && hour !== 12) hour += 12;
  if (ampm === "AM" && hour === 12) hour = 0;
  return `${hour.toString().padStart(2, "0")}:${minute}`;
}

function SettingsPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [notifs, setNotifs] = useState<NotificationSettings>(() => getNotifications());
  const [prefs, setPrefs] = useState<UserPreferences>(() => getPreferences());

  // Modal states
  const [goalDrawerOpen, setGoalDrawerOpen] = useState(false);
  const [reminderDialogOpen, setReminderDialogOpen] = useState(false);
  const [reciterDialogOpen, setReciterDialogOpen] = useState(false);
  const [translationDialogOpen, setTranslationDialogOpen] = useState(false);

  // Temp values for inputs
  const [tempGoal, setTempGoal] = useState(prefs.dailyGoal ?? 1);
  const [tempReminder, setTempReminder] = useState(prefs.dailyReminder ?? "08:00");

  useEffect(() => {
    setName(auth.current()?.name ?? "");
    setNotifs(getNotifications());
    setPrefs(getPreferences());
  }, []);

  const toggle = (key: keyof NotificationSettings) => {
    const next = { ...notifs, [key]: !notifs[key] };
    setNotifs(next);
    saveNotifications(next);
  };

  const updatePrefs = (updates: Partial<UserPreferences>) => {
    const next = savePreferences(updates);
    setPrefs(next);
    // Dispatch event for progress ring update
    window.dispatchEvent(new Event("bayan:prefs"));
  };

  const handleGoalChange = (newGoal: number) => {
    setTempGoal(newGoal);
  };

  const saveGoal = () => {
    updatePrefs({ dailyGoal: tempGoal });
    setGoalDrawerOpen(false);
    toast.success("Daily goal updated");
  };

  const handleReminderChange = (time: string) => {
    const formatted = formatTime(time);
    updatePrefs({ dailyReminder: formatted });
    setReminderDialogOpen(false);
    toast.success("Reminder time updated");
  };

  const handleFocusChange = (focus: string) => {
    updatePrefs({ intent: focus as UserPreferences["intent"] });
    toast.success("Focus updated");
  };

  const handleReciterChange = (reciter: string) => {
    updatePrefs({ reciter });
    setReciterDialogOpen(false);
    toast.success("Reciter updated");
  };

  const handleTranslationChange = (translation: string) => {
    updatePrefs({ translation });
    setTranslationDialogOpen(false);
    toast.success("Translation updated");
  };

  const cycleTheme = () => {
    const current = prefs.theme ?? "System";
    const nextIndex = (THEMES.indexOf(current) + 1) % THEMES.length;
    const nextTheme = THEMES[nextIndex] as UserPreferences["theme"];
    updatePrefs({ theme: nextTheme });
    applyTheme(nextTheme);
    toast.success(`Theme set to ${nextTheme}`);
  };

  const applyTheme = (theme: UserPreferences["theme"]) => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      if (theme === "Dark") {
        root.classList.add("dark");
      } else if (theme === "Light") {
        root.classList.remove("dark");
      } else {
        // System
        if (mediaQuery.matches) {
          root.classList.add("dark");
        } else {
          root.classList.remove("dark");
        }
      }
    };
    update();
    if (theme === "System") {
      mediaQuery.addEventListener("change", update);
      return () => mediaQuery.removeEventListener("change", update);
    }
  };

  useEffect(() => {
    const cleanup = applyTheme(prefs.theme ?? "System");
    return cleanup;
  }, [prefs.theme]);

  const handleSignOut = () => {
    auth.signOut();
    toast("Signed out", { description: "We'll keep your seat warm." });
    navigate({ to: "/welcome" });
  };

  return (
    <div className="space-y-6">
      <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Personalize</p>
        <h1 className="font-display text-3xl text-teal">Settings</h1>
        {name && (
          <p className="mt-1 text-sm text-muted-foreground">
            Signed in as <span className="font-medium text-teal">{name}</span>
          </p>
        )}
      </motion.header>

      {/* Notification Center */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-2"
      >
        <h2 className="px-1 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Notifications
        </h2>
        <div className="glass shadow-soft divide-y divide-gold/10 overflow-hidden rounded-2xl">
          {NOTIF_ITEMS.map(({ key, icon: Icon, label, desc }) => (
            <div
              key={key}
              className="flex items-center justify-between gap-3 px-4 py-3.5"
            >
              <span className="flex items-center gap-3">
                <span className="bg-gradient-gold flex h-9 w-9 items-center justify-center rounded-xl text-teal">
                  <Icon size={15} />
                </span>
                <span>
                  <p className="text-sm font-medium text-teal">{label}</p>
                  <p className="text-[11px] text-muted-foreground">{desc}</p>
                </span>
              </span>
              <IOSToggle on={notifs[key]} onChange={() => toggle(key)} />
            </div>
          ))}
        </div>
      </motion.section>

      {/* Ritual */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="space-y-2"
      >
        <h2 className="px-1 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Ritual
        </h2>
        <div className="glass shadow-soft divide-y divide-gold/10 overflow-hidden rounded-2xl">
          <Drawer open={goalDrawerOpen} onOpenChange={setGoalDrawerOpen}>
            <DrawerTrigger asChild>
              <Row
                icon={BookOpen}
                label="Daily goal"
                value={`${prefs.dailyGoal ?? 1} ayah${(prefs.dailyGoal ?? 1) === 1 ? "" : "s"}`}
                onClick={() => {
                  setTempGoal(prefs.dailyGoal ?? 1);
                  setGoalDrawerOpen(true);
                }}
              />
            </DrawerTrigger>
            <DrawerContent className="glass border-gold/20 backdrop-blur-3xl">
              <DrawerHeader>
                <DrawerTitle>Set Daily Goal</DrawerTitle>
              </DrawerHeader>
              <div className="px-4 pb-4">
                <div className="flex items-center justify-center gap-4 py-8">
                  <button
                    onClick={() => handleGoalChange(Math.max(1, tempGoal - 1))}
                    className="haptic flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-teal"
                  >
                    <Minus size={20} />
                  </button>
                  <input
                    type="number"
                    value={tempGoal}
                    onChange={(e) => handleGoalChange(Math.max(1, parseInt(e.target.value) || 1))}
                    className="bayan-input w-24 text-center text-2xl font-semibold bg-transparent border-none"
                    min={1}
                  />
                  <button
                    onClick={() => handleGoalChange(tempGoal + 1)}
                    className="haptic flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-teal"
                  >
                    <Plus size={20} />
                  </button>
                </div>
                <button
                  onClick={saveGoal}
                  className="haptic w-full h-12 bg-gradient-gold text-[#050708] rounded-xl font-medium"
                >
                  Save Goal
                </button>
              </div>
            </DrawerContent>
          </Drawer>

          <Drawer open={reminderDialogOpen} onOpenChange={setReminderDialogOpen}>
            <DrawerTrigger asChild>
              <Row
                icon={Bell}
                label="Daily reminder"
                value={prefs.dailyReminder ?? "08:00 AM"}
                onClick={() => setReminderDialogOpen(true)}
              />
            </DrawerTrigger>
            <DrawerContent className="glass border-gold/20 backdrop-blur-3xl">
              <DrawerHeader>
                <DrawerTitle>Set Reminder Time</DrawerTitle>
              </DrawerHeader>
              <div className="px-4 pb-4">
                <input
                  type="time"
                  defaultValue={prefs.dailyReminder ? parseTime(prefs.dailyReminder) : "08:00"}
                  onChange={(e) => setTempReminder(e.target.value)}
                  className="bayan-input w-full h-12 px-3"
                />
                <button
                  onClick={() => handleReminderChange(tempReminder)}
                  className="haptic w-full h-12 mt-4 bg-gradient-gold text-[#050708] rounded-xl font-medium"
                >
                  Save Time
                </button>
              </div>
            </DrawerContent>
          </Drawer>

          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-teal">
                <Sparkles size={15} />
              </span>
              <span className="text-sm font-medium text-teal">Focus</span>
            </span>
            <Select value={prefs.intent ?? "Peace"} onValueChange={handleFocusChange}>
              <SelectTrigger className="w-32 border-none bg-transparent text-xs text-muted-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="glass border-gold/20 backdrop-blur-3xl">
                {FOCUSES.map((focus) => (
                  <SelectItem key={focus} value={focus}>
                    {focus}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </motion.section>

      {/* Recitation */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-2"
      >
        <h2 className="px-1 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Recitation
        </h2>
        <div className="glass shadow-soft divide-y divide-gold/10 overflow-hidden rounded-2xl">
          <Drawer open={reciterDialogOpen} onOpenChange={setReciterDialogOpen}>
            <DrawerTrigger asChild>
              <Row
                icon={Volume2}
                label="Reciter"
                value={prefs.reciter ?? "Mishary Rashid Alafasy"}
                onClick={() => setReciterDialogOpen(true)}
              />
            </DrawerTrigger>
            <DrawerContent className="glass border-gold/20 backdrop-blur-3xl max-w-md">
              <DrawerHeader>
                <DrawerTitle>Select Reciter</DrawerTitle>
              </DrawerHeader>
              <Command className="rounded-lg border-none">
                <CommandInput placeholder="Search reciters..." />
                <CommandList>
                  <CommandEmpty>No reciter found.</CommandEmpty>
                  <CommandGroup>
                    {RECITERS.map((reciter) => (
                      <CommandItem
                        key={reciter}
                        value={reciter}
                        onSelect={() => handleReciterChange(reciter)}
                      >
                        {reciter}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </DrawerContent>
          </Drawer>

          <Drawer open={translationDialogOpen} onOpenChange={setTranslationDialogOpen}>
            <DrawerTrigger asChild>
              <Row
                icon={Languages}
                label="Translation"
                value={prefs.translation ?? "Saheeh International"}
                onClick={() => setTranslationDialogOpen(true)}
              />
            </DrawerTrigger>
            <DrawerContent className="glass border-gold/20 backdrop-blur-3xl max-w-md">
              <DrawerHeader>
                <DrawerTitle>Select Translation</DrawerTitle>
              </DrawerHeader>
              <Command className="rounded-lg border-none">
                <CommandInput placeholder="Search translations..." />
                <CommandList>
                  <CommandEmpty>No translation found.</CommandEmpty>
                  <CommandGroup>
                    {TRANSLATIONS.map((translation) => (
                      <CommandItem
                        key={translation}
                        value={translation}
                        onSelect={() => handleTranslationChange(translation)}
                      >
                        {translation}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </DrawerContent>
          </Drawer>

          <Row
            icon={Moon}
            label="Theme"
            value={prefs.theme ?? "System"}
            onClick={cycleTheme}
          />
        </div>
      </motion.section>

      <button
        onClick={handleSignOut}
        className="haptic glass shadow-soft flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium text-teal transition hover:text-destructive"
      >
        <LogOut size={15} /> Sign out
      </button>

      <p className="pt-2 text-center text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        Bayan · v1.0
      </p>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  value,
  onClick,
}: {
  icon: typeof Bell;
  label: string;
  value: string;
  onClick?: () => void;
}) {
  const [ripple, setRipple] = useState<{ left: number; top: number } | null>(null);

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setRipple({
      left: event.clientX - rect.left,
      top: event.clientY - rect.top,
    });
    window.setTimeout(() => setRipple(null), 450);
  };

  return (
    <button
      onClick={onClick}
      onPointerDown={handlePointerDown}
      className="haptic relative overflow-hidden flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-accent/20"
    >
      {ripple && (
        <span
          className="ripple"
          style={{ left: ripple.left, top: ripple.top }}
        />
      )}
      <span className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-teal">
          <Icon size={15} />
        </span>
        <span className="text-sm font-medium text-teal">{label}</span>
      </span>
      <span className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">{value}</span>
        {onClick && <ChevronRight size={14} className="text-muted-foreground" />}
      </span>
    </button>
  );
}

function IOSToggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      role="switch"
      aria-checked={on}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
        on ? "bg-gradient-teal" : "bg-teal/15"
      }`}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 600, damping: 32 }}
        className={`absolute top-0.5 h-6 w-6 rounded-full bg-cream shadow-soft ${
          on ? "right-0.5" : "left-0.5"
        }`}
      />
    </button>
  );
}
