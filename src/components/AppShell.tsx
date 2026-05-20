import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, createContext } from "react";
import { Home, Compass, Heart, Settings as SettingsIcon } from "lucide-react";

export const GlobalContext = createContext<any>(null);
import { AnimatePresence, motion } from "framer-motion";
import { Toaster } from "@/components/ui/sonner";
import { auth, getPreferences } from "@/services/quranApi";

const tabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/saved", label: "My Heart", icon: Heart },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
] as const;

const PUBLIC_PATHS = ["/welcome", "/auth", "/onboarding"];

export function AppShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [onboarded, setOnboarded] = useState(true);
  const [saveStatusVisible, setSaveStatusVisible] = useState(false);

  const [streakCount, setStreakCount] = useState(0);
  const [dailyProgress, setDailyProgress] = useState(0);
  const [readToday, setReadToday] = useState(false);

  useEffect(() => {
    let statusTimeout = 0;

    const sync = () => {
      setAuthed(!!auth.current());
      setOnboarded(!!getPreferences().onboarded);
    };

    const handleSaveSuccess = () => {
      setSaveStatusVisible(true);
      window.clearTimeout(statusTimeout);
      statusTimeout = window.setTimeout(() => setSaveStatusVisible(false), 3200);
    };

    sync();
    setReady(true);
    window.addEventListener("bayan:auth", sync);
    window.addEventListener("bayan:prefs", sync);
    window.addEventListener("storage", sync);
    window.addEventListener("bayan:save-success", handleSaveSuccess);

    return () => {
      window.removeEventListener("bayan:auth", sync);
      window.removeEventListener("bayan:prefs", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("bayan:save-success", handleSaveSuccess);
      window.clearTimeout(statusTimeout);
    };
  }, []);

  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (!ready) return;
    if (!authed && !isPublic) {
      navigate({ to: "/welcome" });
    } else if (authed && !onboarded && !isPublic) {
      navigate({ to: "/onboarding" });
    }
  }, [ready, authed, onboarded, isPublic, navigate]);


  if (isPublic) {
    return (
      <>
        <div className="bayan-mesh" aria-hidden />
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
        <Toaster position="top-center" />
      </>
    );
  }

  return (
    <div className="min-h-screen w-full pb-24">
      <div className="bayan-mesh" aria-hidden />

      <div
        className={`glass fixed left-1/2 top-5 z-30 -translate-x-1/2 rounded-full border border-white/15 bg-[var(--glass-bg)] px-4 py-2 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground shadow-soft transition-opacity duration-300 ${
          saveStatusVisible ? "opacity-100 animate-fade-in" : "opacity-0 pointer-events-none"
        }`}
      >
        Settings saved
      </div>

      <main className="mx-auto w-full max-w-4xl px-9 pt-6 md:px-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <GlobalContext.Provider value={{ streakCount, setStreakCount, dailyProgress, setDailyProgress, readToday, setReadToday }}>
              <Outlet />
            </GlobalContext.Provider>
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="fixed left-0 right-0 bottom-0 z-40 flex w-full justify-center px-4 pb-4">
        <div className="glass flex w-full max-w-4xl items-center justify-around rounded-[28px] border border-white/10 bg-[var(--nav-bg)] px-3 py-2 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.55)] backdrop-blur-20">
          {tabs.map(({ to, label, icon: Icon }) => {
            const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className="haptic flex flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[10px] transition-transform duration-150 active:scale-95"
              >
                <span className={`flex flex-col items-center gap-1 ${active ? "text-[#C5A059]" : "text-black dark:text-white"}`}>
                  <Icon size={18} strokeWidth={1.8} />
                  <span className="font-medium tracking-wide">{label}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <Toaster position="top-center" />
    </div>
  );
}
