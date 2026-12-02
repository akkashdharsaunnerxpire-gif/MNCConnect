import React, { memo, useEffect, useRef, useState } from "react";
import { ArrowRight, CircleDollarSign, GraduationCap } from "lucide-react";

/* Story: two college friends walk home, talk about how to get into MNCs
   (skills, referrals, doubts) -> one remembers MNC Connect -> books an employee
   at mncconnect.com -> friendly 1:1 session -> prepares right -> placed in the
   first attempt -> "single, group or favourite employee: book yours".
   Ink sketch + colour wash. Lines are drawn by scroll.
   Props: onFind (open auth), onEarn (go to /mentor/register)

   PERFORMANCE (unchanged from the optimised version)
   - No wheel/touch preventDefault (no scroll-jacking).
   - Scroll work only runs while the story is on screen (IntersectionObserver).
   - Scene nodes cached once, only visible scenes get style writes.
   - CSS vars written only when the value changed.
   - Component is memoised so the parent's re-renders never rebuild this SVG. */
const chapters = [
  {
    tag: "Final year",
    title: "Walking home, full of doubts.",
    text: "Divya and Karthik leave college talking about one thing: MNC jobs. Which skills do we need? How do the rounds work? How does a referral even happen? Nobody has given them a straight answer.",
  },
  {
    tag: "The idea",
    title: "Then Karthik remembers MNC Connect.",
    text: "A platform where you pick any company, book its working employee for a 1:1 video session, and even join group meetings with friends. Real answers from people who are already inside.",
  },
  {
    tag: "At home",
    title: "Laptop open. mncconnect.com. Booked.",
    text: "Divya reaches home, opens her laptop, types mncconnect.com, chooses the company she wants, picks an employee and books a slot. It takes two minutes.",
  },
  {
    tag: "The session",
    title: "A friendly talk with someone inside.",
    text: "The employee is relaxed and friendly. Every doubt gets a clear answer: skills for the role, how each round works, how to explain projects and how to ask for a referral.",
  },
  {
    tag: "The advantage",
    title: "Now she knows exactly how to prepare.",
    text: "A clear skills roadmap, real interview tips, referral guidance and the confidence that comes from talking to someone who got in. No more guessing, only the right preparation.",
  },
  {
    tag: "Placed",
    title: "Placed in the very first attempt.",
    text: "Divya prepared the right way and cleared her MNC in the first attempt. You can do the same: book a single meeting, join a group meeting, or book your favourite employee by their ID. Clear your doubts and get placed.",
  },
];
const N = chapters.length;
const clamp = (v) => Math.min(Math.max(v, 0), 1);
const r3 = (v) => Math.round(v * 1000) / 1000;

