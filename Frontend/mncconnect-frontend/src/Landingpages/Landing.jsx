import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  BellRing,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  DollarSign,
  GraduationCap,
  Menu,
  Play,
  Rocket,
  Search,
  Sparkles,
  Star,
  Target,
  Users,
  Video,
  WalletCards,
  X,
  Zap,
} from "lucide-react";
import Auth from "../Authpage/Auth";
import { useNavigate } from "react-router-dom";
import StoryScroll from "../FresherDashboard/Component/StoryScroll"; // path unga folder-ku match pannunga

/* ==========================================================
   WHAT WAS FIXED (lag + bugs)
   1. The old Landing kept ALL timers (hero role, persona, mentor carousel,
      notification) in ONE component, so every 3-6s the whole page, including
      the big StoryScroll SVG, re-rendered. Now each section owns its own state
      and is React.memo'd, so a tick only re-renders that one section.
   2. StoryScroll is memoised and gets stable callbacks (useCallback).
   3. Mentor carousel: setPointerCapture on pointerdown made the Book/View
      buttons unclickable with a mouse. Capture now starts only after a real drag.
   4. Logo link used #top (below the story). It now scrolls to the real top.
   5. Escape handling is split per section; no global re-render.
   ========================================================== */

/* ==========================================================
   DATA
   ========================================================== */
const mentors = [
  {
    name: "Ananya",
    role: "SDE II",
    company: "Zoho",
    rating: "4.9",
    sessions: "184",
    earned: "",
    expertise: "Backend • Java • System Design",
    image:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=500&q=80",
    gradient: "from-indigo-500 to-violet-500",
  },
  {
    name: "Arun",
    role: "SDE II",
    company: "Zoho",
    rating: "4.9",
    sessions: "184",
    earned: "",
    expertise: "Backend • Java • System Design",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=80",
    gradient: "from-sky-500 to-indigo-500",
  },
  {
    name: "Rahul",
    role: "Tech Lead",
    company: "TCS",
    rating: "4.9",
    sessions: "231",
    earned: "",
    expertise: "Interview Prep • Projects • Career",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=500&q=80",
    gradient: "from-emerald-500 to-teal-500",
  },
  {
    name: "Meera",
    role: "Software Engineer",
    company: "Amazon",
    rating: "5.0",
    sessions: "127",
    earned: "",
    expertise: "DSA • Mock Interviews • Resume",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&q=80",
    gradient: "from-violet-500 to-fuchsia-500",
  },
  {
    name: "Arjun",
    role: "Senior Engineer",
    company: "Google",
    rating: "4.9",
    sessions: "302",
    earned: "",
    expertise: "Frontend • React • Hiring Insights",
    image:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&q=80",
    gradient: "from-blue-500 to-indigo-500",
  },
];

const companies = ["ZOHO", "TCS", "WIPRO", "INFOSYS", "META", "AMAZON"];

const DEMO_VIDEO_URL =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

const CANDIDATE_IMAGE =
  "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=700&q=80";

const heroRoles = [
  { key: "backend", label: "Backend", mentor: 0, match: 96 },
  { key: "frontend", label: "Frontend", mentor: 4, match: 94 },
  { key: "dsa", label: "DSA & Interviews", mentor: 3, match: 97 },
  { key: "career", label: "Career & Projects", mentor: 2, match: 92 },
];

const notifications = [
  "Ananya accepted your session request",
  "Session booked for tomorrow, 7:00 PM",
  "New referral tip unlocked",
  "Mock interview feedback is ready",
];

const features = [
  {
    icon: Video,
    number: "01",
    label: "REAL MNC CONNECTION",
    title: "1:1 Video With Working Professionals",
    text: "Connect directly with professionals who are currently working in the industry. Choose a MNC Employee based on your target company, role, skills and experience.",
    accent: "indigo",
  },
  {
    icon: Target,
    number: "02",
    label: "ROLE-SPECIFIC GUIDANCE",
    title: "Prepare For The Role You Want",
    text: "Learn how the role actually works, what interviewers expect, how to prepare, which projects matter and how to present yourself with confidence.",
    accent: "violet",
  },
  {
    icon: Rocket,
    number: "03",
    label: "OPPORTUNITIES",
    title: "Internships, Jobs & Referral Guidance",
    text: "Ask questions, stay connected and discover relevant internships, job openings and potential referral opportunities shared by MNC Employees.",
    accent: "emerald",
  },
];

const steps = [
  {
    n: "01",
    icon: Search,
    title: "FIND",
    text: "Select your target role and discover working professionals who match your company, skills and career goals.",
  },
  {
    n: "02",
    icon: CalendarDays,
    title: "BOOK",
    text: "Choose a convenient slot and book a focused 1:1 video session with your selected MNC Employee.",
  },
  {
    n: "03",
    icon: Video,
    title: "CONNECT",
    text: "Meet your MNC Employee on video. Ask doubts, understand the role and learn how the industry really works.",
  },
  {
    n: "04",
    icon: Target,
    title: "PREPARE",
    text: "Get interview strategies, mock interview feedback, project guidance and practical next steps.",
  },
  {
    n: "05",
    icon: Rocket,
    title: "DISCOVER",
    text: "Stay connected for relevant internships, job openings, updates and potential referral opportunities.",
  },
];

/* ==========================================================
   HELPERS / HOOKS
   ========================================================== */

/* One shared observer for every Reveal on the page */
let sharedIO = null;
const ioCallbacks = new WeakMap();

function observeOnce(el, callback) {
  if (typeof IntersectionObserver === "undefined") {
    callback();
    return () => {};
  }

  if (!sharedIO) {
    sharedIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const fn = ioCallbacks.get(entry.target);
          if (fn) fn();
          ioCallbacks.delete(entry.target);
          sharedIO.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
  }

  ioCallbacks.set(el, callback);
  sharedIO.observe(el);

  return () => {
    ioCallbacks.delete(el);
    sharedIO && sharedIO.unobserve(el);
  };
}

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia(query).matches
      : false,
  );

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(query);
    const handler = (e) => setMatches(e.matches);
    setMatches(mq.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, [query]);

  return matches;
}

function useInView(ref, { threshold = 0.15 } = {}) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold]);

  return inView;
}

function useCountUp(target, active, duration = 1600) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const start = performance.now();

    const tick = (time) => {
      const p = Math.min((time - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active, duration]);

  return value;
}

/* Auto-cycling index. Runs only while `enabled` (section on screen).
   A manual pick pauses auto-cycling for 10s so the user is never fought. */
function useCycle(count, ms, enabled) {
  const [index, setIndex] = useState(0);
  const pausedUntil = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      if (Date.now() < pausedUntil.current) return;
      setIndex((v) => (v + 1) % count);
    }, ms);
    return () => window.clearInterval(timer);
  }, [count, ms, enabled]);

  const set = useCallback((value) => {
    pausedUntil.current = Date.now() + 10000;
    setIndex(value);
  }, []);
  const pause = useCallback((duration = 6000) => {
    pausedUntil.current = Date.now() + duration;
  }, []);

  return [index, set, pause];
}

/* ==========================================================
   MAIN PAGE  (only owns: navbar, scroll progress, auth modal)
   ========================================================== */
export default function Landing() {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const progressRef = useRef(null);

  const openAuth = useCallback(() => {
    setMenuOpen(false);
    setShowAuthModal(true);
  }, []);

  const goRegister = useCallback(
    () => navigate("/mentor/register"),
    [navigate],
  );

  /* ---------- scroll progress + navbar state ---------- */
  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;

      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${progress})`;
      }

      const isScrolled = window.scrollY > 12;
      setScrolled((prev) => (prev === isScrolled ? prev : isScrolled));
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  /* ---------- auth modal scroll lock ---------- */
  useEffect(() => {
    if (!showAuthModal) return;

    const scrollY = window.scrollY;
    const body = document.body;
    const html = document.documentElement;
    const scrollbarWidth = window.innerWidth - html.clientWidth;

    const prev = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
      paddingRight: body.style.paddingRight,
    };

    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;

    return () => {
      body.style.overflow = prev.overflow;
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.width = prev.width;
      body.style.paddingRight = prev.paddingRight;
      window.scrollTo({ top: scrollY, left: 0, behavior: "auto" });
    };
  }, [showAuthModal]);

  /* ---------- Escape closes auth modal / menu ---------- */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setShowAuthModal(false);
      setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const closeAuth = useCallback(() => setShowAuthModal(false), []);

  const scrollToTop = (e) => {
    e.preventDefault();
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ========================================================== */
  return (
    <div className="landing-root min-h-screen overflow-x-clip bg-white text-slate-900">
      <style>{LANDING_CSS}</style>

      {/* Scroll progress */}
      <div
        ref={progressRef}
        className="fixed left-0 top-0 z-[70] h-[3px] w-full origin-left bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500"
        style={{ transform: "scaleX(0)" }}
        aria-hidden="true"
      />

      {/* Static background (no blur, no animation) */}
      <div className="pointer-events-none fixed inset-0 z-0 bg-white" />
      <div className="pointer-events-none fixed inset-0 z-0 cyber-grid opacity-50" />

      {/* ===================== NAVBAR ===================== */}
      <nav
        className={`fixed left-0 right-0 top-0 z-50 border-b transition-colors duration-300 ${
          scrolled
            ? "border-slate-200 bg-white shadow-[0_6px_20px_rgba(15,23,42,.05)]"
            : "border-transparent bg-white/90"
        }`}
      >
        <div
          className={`mx-auto flex max-w-[1500px] items-center justify-between px-5 transition-[height] duration-300 sm:px-8 lg:px-12 ${
            scrolled ? "h-16" : "h-20"
          }`}
        >
          <a
            href="#story"
            onClick={scrollToTop}
            className="flex items-center gap-3"
          >
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-violet-50 shadow-sm">
              <div className="absolute inset-1 rounded-lg border border-indigo-200/60" />
              <span className="relative font-black text-indigo-600">M</span>
            </div>

            <div>
              <div className="text-sm font-black tracking-[.26em]">
                MNC <span className="text-indigo-600">CONNECTS</span>
              </div>
              <div className="font-mono text-[7px] tracking-[.28em] text-slate-600">
                CONNECTING FRESHER TO EMPLOYEE
              </div>
            </div>
          </a>

          <div className="hidden items-center gap-8 lg:flex">
            {[
              ["MNC Connect", "section-0"],
              ["How It Works", "section-3"],
              ["For Freshers", "section-2"],
              ["For Professionals", "section-4"],
            ].map(([item, id]) => (
              <a
                key={item}
                href={`#${id}`}
                className="nav-link text-sm font-medium text-slate-700"
              >
                {item}
              </a>
            ))}
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <button
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600"
              onClick={openAuth}
            >
              Log in
            </button>

            <button
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition-colors hover:bg-indigo-600"
              onClick={openAuth}
            >
              Get Started
            </button>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="ml-auto rounded-xl border border-slate-200 bg-white p-2.5 md:hidden"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {menuOpen && (
          <div className="menu-drop border-t border-slate-200 bg-white px-6 py-6 md:hidden">
            <div className="flex flex-col gap-5 text-sm font-semibold text-slate-600">
              <a href="#section-0" onClick={() => setMenuOpen(false)}>
                MNC Connect
              </a>
              <a href="#section-3" onClick={() => setMenuOpen(false)}>
                How It Works
              </a>
              <a href="#section-2" onClick={() => setMenuOpen(false)}>
                For Freshers
              </a>
              <a href="#section-4" onClick={() => setMenuOpen(false)}>
                For Professionals
              </a>

              <div className="flex gap-3 border-t border-slate-100 pt-5">
                <button
                  className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700"
                  onClick={openAuth}
                >
                  Log in
                </button>
                <button
                  className="flex-1 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white"
                  onClick={openAuth}
                >
                  Get Started
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* ===================== STORY + HERO ===================== */}
      <HeroSection openAuth={openAuth} goRegister={goRegister} />

      {/* ===================== COMPANY MARQUEE ===================== */}
      <MarqueeStrip />

      <StoryScroll onFind={openAuth} onEarn={goRegister} />
      {/* ===================== PERSONA ===================== */}
      <PersonaSection openAuth={openAuth} goRegister={goRegister} />

      {/* ===================== FEATURES ===================== */}
      <FeaturesSection />

      {/* ===================== MENTOR CAROUSEL ===================== */}
      <MentorCarousel openAuth={openAuth} paused={showAuthModal} />

      {/* ===================== HOW IT WORKS ===================== */}
      <HowItWorks />

      {/* Professionals anchor */}
      <div
        id="section-4"
        className="relative z-10 h-0 scroll-mt-24"
        aria-hidden="true"
      />

      {/* ===================== FINAL CTA ===================== */}
      <FinalCta openAuth={openAuth} goRegister={goRegister} />

      {/* ===================== FOOTER ===================== */}
      <footer className="relative z-10 border-t border-slate-200 bg-slate-50 px-5 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-7 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-sm font-black tracking-[.28em]">
              MNC<span className="text-indigo-600">CONNECTS</span>
            </div>
            <div className="mt-2 font-mono text-[7px] tracking-[.3em] text-slate-600">
              CONNECT • LEARN • EARN • GROW
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs font-medium text-slate-600">
            <span>Mentors (Employees)</span>
            <span>Freshers</span>
            <span>Sessions</span>
            <span>Privacy</span>
            <span>© 2026 MNC CONNECTS</span>
          </div>
        </div>
      </footer>

      {/* ===================== AUTH MODAL ===================== */}
      {showAuthModal && (
        <div
          className="modal-fade fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4"
          style={{ overscrollBehavior: "contain" }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="modal-pop relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_30px_80px_rgba(15,23,42,.22)]"
            style={{ overscrollBehavior: "contain" }}
          >
            <button
              onClick={closeAuth}
              aria-label="Close authentication"
              className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-400 shadow-sm transition duration-200 hover:text-slate-900"
            >
              <X size={18} />
            </button>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <Auth closeModal={closeAuth} isModal={true} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================
   SMALL HELPERS
   ========================================================== */

/* Fade/slide in once when scrolled into view */
function Reveal({ children, delay = 0, className = "", as: Tag = "div" }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return observeOnce(el, () => setShown(true));
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${shown ? "in" : ""} ${className}`}
      style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}
    >
      {children}
    </Tag>
  );
}

/* Static depth layer for the hero scene: only a fixed translateZ. */
function ZLayer({ z = 0, className = "", children }) {
  return (
    <div
      className={`zl pointer-events-none absolute ${className}`}
      style={{ transform: `translateZ(${z}px)` }}
    >
      {children}
    </div>
  );
}

/* ==========================================================
   HERO  (owns: role cycle, notification, video modal)
   ========================================================== */
const HeroSection = memo(function HeroSection({ openAuth, goRegister }) {
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const motionOn = !reduceMotion;

  const heroZoneRef = useRef(null);
  const heroInView = useInView(heroZoneRef, { threshold: 0.1 });

  const [heroRole, setHeroRole] = useCycle(
    heroRoles.length,
    4500,
    heroInView && motionOn,
  );
  const [notifIndex, setNotifIndex] = useState(0);
  const [videoOpen, setVideoOpen] = useState(false);

  const activeRole = heroRoles[heroRole];
  const heroMentor = mentors[activeRole.mentor];

  /* rotating notification (only while hero is visible) */
  useEffect(() => {
    if (!heroInView || reduceMotion) return;
    const timer = window.setInterval(
      () => setNotifIndex((v) => (v + 1) % notifications.length),
      3400,
    );
    return () => window.clearInterval(timer);
  }, [heroInView, reduceMotion]);

  /* Escape closes the video */
  useEffect(() => {
    if (!videoOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setVideoOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [videoOpen]);

  return (
    <>
      <section
        id="top"
        className="relative z-10 px-5 pb-20 pt-28 sm:px-8 lg:px-12 lg:pt-32"
      >
        <div className="mx-auto grid min-h-[740px] max-w-[1500px] items-center gap-8 lg:grid-cols-[1.02fr_.98fr] lg:gap-10">
          {/* Left copy */}
          <div className="relative z-20">
            <Reveal>
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 font-mono text-[8px] font-bold tracking-[.25em] text-emerald-600">
                <span className="relative flex h-2 w-2">
                  <span className="live-pulse anim absolute inset-0 rounded-full bg-emerald-500" />
                  <span className="relative h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                1:1 VIDEO MENTORSHIP // LIVE
              </div>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="max-w-4xl text-5xl font-black leading-[.9] tracking-[-.06em] text-slate-900 sm:text-6xl md:text-7xl xl:text-[5.6rem]">
                CONNECT WITH
                <span className="block bg-gradient-to-r from-slate-900 via-indigo-600 to-emerald-600 bg-clip-text text-transparent">
                  MNC EMPLOYEES
                </span>
              </h1>
            </Reveal>

            <Reveal delay={160}>
              <p className="mt-7 max-w-2xl text-base leading-8 text-slate-700 sm:text-lg">
                <b className="text-slate-900">Freshers:</b> find working MNC
                professionals for your target role, connect 1:1 on video, crack
                interviews and discover internships, jobs and referrals.
                <br />
                <b className="text-slate-900">MNC Employees:</b> share your real
                industry experience and
                <span className="font-bold text-emerald-600"> earn </span>
                in your spare time.
              </p>
            </Reveal>

            {/* Role picker (auto-cycles; click to choose) */}
            <Reveal delay={220}>
              <div className="mt-8">
                <div className="mb-3 font-mono text-[8px] font-bold tracking-[.25em] text-slate-500">
                  I AM PREPARING FOR
                </div>
                <div
                  className="flex flex-wrap gap-2"
                  role="tablist"
                  aria-label="Target role"
                >
                  {heroRoles.map((role, index) => (
                    <button
                      key={role.key}
                      type="button"
                      role="tab"
                      aria-selected={heroRole === index}
                      onClick={() => setHeroRole(index)}
                      className={`role-chip rounded-full border px-4 py-2 text-sm font-semibold ${
                        heroRole === index
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-[0_8px_20px_rgba(79,70,229,.25)]"
                          : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-600"
                      }`}
                    >
                      {role.label}
                    </button>
                  ))}
                </div>
              </div>
            </Reveal>

            <Reveal delay={280}>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={openAuth}
                  className="btn group flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-7 py-4 text-sm font-bold text-white shadow-[0_14px_35px_rgba(79,70,229,.25)]"
                >
                  <GraduationCap size={18} />
                  Find an Employee
                  <span className="rounded-md bg-white/15 px-2 py-1 text-[8px]">
                    FRESHERS
                  </span>
                  <ArrowRight size={16} />
                </button>

                <button
                  type="button"
                  onClick={goRegister}
                  className="btn group flex items-center justify-center gap-3 rounded-xl border border-emerald-200 bg-white px-7 py-4 text-sm font-bold text-slate-700 hover:border-emerald-400"
                >
                  <CircleDollarSign size={18} className="text-emerald-600" />
                  Become a Paid Employee
                  <ArrowRight size={16} />
                </button>
              </div>
            </Reveal>

            <Reveal delay={340}>
              <HudPanel />
            </Reveal>
          </div>

          {/* ---------- Right: auto-moving 3D scene (CSS only) ---------- */}
          <div
            ref={heroZoneRef}
            className="relative flex min-h-[520px] items-center justify-center sm:min-h-[600px] lg:min-h-[660px]"
          >
            <div
              data-play={heroInView ? "1" : "0"}
              className="hero-persp relative h-[500px] w-full max-w-[640px] sm:h-[560px]"
            >
              <div className="hero-tilt anim absolute inset-0">
                {/* Floor grid plate */}
                <ZLayer
                  z={-60}
                  className="inset-0 flex items-end justify-center mobile-hide"
                >
                  <div className="hero-floor" />
                </ZLayer>

                {/* Rings */}
                <ZLayer
                  z={-30}
                  className="inset-0 flex items-center justify-center mobile-hide"
                >
                  <div className="ring-a anim h-[470px] w-[470px] rounded-full border border-indigo-300/40" />
                </ZLayer>
                <ZLayer
                  z={-10}
                  className="inset-0 flex items-center justify-center mobile-hide"
                >
                  <div className="ring-b anim h-[520px] w-[280px] rounded-[50%] border border-violet-300/40" />
                </ZLayer>
                <ZLayer
                  z={0}
                  className="inset-0 flex items-center justify-center"
                >
                  <div className="h-[330px] w-[330px] rounded-full border border-slate-200/70 sm:h-[420px] sm:w-[420px]" />
                </ZLayer>

                {/* Main video window */}
                <ZLayer
                  z={40}
                  className="inset-0 flex items-center justify-center"
                >
                  <div className="pointer-events-auto w-[min(94%,540px)]">
                    <div className="float-a anim overflow-hidden rounded-[26px] border border-white/90 bg-white shadow-[0_24px_60px_rgba(15,23,42,.14)]">
                      <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3.5 sm:px-5 sm:py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                            <Video size={15} />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-800">
                              LIVE MOCK INTERVIEW
                            </div>
                            <div className="font-mono text-[7px] tracking-[.16em] text-slate-600">
                              SECURE VIDEO ROOM // #MX-28491
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-[7px] font-bold text-emerald-600">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          LIVE
                        </div>
                      </div>

                      <div className="relative grid aspect-[16/9] grid-cols-2 gap-2 bg-slate-900 p-2">
                        <div key={heroMentor.name} className="swap-in contents">
                          <VideoPerson
                            image={heroMentor.image}
                            name={heroMentor.name}
                            role={`Mentor • ${heroMentor.company} ${heroMentor.role}`}
                            mentor
                          />
                        </div>

                        <VideoPerson
                          image={CANDIDATE_IMAGE}
                          name="You"
                          role="Candidate • Final Year"
                        />

                        <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-white/20 text-white">
                          <Zap size={15} />
                        </div>

                        <div
                          className="absolute bottom-3 left-3 flex items-end gap-0.5"
                          aria-hidden="true"
                        >
                          {[3, 6, 10, 5, 8].map((h, i) => (
                            <span
                              key={i}
                              className="eq-bar anim w-1 rounded-full bg-emerald-400"
                              style={{
                                height: h,
                                animationDelay: `${i * 0.12}s`,
                              }}
                            />
                          ))}
                        </div>

                        <div className="absolute bottom-3 right-3 rounded-md bg-black/40 px-2 py-1 font-mono text-[7px] text-white">
                          00:42:18
                        </div>
                      </div>

                      <div className="flex items-center justify-between bg-white px-4 py-3.5 sm:px-5 sm:py-4">
                        <div className="flex gap-2">
                          {["MUTE", "CAM", "CHAT"].map((label) => (
                            <span
                              key={label}
                              className="rounded-md bg-slate-50 px-2 py-1 font-mono text-[7px] text-slate-600"
                            >
                              {label}
                            </span>
                          ))}
                        </div>

                        <button
                          onClick={() => setVideoOpen(true)}
                          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-[9px] font-bold text-white transition hover:bg-indigo-700 active:scale-95"
                        >
                          <Play size={11} fill="currentColor" />
                          ENTER SESSION
                        </button>
                      </div>
                    </div>
                  </div>
                </ZLayer>

                {/* Best match card (changes with role) */}
                <ZLayer z={90} className="-left-1 top-6 sm:-left-4 sm:top-10">
                  <div key={activeRole.key} className="swap-in">
                    <div className="float-b anim w-[188px] rounded-2xl border border-white/90 bg-white p-3 shadow-[0_14px_36px_rgba(15,23,42,.14)]">
                      <div className="font-mono text-[7px] font-bold tracking-[.2em] text-indigo-500">
                        BEST MATCH
                      </div>
                      <div className="mt-2 flex gap-3">
                        <img
                          src={heroMentor.image}
                          alt={heroMentor.name}
                          width="48"
                          height="48"
                          loading="lazy"
                          decoding="async"
                          className="h-12 w-12 rounded-xl object-cover"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-slate-800">
                            {heroMentor.name}
                          </div>
                          <div className="mt-0.5 text-[8px] text-slate-600">
                            {heroMentor.role}
                          </div>
                          <div className="mt-1 inline-flex rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[7px] font-bold text-indigo-600">
                            {heroMentor.company}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3">
                        <div className="mb-1 flex justify-between font-mono text-[7px] text-slate-600">
                          <span>{activeRole.label.toUpperCase()}</span>
                          <span className="font-bold text-emerald-600">
                            {activeRole.match}% MATCH
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            key={`m-${activeRole.key}`}
                            className="bar-grow h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600"
                            style={{ width: `${activeRole.match}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </ZLayer>

                {/* Second profile */}
                <ZLayer
                  z={70}
                  className="-right-2 bottom-24 hidden sm:-right-3 sm:block"
                >
                  <div className="float-c anim">
                    <MentorFloatCard mentor={mentors[2]} />
                  </div>
                </ZLayer>

                {/* Earnings */}
                <ZLayer z={110} className="bottom-0 left-[10%] sm:left-[16%]">
                  <div className="float-b anim rounded-2xl border border-emerald-200 bg-white px-4 py-3 shadow-[0_12px_32px_rgba(16,185,129,.14)]">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <DollarSign size={17} />
                      </div>
                      <div>
                        <div className="font-mono text-[7px] tracking-[.15em] text-slate-600">
                          MENTOR EARNINGS
                        </div>
                        <div className="mt-0.5 text-sm font-black text-emerald-600">
                          ₹2,500 / HR
                        </div>
                      </div>
                    </div>
                  </div>
                </ZLayer>

                {/* Live notification */}
                <ZLayer z={80} className="right-0 top-2 sm:right-2 sm:top-4">
                  <div className="float-c anim flex max-w-[210px] items-start gap-2 rounded-2xl border border-indigo-100 bg-white px-3 py-2.5 shadow-[0_12px_30px_rgba(79,70,229,.12)]">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <BellRing size={12} />
                    </span>
                    <span
                      key={notifIndex}
                      className="swap-in text-[10px] font-semibold leading-snug text-slate-700"
                    >
                      {notifications[notifIndex]}
                    </span>
                  </div>
                </ZLayer>

                {/* Orbit dot */}
                <ZLayer
                  z={-20}
                  className="inset-0 flex items-center justify-center mobile-hide"
                >
                  <div className="orbit-dot anim h-3 w-3 rounded-full bg-indigo-500 shadow-[0_0_14px_rgba(99,102,241,.7)]" />
                </ZLayer>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VIDEO MODAL (video loads only when opened). Rendered outside the 3D
          scene so position:fixed is never trapped by a transformed parent. */}
      {videoOpen && (
        <div
          className="modal-fade fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 sm:p-5"
          role="dialog"
          aria-modal="true"
          onClick={() => setVideoOpen(false)}
        >
          <div
            className="modal-pop relative w-full max-w-5xl overflow-hidden rounded-3xl border border-white/20 bg-slate-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setVideoOpen(false)}
              className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              aria-label="Close video"
            >
              <X size={18} />
            </button>

            <div className="relative grid aspect-video grid-cols-2 gap-2 bg-slate-950 p-3">
              <VideoPerson
                image={heroMentor.image}
                videoSrc={DEMO_VIDEO_URL}
                name={heroMentor.name}
                role={`Mentor • ${heroMentor.company} ${heroMentor.role}`}
                mentor
              />
              <VideoPerson
                image={CANDIDATE_IMAGE}
                name="Candidate"
                role="Final Year • Computer Science"
              />

              <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border border-white/20 bg-white/15 px-4 py-2 text-xs font-bold text-white">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                LIVE SESSION PREVIEW
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
});

/* ==========================================================
   PERSONA (auto-switches)
   ========================================================== */
const PersonaSection = memo(function PersonaSection({ openAuth, goRegister }) {
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const personaRef = useRef(null);
  const personaVisible = useInView(personaRef, { threshold: 0.2 });
  const [personaIdx, setPersonaIdx] = useCycle(
    2,
    6500,
    personaVisible && !reduceMotion,
  );

  const fresherMode = personaIdx === 0;

  return (
    <section
      id="section-2"
      ref={personaRef}
      className="relative z-10 scroll-mt-20 px-5 py-24 sm:px-8 md:py-28 lg:px-12"
    >
      <div className="mx-auto max-w-[1400px]">
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 font-mono text-[8px] tracking-[.25em] text-slate-600 shadow-sm">
              <Users size={12} className="text-indigo-500" />
              CHOOSE YOUR PATH
            </div>

            <h2 className="text-4xl font-black tracking-[-.06em] text-slate-900 sm:text-6xl">
              ONE PLATFORM.
              <span className="block bg-gradient-to-r from-indigo-600 to-emerald-600 bg-clip-text text-transparent">
                TWO POWERFUL ROLES.
              </span>
            </h2>

            <p className="mt-6 text-base leading-7 text-slate-700">
              Freshers get direct access to working professionals. MNC employees
              turn their experience into meaningful mentorship and paid
              sessions.
            </p>
          </div>
        </Reveal>

        {/* Sliding toggle */}
        <Reveal delay={80}>
          <div className="relative mx-auto mt-10 grid w-full max-w-[460px] grid-cols-2 rounded-2xl border border-slate-200 bg-slate-100 p-1.5 shadow-sm">
            <span
              className="toggle-pill absolute bottom-1.5 left-1.5 top-1.5 w-[calc(50%-6px)] rounded-xl bg-white shadow-md"
              style={{
                transform: fresherMode ? "translateX(0)" : "translateX(100%)",
              }}
              aria-hidden="true"
            />
            <button
              onClick={() => setPersonaIdx(0)}
              className={`relative z-10 flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-bold transition-colors sm:px-5 sm:text-sm ${
                fresherMode ? "text-indigo-600" : "text-slate-600"
              }`}
            >
              <GraduationCap size={16} />I am a Fresher
            </button>
            <button
              onClick={() => setPersonaIdx(1)}
              className={`relative z-10 flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-bold transition-colors sm:px-5 sm:text-sm ${
                !fresherMode ? "text-emerald-600" : "text-slate-600"
              }`}
            >
              <Award size={16} />I am an MNC Employee
            </button>
          </div>
        </Reveal>

        <Reveal delay={120} className="mt-12">
          <div
            className={`overflow-hidden rounded-[28px] border p-6 shadow-[0_24px_70px_rgba(15,23,42,.07)] transition-colors duration-500 sm:p-8 md:rounded-[32px] md:p-12 ${
              fresherMode
                ? "border-indigo-100 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60"
                : "border-emerald-100 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/60"
            }`}
          >
            <div
              key={personaIdx}
              className="swap-in grid items-center gap-10 lg:grid-cols-[1fr_.8fr] lg:gap-12"
            >
              <div>
                <div
                  className={`font-mono text-[8px] font-bold tracking-[.3em] ${
                    fresherMode ? "text-indigo-500" : "text-emerald-600"
                  }`}
                >
                  {fresherMode
                    ? "FRESHER CAREER ENGINE"
                    : "MENTOR EARNING ENGINE"}
                </div>

                <h3 className="mt-5 text-3xl font-black tracking-[-.05em] text-slate-900 sm:text-5xl">
                  {fresherMode
                    ? "Go from target role to real MNC guidance."
                    : "Turn your MNC experience into mentorship."}
                </h3>

                <p className="mt-6 max-w-xl text-base leading-7 text-slate-700">
                  {fresherMode
                    ? "Choose professionals who match your target role and company. Connect on video, ask questions, learn interview strategies, get feedback and stay connected for future opportunities."
                    : "Register as a working professional, choose your availability and share your experience through focused 1:1 sessions, while earning from your expertise."}
                </p>

                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {(fresherMode
                    ? [
                        "Role & company matched mentors",
                        "Interview & mock interview guidance",
                        "Internship & job opportunity insights",
                        "Referral & career guidance",
                        "Ask questions & stay connected",
                      ]
                    : [
                        "Register as a working MNC professional",
                        "Choose your availability",
                        "Share real industry experience",
                        "Mentor freshers in your expertise",
                        "Earn from 1:1 sessions",
                      ]
                  ).map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 rounded-xl border border-white bg-white/80 px-4 py-3 text-sm font-medium text-slate-600 shadow-sm"
                    >
                      <CheckCircle2
                        size={15}
                        className={
                          fresherMode ? "text-indigo-500" : "text-emerald-500"
                        }
                      />
                      {item}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => (fresherMode ? openAuth() : goRegister())}
                  className={`btn mt-9 inline-flex items-center gap-3 rounded-xl px-6 py-3.5 text-sm font-bold text-white shadow-lg ${
                    fresherMode
                      ? "bg-indigo-600 shadow-indigo-200"
                      : "bg-emerald-600 shadow-emerald-200"
                  }`}
                >
                  {fresherMode
                    ? "Explore MNC Working Employees"
                    : "Start Earning"}
                  <ArrowRight size={16} />
                </button>
              </div>

              {/* 3D card that sways on its own */}
              <div className="card-persp relative flex min-h-[300px] items-center justify-center">
                <div
                  data-play={personaVisible ? "1" : "0"}
                  className="card-sway anim relative w-full max-w-sm rounded-3xl border border-white bg-white p-6 shadow-[0_20px_55px_rgba(15,23,42,.1)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[8px] tracking-[.2em] text-slate-600">
                      {fresherMode ? "CAREER TELEMETRY" : "EARNING TELEMETRY"}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${fresherMode ? "bg-indigo-500" : "bg-emerald-500"}`}
                    />
                  </div>

                  <div className="mt-7 flex items-end gap-3">
                    <div
                      className={`text-5xl font-black ${fresherMode ? "text-indigo-600" : "text-emerald-600"}`}
                    >
                      {fresherMode ? "1:1" : "₹3K"}
                    </div>
                    <div className="pb-2 font-mono text-[8px] tracking-[.15em] text-slate-600">
                      {fresherMode ? "VIDEO MENTORSHIP" : "MAX / SESSION HOUR"}
                    </div>
                  </div>

                  <div className="mt-8 space-y-4">
                    <TelemetryBar
                      label={fresherMode ? "Role match" : "Profile strength"}
                      value={fresherMode ? 92 : 96}
                      emerald={!fresherMode}
                    />
                    <TelemetryBar
                      label={
                        fresherMode ? "Interview guidance" : "Availability"
                      }
                      value={fresherMode ? 90 : 72}
                      emerald={!fresherMode}
                    />
                    <TelemetryBar
                      label={
                        fresherMode ? "Opportunity access" : "Session demand"
                      }
                      value={fresherMode ? 84 : 89}
                      emerald={!fresherMode}
                    />
                  </div>

                  <div className="mt-7 rounded-xl bg-slate-50 px-4 py-3 font-mono text-[8px] tracking-[.12em] text-slate-600">
                    STATUS:{" "}
                    <span
                      className={
                        fresherMode ? "text-indigo-600" : "text-emerald-600"
                      }
                    >
                      {fresherMode
                        ? "READY FOR INTERVIEW"
                        : "ACCEPTING SESSIONS"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
});

/* ==========================================================
   FEATURES
   ========================================================== */
const FeaturesSection = memo(function FeaturesSection() {
  const featuresRef = useRef(null);
  const featuresVisible = useInView(featuresRef, { threshold: 0.1 });

  return (
    <section
      id="section-1"
      ref={featuresRef}
      data-play={featuresVisible ? "1" : "0"}
      className="premium-feature-section relative z-10 scroll-mt-20 overflow-hidden border-y border-slate-800 px-5 py-24 sm:px-8 md:py-28 lg:px-12"
    >
      <div className="relative mx-auto max-w-[1450px]">
        <Reveal>
          <SectionHeading
            eyebrow="THE PLATFORM"
            number="01"
            title="BUILT FOR"
            gradient="REAL CONNECTION."
            description="Not another course library. A live career network where freshers connect with working MNC professionals for role-specific guidance, interview preparation and opportunity insights."
          />
        </Reveal>

        <div className="card-persp mt-14 grid gap-5 lg:grid-cols-3">
          {features.map((feature, i) => {
            const Icon = feature.icon;
            const tone =
              feature.accent === "emerald"
                ? {
                    border: "border-emerald-400/25",
                    chip: "bg-emerald-400/10 text-emerald-300",
                  }
                : feature.accent === "violet"
                  ? {
                      border: "border-violet-400/20",
                      chip: "bg-violet-400/10 text-violet-300",
                    }
                  : {
                      border: "border-indigo-400/20",
                      chip: "bg-indigo-400/10 text-indigo-300",
                    };

            return (
              <Reveal key={feature.title} delay={i * 110}>
                <div
                  className={`feature-card-premium card-sway anim group relative min-h-[380px] overflow-hidden rounded-[26px] border p-7 sm:p-8 ${tone.border}`}
                  style={{ animationDelay: `${-i * 2.4}s` }}
                >
                  <div className="relative">
                    <div className="flex items-start justify-between">
                      <div
                        className={`flex h-14 w-14 items-center justify-center rounded-2xl ${tone.chip}`}
                      >
                        <Icon size={24} />
                      </div>
                      <span className="text-5xl font-black tracking-[-.08em] text-white/10">
                        {feature.number}
                      </span>
                    </div>

                    <div className="mt-16 font-mono text-[12px] font-bold tracking-[.22em] text-white/55 sm:mt-20 sm:text-[13px]">
                      {feature.label}
                    </div>

                    <h3 className="mt-3 text-2xl font-black tracking-[-.04em] text-white">
                      {feature.title}
                    </h3>
                    <p className="mt-4 text-sm leading-6 text-white/65">
                      {feature.text}
                    </p>

                    <div className="mt-7 flex items-center gap-2 text-xs font-bold text-cyan-300">
                      Learn more
                      <ArrowRight size={14} />
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
});

/* ==========================================================
   MENTOR CAROUSEL (3D, auto)
   ========================================================== */
const MentorCarousel = memo(function MentorCarousel({ openAuth, paused }) {
  const isMobile = useMediaQuery("(max-width: 768px)");
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const visible = useInView(sectionRef, { threshold: 0.15 });

  const dragStartX = useRef(0);
  const pointerId = useRef(null);
  const pressed = useRef(false);
  const captured = useRef(false);
  const dragMoved = useRef(false);
  const dragRaf = useRef(0);

  const [mentorIndex, setMentorIndex, pauseMentor] = useCycle(
    mentors.length,
    isMobile ? 3600 : 3000,
    visible && !paused && !reduceMotion,
  );

  const nextMentor = () => setMentorIndex((mentorIndex + 1) % mentors.length);
  const prevMentor = () =>
    setMentorIndex((mentorIndex - 1 + mentors.length) % mentors.length);

  const setDrag = (px) => {
    cancelAnimationFrame(dragRaf.current);
    dragRaf.current = requestAnimationFrame(() => {
      stageRef.current?.style.setProperty("--drag", `${px}px`);
    });
  };

  useEffect(() => () => cancelAnimationFrame(dragRaf.current), []);

  const onDown = (event) => {
    pressed.current = true;
    captured.current = false;
    dragMoved.current = false;
    pointerId.current = event.pointerId;
    dragStartX.current = event.clientX;
    pauseMentor(8000);
  };

  const onMove = (event) => {
    if (!pressed.current) return;
    const dx = event.clientX - dragStartX.current;

    /* capture only after a real drag, otherwise the Book/View buttons
       inside the cards never receive their click */
    if (!captured.current && Math.abs(dx) > 6) {
      captured.current = true;
      dragMoved.current = true;
      stageRef.current?.setAttribute("data-drag", "1");
      stageRef.current?.setPointerCapture?.(pointerId.current);
    }
    if (captured.current) setDrag(Math.max(-160, Math.min(160, dx * 0.6)));
  };

  const onUp = (event) => {
    if (!pressed.current) return;
    pressed.current = false;
    const dx = event.clientX - dragStartX.current;

    if (captured.current) {
      stageRef.current?.removeAttribute("data-drag");
      try {
        stageRef.current?.releasePointerCapture?.(pointerId.current);
      } catch (e) {
        /* already released */
      }
      setDrag(0);
      if (Math.abs(dx) > 55) (dx < 0 ? nextMentor : prevMentor)();
    }
    captured.current = false;
  };

  const onKey = (event) => {
    if (event.key === "ArrowRight") nextMentor();
    if (event.key === "ArrowLeft") prevMentor();
  };

  return (
    <section
      id="section-0"
      ref={sectionRef}
      className="relative z-10 scroll-mt-20 overflow-hidden px-5 py-24 sm:px-8 md:py-28 lg:px-12"
    >
      <div className="mx-auto max-w-[1500px]">
        <Reveal>
          <SectionHeading
            eyebrow="MENTOR NETWORK"
            number="02"
            title="CONNECT WITH"
            gradient="MNC EMPLOYEES WHO WORK THERE."
            description="Meet verified working professionals from leading MNC companies. Pick Employees based on your target company, role and expertise, then connect through 1:1 video sessions."
          />
        </Reveal>

        <div
          ref={stageRef}
          className="mentor-stage relative mx-auto mt-12 h-[520px] max-w-[1400px] select-none outline-none sm:h-[560px]"
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Mentor carousel. Use left and right arrow keys."
          onKeyDown={onKey}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <div className="mobile-hide pointer-events-none absolute left-1/2 top-1/2 h-[430px] w-[850px] rounded-[50%] border border-indigo-200/60 [transform:translate(-50%,-50%)_rotateX(67deg)]" />
          <div className="mobile-hide pointer-events-none absolute left-1/2 top-1/2 h-[330px] w-[680px] rounded-[50%] border border-violet-200/50 [transform:translate(-50%,-50%)_rotateX(67deg)]" />

          {mentors.map((mentor, index) => {
            let offset = index - mentorIndex;
            if (offset > mentors.length / 2) offset -= mentors.length;
            if (offset < -mentors.length / 2) offset += mentors.length;

            const abs = Math.abs(offset);
            const spacing = isMobile ? 200 : 305;
            const x = offset * spacing;
            const z = abs === 0 ? 100 : abs === 1 ? -45 : -190;
            const tilt = isMobile ? 24 : 34;
            const rotateY = offset === 0 ? 0 : offset > 0 ? -tilt : tilt;
            const scale = abs === 0 ? 1 : abs === 1 ? 0.82 : 0.64;
            const opacity = isMobile
              ? abs === 0
                ? 1
                : abs === 1
                  ? 0.55
                  : 0
              : abs === 0
                ? 1
                : abs === 1
                  ? 0.8
                  : 0.3;
            const active = abs === 0;
            const hidden = abs > (isMobile ? 1 : 2);

            return (
              <div
                key={mentor.name}
                onClick={() => {
                  if (dragMoved.current) return;
                  setMentorIndex(index);
                }}
                className={`mentor-card absolute left-1/2 top-1/2 h-[400px] w-[290px] overflow-hidden rounded-[28px] border border-white/90 bg-white sm:w-[300px] ${
                  hidden ? "pointer-events-none" : "cursor-pointer"
                }`}
                style={{
                  transform: `translate(-50%, -50%) translateX(calc(${x}px + var(--drag, 0px))) translateZ(${z}px) rotateY(${rotateY}deg) scale(${scale})`,
                  opacity,
                  zIndex: 30 - abs,
                  visibility: hidden ? "hidden" : "visible",
                }}
                aria-hidden={!active}
              >
                <div className="relative h-[265px] overflow-hidden bg-slate-100">
                  <img
                    src={mentor.image}
                    alt={`${mentor.name} - ${mentor.role} at ${mentor.company}`}
                    width="300"
                    height="265"
                    draggable="false"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <div
                    className={`absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t ${mentor.gradient} opacity-30`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />

                  <div className="absolute left-4 top-4 rounded-full border border-white/70 bg-white/90 px-3 py-1.5 font-mono text-[7px] font-bold tracking-[.16em] text-slate-700">
                    ✓ VERIFIED MENTOR
                  </div>

                  <div className="absolute bottom-5 left-5 right-5">
                    <div className="text-2xl font-black tracking-tight text-white drop-shadow-lg">
                      {mentor.name}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-white/85">
                      {mentor.role} • {mentor.company}
                    </div>
                    <div className="mt-1 text-[9px] text-white/70">
                      {mentor.expertise}
                    </div>
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-sm font-bold text-amber-500">
                      <Star size={13} fill="currentColor" />
                      {mentor.rating}
                    </span>
                    <span className="font-mono text-[8px] font-bold text-slate-500">
                      {mentor.sessions} SESSIONS
                    </span>
                  </div>

                  <div className="mt-5 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      {mentor.earned ? (
                        <>
                          <div className="font-mono text-[7px] tracking-[.18em] text-slate-500">
                            SESSION RATE
                          </div>
                          <div className="mt-1 text-2xl font-black text-emerald-600">
                            {mentor.earned}
                          </div>
                        </>
                      ) : (
                        <div className="font-mono text-[8px] font-bold tracking-[.15em] text-emerald-600">
                          ● AVAILABLE FOR 1:1
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        if (active) openAuth();
                        else setMentorIndex(index);
                      }}
                      className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-50 px-3 text-xs font-bold text-indigo-600 transition hover:bg-indigo-600 hover:text-white active:scale-95"
                      aria-label={
                        active ? `Book ${mentor.name}` : `View ${mentor.name}`
                      }
                    >
                      {active ? "Book" : "View"}
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2 flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={prevMentor}
            aria-label="Previous mentor"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-indigo-300 hover:text-indigo-600 active:scale-95"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="flex items-center gap-2">
            {mentors.map((mentor, index) => (
              <button
                key={mentor.name}
                type="button"
                onClick={() => setMentorIndex(index)}
                aria-label={`Show ${mentor.name}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  mentorIndex === index
                    ? "w-9 bg-indigo-600"
                    : "w-2 bg-slate-300 hover:bg-slate-400"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={nextMentor}
            aria-label="Next mentor"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-indigo-300 hover:text-indigo-600 active:scale-95"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
});

/* ==========================================================
   FINAL CTA
   ========================================================== */
const FinalCta = memo(function FinalCta({ openAuth, goRegister }) {
  return (
    <section className="relative z-10 overflow-hidden px-5 py-28 sm:px-8 md:py-32 lg:px-12">
      <div className="relative mx-auto max-w-5xl text-center">
        <Reveal>
          <div className="mx-auto mb-6 flex w-fit max-w-full items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2 font-mono text-[8px] font-bold tracking-[.2em] text-indigo-600 sm:tracking-[.3em]">
            <Sparkles size={12} className="shrink-0" />
            YOUR NEXT MNC CONNECTION COULD CHANGE EVERYTHING
          </div>
        </Reveal>

        <Reveal delay={80}>
          <h2 className="text-5xl font-black leading-[.9] tracking-[-.065em] text-slate-900 sm:text-7xl lg:text-8xl">
            DON'T JUST
            <span className="block bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-600 bg-clip-text text-transparent">
              PREPARE.
            </span>
            <span className="block">CONNECT WITH INDUSTRY.</span>
          </h2>
        </Reveal>

        <Reveal delay={140}>
          <p className="mx-auto mt-8 max-w-2xl text-lg leading-8 text-slate-700">
            One relevant MNC Employee. One focused video session. Real guidance
            for the role and company you want.
          </p>
        </Reveal>

        <Reveal delay={200}>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={openAuth}
              className="btn group flex items-center justify-center gap-3 rounded-xl bg-indigo-600 px-8 py-4 text-sm font-bold text-white shadow-[0_16px_40px_rgba(79,70,229,.25)] hover:bg-indigo-700"
            >
              <GraduationCap size={18} />
              Find an MNC Employee
            </button>

            <button
              type="button"
              onClick={goRegister}
              className="btn group flex items-center justify-center gap-3 rounded-xl border border-emerald-200 bg-white px-8 py-4 text-sm font-bold text-emerald-600 shadow-sm hover:shadow-lg"
            >
              <DollarSign size={18} />
              Start Earning as an MNC Employee
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
});

/* ==========================================================
   SECTIONS / COMPONENTS
   ========================================================== */
function HudPanel() {
  const ref = useRef(null);
  const visible = useInView(ref, { threshold: 0.3 });
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (visible) setStarted(true);
  }, [visible]);

  const sessions = useCountUp(5000, started, 1800);
  const paid = useCountUp(50, started, 1800);
  const success = useCountUp(94, started, 1800);

  return (
    <div
      ref={ref}
      className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_16px_45px_rgba(15,23,42,.06)]"
    >
      <div className="grid grid-cols-3">
        <HudStat
          value={sessions.toLocaleString()}
          suffix="+"
          label="ACTIVE SESSIONS"
          icon={<Video size={13} />}
        />
        <HudStat
          value={`₹${paid}`}
          suffix="L+"
          label="PAID TO EMPLOYEE"
          icon={<WalletCards size={13} />}
        />
        <HudStat
          value={success}
          suffix="%"
          label="EMPLOYEE MATCHING"
          icon={<Target size={13} />}
        />
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 font-mono text-[7px] tracking-[.22em] text-slate-600">
        <span>NETWORK STATUS: OPERATIONAL</span>
        <span className="flex items-center gap-2 text-emerald-500">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          LIVE
        </span>
      </div>
    </div>
  );
}

function HudStat({ value, suffix, label, icon }) {
  return (
    <div className="border-r border-slate-200 p-3.5 last:border-r-0 sm:p-5">
      <div className="flex items-center gap-1.5 sm:gap-2">
        <span className="hidden text-indigo-500 sm:inline">{icon}</span>
        <span className="font-mono text-lg font-black tracking-tight text-slate-900 sm:text-2xl">
          {value}
          <span className="text-indigo-600">{suffix}</span>
        </span>
      </div>
      <div className="mt-1 font-mono text-[6px] tracking-[.12em] text-slate-600 sm:text-[8px] sm:tracking-[.15em]">
        {label}
      </div>
    </div>
  );
}

/* Marquee only animates while visible */
const MarqueeStrip = memo(function MarqueeStrip() {
  const ref = useRef(null);
  const visible = useInView(ref, { threshold: 0.01 });

  return (
    <section
      ref={ref}
      className="relative z-10 overflow-hidden border-y border-slate-200 bg-slate-50 py-8"
    >
      <div className="mb-5 text-center font-mono text-[8px] font-bold tracking-[.3em] text-slate-600">
        LEARN FROM PEOPLE WHO WORK HERE
      </div>

      <div className="marquee-mask overflow-hidden">
        <div
          className={`marquee-track flex w-max items-center ${visible ? "" : "is-paused"}`}
        >
          {[...companies, ...companies].map((company, index) => (
            <div
              key={`${company}-${index}`}
              className="mx-10 flex items-center gap-3 text-xl font-black tracking-[-.04em] text-slate-500 transition-colors hover:text-indigo-600 sm:mx-14 sm:text-2xl"
            >
              <span className="h-2 w-2 rounded-full bg-indigo-300" />
              {company}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

/* Steps: progress line fills on view, then the active step auto-highlights in turn */
const HowItWorks = memo(function HowItWorks() {
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const sectionRef = useRef(null);
  const lineRef = useRef(null);
  const [filled, setFilled] = useState(false);
  const visible = useInView(sectionRef, { threshold: 0.2 });
  const [activeStep] = useCycle(steps.length, 2200, visible && !reduceMotion);

  useEffect(() => {
    const el = lineRef.current;
    if (!el) return;
    return observeOnce(el, () => setFilled(true));
  }, []);

  return (
    <section
      id="section-3"
      ref={sectionRef}
      className="relative z-10 scroll-mt-20 border-y border-slate-200 bg-slate-50 px-5 py-24 sm:px-8 md:py-28 lg:px-12"
    >
      <div className="mx-auto max-w-[1400px]">
        <Reveal>
          <SectionHeading
            eyebrow="HOW IT WORKS"
            number="03"
            title="FROM TARGET ROLE"
            gradient="TO REAL OPPORTUNITIES."
            description="Find the right working professional, learn directly from their experience, prepare for your target role and stay connected to opportunities that can move your career forward."
          />
        </Reveal>

        <div ref={lineRef} className="relative mt-14 md:mt-16">
          {/* Progress line (desktop) */}
          <div
            className="absolute left-0 right-0 top-[3.1rem] hidden h-px bg-slate-200 md:block"
            aria-hidden="true"
          >
            <div
              className="step-line h-full origin-left bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500"
              style={{ transform: filled ? "scaleX(1)" : "scaleX(0)" }}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-5 md:gap-0">
            {steps.map((item, index) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.n} delay={index * 100}>
                  <div
                    className={`step group relative h-full rounded-2xl border border-slate-200 bg-white p-6 md:rounded-none md:border-0 md:border-l md:bg-transparent md:p-8 md:first:border-l-0 ${
                      activeStep === index ? "step-on" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="stepnum text-5xl font-black text-slate-200 transition-colors duration-300 group-hover:text-indigo-200">
                        {item.n}
                      </span>
                      <div className="step-icon relative z-10 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-100">
                        <Icon size={19} />
                      </div>
                    </div>

                    <h3 className="mt-8 font-mono text-sm font-bold tracking-[.3em] text-slate-900 md:mt-14">
                      {item.title}
                    </h3>
                    <p className="mt-4 text-sm leading-6 text-slate-700">
                      {item.text}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
});

/* Image tile; a real <video> is rendered only when videoSrc is given (modal) */
function VideoPerson({ image, videoSrc, name, role, mentor = false }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-slate-800">
      {videoSrc ? (
        <video
          className="h-full w-full object-cover opacity-90"
          src={videoSrc}
          poster={image}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={`${name} live video preview`}
        />
      ) : (
        <img
          src={image}
          alt={name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover opacity-90"
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-slate-950/10" />

      <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-2 py-1 font-mono text-[6px] font-bold tracking-wider text-white/90">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        LIVE
      </div>

      <div className="absolute bottom-3 left-3 right-3">
        <div className="truncate text-[10px] font-bold text-white">{name}</div>
        <div className="mt-0.5 truncate text-[7px] text-white/65">{role}</div>
      </div>

      {mentor && (
        <div className="absolute right-3 top-3 rounded-md bg-indigo-600/90 px-2 py-1 font-mono text-[6px] font-bold tracking-wider text-white">
          MENTOR
        </div>
      )}
    </div>
  );
}

function MentorFloatCard({ mentor }) {
  return (
    <div className="w-[190px] rounded-2xl border border-white/90 bg-white p-3 shadow-[0_14px_36px_rgba(15,23,42,.12)]">
      <div className="flex gap-3">
        <img
          src={mentor.image}
          alt={mentor.name}
          width="48"
          height="48"
          loading="lazy"
          decoding="async"
          className="h-12 w-12 rounded-xl object-cover"
        />
        <div className="min-w-0">
          <div className="truncate text-xs font-black text-slate-800">
            {mentor.name}
          </div>
          <div className="mt-0.5 text-[8px] text-slate-600">{mentor.role}</div>
          <div className="mt-1 inline-flex rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[7px] font-bold text-indigo-600">
            {mentor.company}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
        <span className="flex items-center gap-1 text-[8px] font-bold text-amber-500">
          <Star size={9} fill="currentColor" />
          {mentor.rating}
        </span>
        <span className="font-mono text-[8px] font-bold text-emerald-600">
          {mentor.earned || `${mentor.sessions} sessions`}
        </span>
      </div>
    </div>
  );
}

function TelemetryBar({ label, value, emerald = false }) {
  return (
    <div>
      <div className="mb-2 flex justify-between font-mono text-[7px] tracking-[.12em] text-slate-600">
        <span>{label}</span>
        <span className={emerald ? "text-emerald-600" : "text-indigo-600"}>
          {value}%
        </span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`bar-grow h-full rounded-full ${
            emerald
              ? "bg-gradient-to-r from-emerald-400 to-emerald-600"
              : "bg-gradient-to-r from-indigo-400 to-violet-600"
          }`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function SectionHeading({ eyebrow, number, title, gradient, description }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_.9fr] lg:items-end">
      <div>
        <div className="mb-4 flex items-center gap-3">
          <span className="font-mono text-[9px] font-bold tracking-[.3em] text-indigo-500">
            {number}
          </span>
          <span className="h-px w-14 bg-indigo-200" />
          <span className="font-mono text-[8px] tracking-[.28em] text-slate-600">
            {eyebrow}
          </span>
        </div>

        <h2 className="text-4xl font-black leading-[.92] tracking-[-.06em] text-slate-900 sm:text-6xl lg:text-7xl">
          {title}
          <span className="block bg-gradient-to-r from-slate-900 via-indigo-600 to-emerald-600 bg-clip-text text-transparent">
            {gradient}
          </span>
        </h2>
      </div>

      <p className="max-w-xl text-base leading-7 text-slate-700 lg:justify-self-end lg:text-lg">
        {description}
      </p>
    </div>
  );
}

/* ==========================================================
   CSS - 3D that stays smooth
   Rules:
   - every moving thing is transform/opacity only (GPU compositor)
   - ALL motion is CSS keyframes (no mouse-move JS, no per-frame React)
   - NO blur filters, NO backdrop-filter, NO big animated shadows
   - animations pause when their section leaves the screen
     ([data-play="0"] .anim) and are off for reduced motion
   - phones: 3D scene is simplified (flat layers, no rings/floor)
   ========================================================== */
const LANDING_CSS = `
html, body {
  max-width: 100%;
  overflow-x: clip;
  overscroll-behavior-x: none;
}
html {
  scroll-behavior: smooth;
  scrollbar-width: thin;
  scrollbar-color: #a5b4fc transparent;
}
html::-webkit-scrollbar { width: 6px; height: 6px; }
html::-webkit-scrollbar-track { background: transparent; }
html::-webkit-scrollbar-thumb { background: #a5b4fc; border-radius: 999px; }
html::-webkit-scrollbar-thumb:hover { background: #6366f1; }

.landing-root { -webkit-tap-highlight-color: transparent; max-width: 100vw; }

.cyber-grid {
  background-image:
    linear-gradient(rgba(226,232,240,.75) 1px, transparent 1px),
    linear-gradient(90deg, rgba(226,232,240,.75) 1px, transparent 1px);
  background-size: 52px 52px;
}

.nav-link { position: relative; transition: color .2s; }
.nav-link::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: -6px; height: 2px;
  background: #4f46e5; transform: scaleX(0); transform-origin: left; transition: transform .25s;
}
.nav-link:hover { color: #4f46e5; }
.nav-link:hover::after { transform: scaleX(1); }

/* reveal on scroll */
.reveal { opacity: 0; transform: translate3d(0, 16px, 0); transition: opacity .55s ease-out, transform .55s ease-out; }
.reveal.in { opacity: 1; transform: none; }

@keyframes swapIn { from { opacity: 0; transform: translate3d(0, 6px, 0); } to { opacity: 1; transform: none; } }
.swap-in { animation: swapIn .35s ease-out both; }
.contents { display: contents; }

@keyframes barGrow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.bar-grow { transform-origin: left; animation: barGrow .8s ease-out both; }

.role-chip { transition: transform .15s, background-color .2s, border-color .2s, color .2s; }
.role-chip:active { transform: scale(.95); }
.toggle-pill { transition: transform .3s ease-out; }

.btn { transition: background-color .2s, box-shadow .2s, border-color .2s, transform .15s; }
.btn:hover { transform: translateY(-2px); }
.btn:active { transform: scale(.97); }

/* ---------- animations pause when off-screen ---------- */
[data-play="0"] .anim { animation-play-state: paused; }

/* ---------- HERO 3D (auto sway, CSS only) ---------- */
.hero-persp { perspective: 1400px; }
.hero-tilt { transform-style: preserve-3d; animation: heroSway 10s ease-in-out infinite alternate; }
@keyframes heroSway {
  from { transform: rotateY(-9deg) rotateX(3deg); }
  to   { transform: rotateY(9deg)  rotateX(-3deg); }
}
.zl { transform-style: preserve-3d; }

.hero-floor {
  width: 540px; height: 330px; margin-bottom: 8px;
  transform: rotateX(68deg);
  border-radius: 50%;
  background-image:
    linear-gradient(rgba(99,102,241,.2) 1px, transparent 1px),
    linear-gradient(90deg, rgba(99,102,241,.2) 1px, transparent 1px);
  background-size: 34px 34px;
  opacity: .8;
}

@keyframes floatA { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-12px,0); } }
@keyframes floatB { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-9px,0) rotate(.5deg); } }
@keyframes floatC { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-11px,0) rotate(-.5deg); } }
.float-a { animation: floatA 7s ease-in-out infinite; }
.float-b { animation: floatB 6s ease-in-out infinite; }
.float-c { animation: floatC 8s ease-in-out infinite; animation-delay: -2s; }

@keyframes ringRotate { from { transform: rotateX(68deg) rotateZ(0deg); } to { transform: rotateX(68deg) rotateZ(360deg); } }
@keyframes ringRotateReverse { from { transform: rotateY(66deg) rotateZ(360deg); } to { transform: rotateY(66deg) rotateZ(0deg); } }
.ring-a { animation: ringRotate 24s linear infinite; }
.ring-b { animation: ringRotateReverse 20s linear infinite; }

@keyframes orbitDot { from { transform: rotate(0deg) translateX(190px) rotate(0deg); } to { transform: rotate(360deg) translateX(190px) rotate(-360deg); } }
.orbit-dot { animation: orbitDot 9s linear infinite; }

@keyframes livePulse { 0%,100% { transform: scale(.92); opacity: .5; } 50% { transform: scale(1.15); opacity: .95; } }
.live-pulse { animation: livePulse 2.6s ease-in-out infinite; }

@keyframes eq { 0%,100% { transform: scaleY(.45); } 50% { transform: scaleY(1.25); } }
.eq-bar { transform-origin: bottom; animation: eq 1s ease-in-out infinite; }

/* ---------- auto-swaying 3D cards (persona + features) ---------- */
.card-persp { perspective: 1100px; }
.card-sway { animation: cardSway 9s ease-in-out infinite alternate; }
@keyframes cardSway {
  from { transform: rotateY(-6deg) rotateX(2deg); }
  to   { transform: rotateY(6deg)  rotateX(-2deg); }
}

/* ---------- marquee ---------- */
@keyframes marqueeSlide { from { transform: translate3d(0,0,0); } to { transform: translate3d(-50%,0,0); } }
.marquee-track { animation: marqueeSlide 32s linear infinite; will-change: transform; }
.marquee-track.is-paused { animation-play-state: paused; }
.marquee-mask:hover .marquee-track { animation-play-state: paused; }
.marquee-mask { -webkit-mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent); mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent); }

/* ---------- dark features section ---------- */
.premium-feature-section {
  background:
    radial-gradient(circle at 15% 20%, rgba(99,102,241,.16), transparent 30%),
    radial-gradient(circle at 85% 75%, rgba(16,185,129,.1), transparent 32%),
    linear-gradient(135deg, #050816 0%, #0a1022 48%, #050b17 100%);
  color: #f8fafc;
}
.premium-feature-section .text-slate-900 { color: #f8fafc !important; }
.premium-feature-section .text-slate-700 { color: rgba(226,232,240,.72) !important; }
.premium-feature-section .text-slate-600 { color: rgba(226,232,240,.58) !important; }
.premium-feature-section .bg-indigo-200 { background: rgba(165,180,252,.4) !important; }

.feature-card-premium {
  background: linear-gradient(145deg, rgba(20,30,58,.96), rgba(8,15,31,.96));
  box-shadow: inset 0 1px 0 rgba(255,255,255,.08), 0 18px 45px rgba(0,0,0,.25);
  backface-visibility: hidden;
}

/* ---------- 3D mentor carousel ---------- */
.mentor-stage { perspective: 1500px; transform-style: preserve-3d; touch-action: pan-y; cursor: grab; }
.mentor-stage:active { cursor: grabbing; }
.mentor-stage:focus-visible { box-shadow: 0 0 0 3px rgba(99,102,241,.3); border-radius: 24px; }
.mentor-card {
  transform-style: preserve-3d; backface-visibility: hidden; will-change: transform, opacity;
  box-shadow: 0 18px 44px rgba(15,23,42,.16);
  transition: transform .7s cubic-bezier(.22,1,.36,1), opacity .7s cubic-bezier(.22,1,.36,1);
}
.mentor-stage[data-drag="1"] .mentor-card { transition: none; }

/* ---------- how it works ---------- */
.step-line { transform: scaleX(0); transition: transform 1.4s ease-out .2s; }
.step { transition: transform .35s ease-out; }
.step:hover, .step-on { transform: translateY(-4px); }
.step-icon { transition: transform .35s ease-out, background-color .35s, color .35s; }
.step:hover .step-icon, .step-on .step-icon { background: #4f46e5; color: #fff; transform: scale(1.1) rotate(-6deg); }
.step-on .stepnum { color: #c7d2fe !important; }

/* ---------- modals ---------- */
@keyframes modalFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes modalPop { from { opacity: 0; transform: translate3d(0,12px,0); } to { opacity: 1; transform: none; } }
.modal-fade { animation: modalFade .15s ease-out both; }
.modal-pop { animation: modalPop .2s ease-out both; }
.menu-drop { animation: swapIn .2s ease-out both; }

/* ==========================================================
   PHONES: simplified 3D
   ========================================================== */
@media (max-width: 768px) {
  .mobile-hide { display: none !important; }
  .reveal { transform: translate3d(0, 10px, 0); transition-duration: .4s; }

  .hero-tilt { animation: none; transform: none; }
  .zl { transform: none !important; }
  .card-sway { animation: none; }
  .eq-bar { animation: none; }

  .marquee-track { animation-duration: 40s; }
  .mentor-card { transition-duration: .5s; }
}

/* ==========================================================
   Reduced motion
   ========================================================== */
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .reveal { opacity: 1; transform: none; transition: none; }
  .hero-tilt, .card-sway, .float-a, .float-b, .float-c, .ring-a, .ring-b, .orbit-dot,
  .live-pulse, .eq-bar, .marquee-track, .swap-in, .bar-grow { animation: none !important; }
  .mentor-card, .step-line, .toggle-pill { transition: none !important; }
}
`;