function StoryScroll({ onFind = () => {}, onEarn = () => {} }) {
  const root = useRef(null);
  const barRef = useRef(null);
  const [ch, setCh] = useState(0);

  useEffect(() => {
    const el = root.current;
    const bar = barRef.current;
    if (!el) return;

    const reduce =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* minimum seconds per chapter if the user flicks the wheel very fast */
    const SEC = 0.45;

    const scenes = Array.from(el.querySelectorAll("[data-scene]")).map((node) => ({
      node,
      i: +node.dataset.scene,
      show: null,
      d: -1,
      t: -1,
      o: -1,
      p: -1,
    }));

    let raf = 0;
    let last = 0;
    let target = 0;
    let disp = 0;
    let cur = -1;
    let visible = false;

    const put = (s, key, value) => {
      if (s[key] !== value) {
        s[key] = value;
        s.node.style.setProperty("--" + key, value);
      }
    };

    const apply = (p) => {
      if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;

      for (let k = 0; k < scenes.length; k++) {
        const s = scenes[k];
        const l = clamp(p * N - s.i);
        const o = r3(
          Math.min(
            s.i === 0 ? 1 : clamp(l / 0.08),
            s.i === N - 1 ? 1 : clamp((1 - l) / 0.08)
          )
        );
        const show = o > 0.001;

        if (show !== s.show) {
          s.show = show;
          s.node.style.display = show ? "" : "none";
        }
        if (!show) continue;

        /* scene 0 is already fully drawn when the page opens;
           later scenes draw their lines first, then colour/text fades in */
        if (s.i === 0) {
          put(s, "d", 1);
          put(s, "t", 1);
        } else {
          put(s, "d", r3(clamp(l / 0.35)));
          put(s, "t", r3(clamp((l - 0.25) / 0.15)));
        }
        put(s, "o", o);
        put(s, "p", r3(p));
      }

      const c = Math.min(Math.floor(p * N), N - 1);
      if (c !== cur) {
        cur = c;
        setCh(c);
      }
    };

    const tick = (t) => {
      raf = 0;
      const dt = Math.min((t - last) / 1000 || 0.016, 0.05);
      last = t;
      const diff = target - disp;
      const max = dt / (SEC * N);
      disp += reduce
        ? diff
        : Math.max(-max, Math.min(max, diff * Math.min(1, dt * 10)));
      apply(disp);
      if (Math.abs(target - disp) > 0.0004) {
        raf = requestAnimationFrame(tick);
      } else if (disp !== target) {
        disp = target;
        apply(disp);
      }
    };

    const measure = () => {
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      target = span > 0 ? clamp(-r.top / span) : 0;
    };

    const kick = () => {
      measure();
      if (!visible) {
        /* off-screen: just snap, no animation loop */
        disp = target;
        apply(disp);
        return;
      }
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      if (visible) kick();
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              visible = entry.isIntersecting;
              kick();
            },
            { rootMargin: "100px 0px 100px 0px" }
          )
        : null;

    if (io) io.observe(el);
    else visible = true;

    kick();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", kick, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", kick);
      if (io) io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const goTo = (i) => {
    const el = root.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top + ((el.offsetHeight - window.innerHeight) * (i + 0.5)) / N,
      behavior: "smooth",
    });
  };

  const c = chapters[ch];

  return (
    <section id="story" ref={root} className="story-root relative z-10">
      <style>{CSS}</style>
      <div className="story-sticky">
        <div className="mx-auto grid h-full max-w-[1760px] grid-rows-[auto_1fr] gap-3 px-5 pb-4 pt-2 sm:px-8 lg:grid-cols-[.5fr_1.5fr] lg:grid-rows-1 lg:items-center lg:gap-6 lg:px-8">
          <div>
            <div key={ch} className="story-swap">
              <div className="story-hand text-2xl text-indigo-600">{c.tag}</div>
              <h2 className="mt-1 text-3xl font-black leading-[1.05] tracking-tight text-slate-900 sm:text-4xl xl:text-[2.6rem]">
                {c.title}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                {c.text}
              </p>
              {ch === N - 1 && (
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={onFind}
                    className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"
                  >
                    <GraduationCap size={17} /> Find an MNC Employee <ArrowRight size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={onEarn}
                    className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-emerald-400"
                  >
                    <CircleDollarSign size={17} className="text-emerald-600" /> Become a Paid Employee
                  </button>
                </div>
              )}
              {ch === 0 && (
                <div className="story-hand mt-4 text-lg text-slate-400">scroll to follow their story ↓</div>
              )}
            </div>
            <div className="mt-5 hidden gap-2 lg:flex">
              {chapters.map((x, i) => (
                <button
                  key={x.tag}
                  type="button"
                  aria-label={x.tag}
                  onClick={() => goTo(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    ch === i ? "w-10 bg-indigo-600" : "w-4 bg-slate-300 hover:bg-slate-400"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="story-persp">
            <div className="story-card">
              <svg
                viewBox="0 0 800 520"
                className="h-full w-full"
                role="img"
                aria-label="Ink sketch story of two college friends discussing how to get into MNCs, finding MNC Connect, booking an employee session and getting placed in the first attempt"
              >
                <Ground />

                {/* 0: walking home from college, full of doubts */}
                <g data-scene="0" className="sc" style={{ "--d": 1, "--t": 1, "--o": 1 }}>
                  <Campus />
                  <text x="605" y="232" textAnchor="middle" className="tx" style={{ fontSize: 20 }}>COLLEGE</text>
                  <Person x={150} hair="f" shirt="#c7d2fe" gaze={1} l={[-34, -150]} r={[40, -160]} />
                  <Person x={290} hair="m" shirt="#a7f3d0" gaze={-1} talk l={[-30, -150]} r={[60, -230]} />
                  <Bubble x={30} y={18} w={260} lines={["How do people even", "get into MNCs?"]} tx={150} />
                  <Bubble x={320} y={18} w={400} lines={["Which skills? How do rounds work?", "What about referrals? So many doubts!"]} tx={300} />
                </g>

                {/* 1: Karthik remembers MNC Connect */}
                <g data-scene="1" className="sc">
                  <Person x={150} hair="f" shirt="#c7d2fe" gaze={1} talk l={[-34, -150]} r={[40, -160]} />
                  <Person x={290} hair="m" shirt="#a7f3d0" gaze={-1} talk l={[-30, -150]} r={[60, -262]} />
                  <Bubble x={20} y={18} w={240} lines={["Can we join group", "meetings too?"]} tx={150} />
                  <Bubble x={280} y={18} w={430} lines={["Yes! Use MNC Connect. Talk to any", "company's employee, 1:1 or in a group."]} tx={300} />
                  <S d="M450,160 h320 v240 h-320z" f="#eef2ff" />
                  <rect x="480" y="182" width="48" height="48" rx="12" fill="#6366f1" className="fillin" />
                  <text x="504" y="217" textAnchor="middle" className="tx" style={{ fontSize: 30, fill: "#fff", fontWeight: 700 }}>M</text>
                  <text x="544" y="214" className="tx" style={{ fontSize: 28, fontWeight: 700 }}>MNC Connect</text>
                  {[["ZOHO", 480], ["TCS", 560], ["INFOSYS", 620], ["AMAZON", 480]].map(([n, x], i) => (
                    <g key={n}>
                      <rect x={x} y={i === 3 ? 292 : 252} width={n === "INFOSYS" || n === "AMAZON" ? 84 : 60} height="30" rx="9" fill="none" stroke="#111" strokeWidth="1.6" />
                      <text x={x + (n === "INFOSYS" || n === "AMAZON" ? 42 : 30)} y={i === 3 ? 313 : 273} textAnchor="middle" className="tx" style={{ fontSize: 17 }}>{n}</text>
                    </g>
                  ))}
                  <rect x="480" y="340" width="110" height="38" rx="10" fill="#6366f1" className="fillin" />
                  <text x="535" y="366" textAnchor="middle" className="tx" style={{ fontSize: 21, fill: "#fff" }}>1:1 Session</text>
                  <rect x="606" y="340" width="130" height="38" rx="10" fill="none" stroke="#10b981" strokeWidth="2" />
                  <text x="671" y="366" textAnchor="middle" className="tx" style={{ fontSize: 21, fill: "#059669" }}>Group Meet</text>
                </g>

                {/* 2: at home, types mncconnect.com and books */}
                <g data-scene="2" className="sc">
                  <Room />
                  <Desk talk={false}>
                    <g transform="translate(0 -4)">
                      <rect x="410" y="148" width="202" height="24" rx="12" fill="#fff" stroke="#111" strokeWidth="1.5" />
                      <text x="511" y="165" textAnchor="middle" className="tx" style={{ fontSize: 17, fill: "#4f46e5" }}>mncconnect.com</text>
                      <rect x="410" y="182" width="98" height="26" rx="8" fill="#6366f1" className="fillin" />
                      <text x="459" y="201" textAnchor="middle" className="tx" style={{ fontSize: 16, fill: "#fff" }}>1:1 Single</text>
                      <rect x="514" y="182" width="98" height="26" rx="8" fill="none" stroke="#111" strokeWidth="1.5" />
                      <text x="563" y="201" textAnchor="middle" className="tx" style={{ fontSize: 16 }}>Group</text>
                      <rect x="410" y="216" width="202" height="46" rx="10" fill="none" stroke="#111" strokeWidth="1.5" />
                      <circle cx="436" cy="239" r="13" fill="#fde68a" stroke="#111" strokeWidth="1.5" />
                      <text x="458" y="235" className="tx" style={{ fontSize: 17 }}>Rahul · Tech Lead</text>
                      <text x="458" y="254" className="tx" style={{ fontSize: 15, fill: "#4f46e5" }}>TCS · 4.9 ★ · Tomorrow 7 PM</text>
                      <rect x="410" y="270" width="202" height="24" rx="8" fill="#10b981" className="fillin" />
                      <text x="511" y="288" textAnchor="middle" className="tx" style={{ fontSize: 17, fill: "#fff", fontWeight: 700 }}>Booked ✓</text>
                    </g>
                  </Desk>
                  <Bubble x={40} y={18} w={320} lines={["mncconnect.com… found it!", "Booking Rahul from TCS."]} tx={250} />
                </g>

                {/* 3: the friendly video session */}
                <g data-scene="3" className="sc">
                  <Room notes />
                  <Desk talk>
                    <g transform="translate(0 -10)">
                      {[["Rahul", 412, "m", "#fcd34d"], ["Divya", 512, "f", "#c7d2fe"]].map(([n, x, h, col]) => (
                        <g key={n}>
                          <rect x={x} y="162" width="96" height="112" rx="8" fill="#f8fafc" stroke="#111" strokeWidth="1.5" />
                          <path d={`M${x + 14},274 Q${x + 48},222 ${x + 82},274Z`} fill={col} stroke="#111" strokeWidth="1.5" />
                          <circle cx={x + 48} cy="214" r="20" fill="#f3cfb0" stroke="#111" strokeWidth="1.5" />
                          <path d={h === "f" ? `M${x + 28},212 Q${x + 26},190 ${x + 48},190 Q${x + 70},190 ${x + 68},212 L${x + 74},240 L${x + 66},236 Q${x + 60},204 ${x + 48},202 Q${x + 36},204 ${x + 30},236 L${x + 22},240Z` : `M${x + 28},210 Q${x + 28},190 ${x + 48},192 Q${x + 68},190 ${x + 68},210 Q${x + 58},200 ${x + 48},200 Q${x + 38},200 ${x + 28},210Z`} fill="#27272f" />
                          <circle cx={x + 42} cy="214" r="1.8" fill="#111" /><circle cx={x + 54} cy="214" r="1.8" fill="#111" />
                          <path d={`M${x + 43},224 q5,4 10,0`} fill="none" stroke="#111" strokeWidth="1.4" />
                          <text x={x + 48} y="268" textAnchor="middle" className="tx" style={{ fontSize: 14 }}>{n}</text>
                        </g>
                      ))}
                      <text x="510" y="292" textAnchor="middle" className="tx" style={{ fontSize: 15, fill: "#059669" }}>● live · 00:42</text>
                    </g>
                  </Desk>
                  <Bubble x={400} y={14} w={350} lines={["Relax and ask me anything.", "I'll guide you step by step."]} tx={520} />
                  <Bubble x={30} y={18} w={320} lines={["Now I understand the skills,", "rounds and referrals!"]} tx={250} />
                </g>

                {/* 4: the advantages, she knows how to prepare */}
                <g data-scene="4" className="sc">
                  <Person x={110} hair="f" shirt="#c7d2fe" gaze={1} talk l={[-34, -150]} r={[40, -160]} />
                  <Person x={240} hair="m" shirt="#a7f3d0" gaze={-1} l={[-30, -150]} r={[30, -160]} />
                  <Bubble x={20} y={18} w={310} lines={["Now I know exactly how", "to prepare. Let's go!"]} tx={130} />
                  <S d="M340,110 h430 v310 h-430z" f="#f0fdf4" />
                  <text x="555" y="152" textAnchor="middle" className="tx" style={{ fontSize: 30, fontWeight: 700, fill: "#4f46e5" }}>What Divya gained</text>
                  <S d="M440,166 h230" />
                  {["Clear skills roadmap", "Real interview tips", "Referral guidance", "Confidence and clarity"].map((t, i) => (
                    <text key={t} x="375" y={216 + i * 52} className="tx" style={{ fontSize: 26 }}>
                      <tspan fill="#059669">✓ </tspan>{t}
                    </text>
                  ))}
                  <S d="M375,414 h360" c="g" />
                </g>

                {/* 5: placed */}
                <g data-scene="5" className="sc">
                  <S d="M560,120 h190 v336 h-190z M560,170 h190 M590,200 h22 v26 h-22z M645,200 h22 v26 h-22z M700,200 h22 v26 h-22z M590,255 h22 v26 h-22z M645,255 h22 v26 h-22z M700,255 h22 v26 h-22z M645,390 h22 v66 h-22z" f="#eef2ff" />
                  <text x="655" y="156" textAnchor="middle" className="tx" style={{ fontSize: 28, fontWeight: 700 }}>TCS</text>
                  <Person x={160} hair="m" shirt="#a7f3d0" gaze={1} l={[6, -170]} r={[-6, -172]} />
                  <Person x={300} hair="f" shirt="#c7d2fe" gaze={-1} talk l={[-34, -140]} r={[56, -282]} />
                  <S d="M346,100 h122 v150 h-122z M362,134 h90 M362,158 h60 M362,182 h90 M362,206 h50" f="#fff" />
                  <text x="407" y="124" textAnchor="middle" className="tx" style={{ fontSize: 18, fill: "#4f46e5" }}>Offer letter</text>
                  <Bubble x={50} y={18} w={270} lines={["Placed in my very", "first attempt!"]} tx={290} />
                  <S d="M480,26 h300 v84 h-300z" f="#ecfdf5" />
                  <text x="630" y="62" textAnchor="middle" className="tx" style={{ fontSize: 22, fontWeight: 700, fill: "#059669" }}>Single, group or favourite</text>
                  <text x="630" y="92" textAnchor="middle" className="tx" style={{ fontSize: 22 }}>Book your employee. Get placed.</text>
                  {[[120, 130], [505, 150], [520, 320], [60, 240], [450, 360]].map(([x, y], i) => (
                    <circle key={i} cx={x} cy={y} r="5" fill={i % 2 ? "#6366f1" : "#10b981"} className="fillin confetti" style={{ animationDelay: `${i * 0.35}s` }} />
                  ))}
                </g>

                {[[100, -20, 0], [330, -40, 3], [560, -10, 6], [700, -60, 2]].map(([x, y, d], i) => (
                  <ellipse key={i} cx={x} cy={y} rx="6" ry="3" fill="#fbbf24" className="leaf" style={{ animationDelay: `${d}s`, animationDuration: `${11 + i}s` }} />
                ))}
              </svg>
            </div>
          </div>
        </div>
        <div ref={barRef} className="story-bar" aria-hidden="true" />
      </div>
    </section>
  );
}

export default memo(StoryScroll);

/* ---------- drawing helpers ---------- */
const S = ({ d, f, c = "" }) => (
  <>
    {f && <path d={d} fill={f} className="fillin" />}
    <path d={d} pathLength="1" className={`ink ${c}`} />
  </>
);

function Ground() {
  const tufts = [60, 130, 215, 290, 380, 470, 545, 620, 700, 760]
    .map((x) => `M${x},456 l-3,-9 M${x},456 l1,-12 M${x},456 l5,-8`)
    .join(" ");
  return (
    <g style={{ "--d": 1 }}>
      <path className="ink g" pathLength="1" d="M20,456 H780" />
      <path className="ink g" pathLength="1" d={tufts} />
    </g>
  );
}

function Campus() {
  const win = [];
  [460, 510, 650, 700].forEach((x) => [226, 286, 346].forEach((y) => win.push(`M${x},${y} h26 v38 h-26z`)));
  return (
    <g className="par">
      <S d="M440,200 H770 V456 H440z" f="#eef2ff" c="g" />
      <S d="M570,120 H630 V200 M562,120 L600,86 L638,120z" f="#e0e7ff" c="g" />
      <S d="M584,152 a16,16 0 1,0 32,0 a16,16 0 1,0 -32,0 M600,152 v-10 M600,152 h8" c="g" />
      <S d={win.join(" ")} c="g" />
      <S d="M572,456 V400 a28,28 0 0 1 56,0 V456" c="g" />
    </g>
  );
}

function Room({ notes = false }) {
  const tips = ["Skills the role needs", "How the rounds work", "Projects & resume", "How to ask referral"];
  return (
    <g>
      {notes ? (
        <g>
          <S d="M40,112 h176 v182 h-176z" f="#fef9c3" />
          <text x="128" y="138" textAnchor="middle" className="tx" style={{ fontSize: 20, fontWeight: 700, fill: "#4f46e5" }}>Tips from Rahul</text>
          {tips.map((t, i) => (
            <text key={t} x="52" y={170 + i * 30} className="tx" style={{ fontSize: 16 }}>✓ {t}</text>
          ))}
        </g>
      ) : (
        <S d="M50,130 h150 v150 h-150z M125,130 V280 M50,205 H200" f="#e0f2fe" c="g" />
      )}
      <S d="M640,120 h130 M640,150 h130 M652,120 v-34 h14 v34 M672,120 v-26 h14 v26 M692,120 v-40 h14 v40" c="g" />
      <S d="M700,456 h50 l-7,-40 h-36z" f="#fcd34d" />
      <S d="M725,416 Q700,370 724,336 Q750,370 725,416 M725,416 Q760,396 780,372 Q760,372 735,404 M725,416 Q690,400 672,376 Q700,376 716,404" f="#bbf7d0" />
    </g>
  );
}

function Desk({ children, talk }) {
  return (
    <g>
      <S d="M222,236 V336 H318 M230,336 V456" />
      <Person x={270} sit hair="f" shirt="#c7d2fe" gaze={1} talk={talk} l={[124, -182]} r={[132, -184]} />
      <S d="M350,300 H760 M370,300 V456 M740,300 V456 M380,300 H640 M400,140 h222 v160 h-222z" />
      <S d="M672,300 v-26 h22 v26z M694,284 q10,2 0,10" f="#fecaca" />
      {children}
    </g>
  );
}

function Bubble({ x, y, w, lines, tx }) {
  const h = 28 + lines.length * 28;
  return (
    <g className="bub">
      <rect x={x} y={y} width={w} height={h} rx="16" fill="#fff" stroke="#111" strokeWidth="2" />
      <path d={`M${tx - 12},${y + h} l10,22 l16,-22`} fill="#fff" stroke="#111" strokeWidth="2" strokeLinejoin="round" />
      {lines.map((t, i) => (
        <text key={t} x={x + w / 2} y={y + 34 + i * 28} textAnchor="middle" className="tx" style={{ fontSize: 23 }}>{t}</text>
      ))}
    </g>
  );
}

/* Two-bone arm: shoulder -> elbow -> hand, so every gesture looks natural. */
function arm(sx, sy, [hx, hy]) {
  const L1 = 62, L2 = 55;
  const dx = hx - sx, dy = hy - sy;
  const m = Math.min(Math.hypot(dx, dy) || 1, L1 + L2 - 1);
  const a = Math.atan2(dy, dx);
  const c = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + m * m - L2 * L2) / (2 * L1 * m))));
  const e = [a + c, a - c].map((t) => [sx + L1 * Math.cos(t), sy + L1 * Math.sin(t)]).sort((p, q) => q[1] - p[1])[0];
  return { e, h: [sx + m * Math.cos(a), sy + m * Math.sin(a)] };
}

/* Arm is defined at module level (not inside Person) so React doesn't
   remount every arm on each render. */
function Arm({ A, s, swing, shirt, skin }) {
  return (
    <g>
      <path d={`M${s},-246 L${A.e[0]},${A.e[1]}`} stroke={shirt} strokeWidth="16" strokeLinecap="round" fill="none" className="fillin" />
      <path d={`M${A.e[0]},${A.e[1]} L${A.h[0]},${A.h[1]}`} stroke={skin} strokeWidth="11" strokeLinecap="round" fill="none" className="fillin" />
      <S d={`M${s},-246 L${A.e[0]},${A.e[1]} L${A.h[0]},${A.h[1]}`} />
      <circle cx={A.h[0]} cy={A.h[1]} r="6" fill={skin} className="fillin" />
      {swing && (
        <animateTransform
          attributeName="transform"
          type="rotate"
          values={`0 ${s} -246;5 ${s} -246;-3 ${s} -246;0 ${s} -246`}
          dur="2.2s"
          repeatCount="indefinite"
        />
      )}
    </g>
  );
}

function Person({ x, y = 456, sit = false, hair = "m", shirt = "#c7d2fe", pants = "#64748b", skin = "#f3cfb0", hairC = "#27272f", l = [-44, -140], r = [44, -140], gaze = 0, talk = false }) {
  const R = arm(38, -246, r), Lf = arm(-38, -246, l);
  const torso = "M-38,-246 Q-46,-196 -29,-150 L29,-150 Q46,-196 38,-246 Q0,-258 -38,-246Z";
  const legs = sit
    ? "M-29,-124 Q-32,-98 -28,-94 L-26,-6 L-5,-6 L-4,-92 Q0,-96 4,-92 L5,-6 L26,-6 L28,-94 Q32,-98 29,-124Z"
    : "M-29,-152 L-26,-6 L-5,-6 L-2,-112 L2,-112 L5,-6 L26,-6 L29,-152Z";
  return (
    <g transform={`translate(${x} ${y})`}>
      <S d={legs} f={pants} />
      {!sit && <S d="M-27,-8 L-6,-8 L-2,0 L-36,0 Q-36,-6 -27,-8Z M27,-8 L6,-8 L2,0 L36,0 Q36,-6 27,-8Z" f="#1e293b" />}
      <g transform={sit ? "translate(0 28)" : undefined}>
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -1.6;0 0" dur="4s" repeatCount="indefinite" />
          {hair === "f" && <S d="M-20,-292 Q-25,-324 0,-324 Q25,-324 20,-292 Q29,-250 21,-228 Q9,-238 11,-270 L-11,-270 Q-9,-238 -21,-228 Q-29,-250 -20,-292Z" f={hairC} />}
          <Arm A={Lf} s={-38} shirt={shirt} skin={skin} />
          <S d={torso} f={shirt} />
          <S d="M-9,-256 L0,-238 L9,-256 M-5,-252 L0,-206 L5,-252 M-8,-206 h16 v20 h-16z" f="#fff" />
          <Arm A={R} s={38} swing={talk} shirt={shirt} skin={skin} />
          <path d="M-8,-272 h16 v18 h-16z" fill={skin} className="fillin" />
          <g>
            <animateTransform attributeName="transform" type="rotate" values="0 0 -262;2.5 0 -262;0 0 -262;-2 0 -262;0 0 -262" dur={`${4 + (x % 3)}s`} repeatCount="indefinite" />
            <circle cx="-17" cy="-288" r="3.4" fill={skin} className="fillin" /><circle cx="17" cy="-288" r="3.4" fill={skin} className="fillin" />
            <S d="M-17,-290 a17,21 0 1,0 34,0 a17,21 0 1,0 -34,0Z" f={skin} />
            <S d={hair === "f" ? "M-19,-296 Q-12,-314 0,-312 Q14,-314 19,-296 Q10,-304 -2,-304 Q-12,-302 -19,-296Z" : "M-19,-298 Q-20,-322 0,-320 Q20,-322 19,-298 Q10,-308 0,-306 Q-10,-308 -19,-298Z"} f={hairC} />
            <g transform={`translate(${gaze * 3} 0)`}>
              <ellipse cx="-6" cy="-290" rx="2.2" ry="2.6" fill="#111" className="fillin blink" />
              <ellipse cx="6" cy="-290" rx="2.2" ry="2.6" fill="#111" className="fillin blink" />
              <S d="M-10,-297 q4,-3 8,-.5 M2,-297.5 q4,-2.5 8,.5 M1,-289 l-2,8 h4 M-5,-277 q5,4 10,0" />
              {talk && <ellipse cx="0" cy="-276" rx="3.4" ry="2" fill="#9f1239" className="fillin mouth" />}
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap');
.story-root { height: 580vh; padding-top: 5rem; }
.story-sticky { position: sticky; top: 4rem; height: calc(100vh - 4rem); height: calc(100svh - 4rem); overflow: hidden; }
.story-hand, .tx { font-family: Caveat, "Segoe Print", cursive; }
.story-persp { min-height: 0; height: 100%; display: flex; align-items: center; justify-content: center; }
.story-card {
  width: min(100%, calc((100svh - 6.5rem) * 1.5385)); aspect-ratio: 800 / 520; background: #fff; border: 2px solid #111; border-radius: 22px;
  box-shadow: 8px 8px 0 #c7d2fe; overflow: hidden; contain: layout paint style;
}
.ink { fill: none; stroke: #111; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round;
  stroke-dasharray: 1 1.1; stroke-dashoffset: calc(1.02 - var(--d, 0) * 1.02); }
.ink.g { stroke: #94a3b8; stroke-width: 1.8; }
.sc { opacity: var(--o, 0); }
.fillin, .tx, .bub { opacity: var(--t, 0); }
.tx { fill: #111; }
.par { transform: translateX(calc(var(--p, 0) * -26px)); }
.blink { transform-box: fill-box; transform-origin: center; animation: blink 4.5s infinite; }
@keyframes blink { 0%,94%,100% { transform: scaleY(1); } 97% { transform: scaleY(.1); } }
.mouth { transform-box: fill-box; transform-origin: center; animation: talk .42s ease-in-out infinite alternate; }
@keyframes talk { from { transform: scaleY(.3); } to { transform: scaleY(1.5); } }
.confetti { animation: pop 2s ease-in-out infinite; }
@keyframes pop { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }
.leaf { animation: leaf 12s linear infinite; opacity: .75; }
@keyframes leaf { from { transform: translate(0,0) rotate(0); } to { transform: translate(-90px,560px) rotate(300deg); } }
.story-swap { animation: sswap .4s ease-out both; }
@keyframes sswap { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.story-bar { position: absolute; left: 0; bottom: 0; height: 3px; width: 100%; transform-origin: left; transform: scaleX(0); will-change: transform;
  background: linear-gradient(90deg, #6366f1, #10b981); }
@media (max-width: 1023px) {
  .story-root { height: 540vh; }
  .story-card { width: min(100%, calc((100svh - 17rem) * 1.5385)); box-shadow: 5px 5px 0 #c7d2fe; }
}
@media (prefers-reduced-motion: reduce) {
  .blink, .mouth, .confetti, .leaf, .story-swap { animation: none; }
  .par { transform: none; }
}
`;