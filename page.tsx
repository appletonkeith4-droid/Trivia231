"use client";

import { useEffect, useState } from "react";
import { BANK, LEVELS, type Level } from "./questions";

type Item = {
  level: Level;
  q: string;
  ans: string;
  opts: string[];
  fact: string;
  fixed?: boolean;
};

const POINTS = 5;
const SECS = 15;

const ITEMS: Record<string, Item[]> = {};

for (const c of Object.keys(BANK)) {
  ITEMS[c] = BANK[c].map((r): Item => ({
    level: r[0],
    q: r[1],
    ans: r[2],
    opts: [r[2], r[3], r[4], r[5]],
    fact: r[6],
  }));
}

const CATS = Object.keys(ITEMS);
const ALL = CATS.flatMap((c) => ITEMS[c]);

function seeded(seed: string) {
  let h = 1779033703 ^ seed.length;

  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }

  let a = h >>> 0;

  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(a: T[], rnd: () => number = Math.random): T[] {
  const b = [...a];

  for (let k = b.length - 1; k > 0; k--) {
    const j = Math.floor(rnd() * (k + 1));
    [b[k], b[j]] = [b[j], b[k]];
  }

  return b;
}

// Liberian flag
const STRIPE = 100 / 11;
const CANTON = STRIPE * 6;

const STAR = Array.from({ length: 10 }, (_, k) => {
  const a = ((-90 + k * 36) * Math.PI) / 180;
  const r = k % 2 ? 7.3 : 19;

  return (
    (CANTON / 2 + r * Math.cos(a)).toFixed(2) +
    "," +
    (CANTON / 2 + r * Math.sin(a)).toFixed(2)
  );
}).join(" ");

function LiberiaFlag() {
  return (
    <svg
      viewBox="0 0 190 100"
      className="h-9 w-auto shrink-0 rounded-sm ring-1 ring-white/20"
      role="img"
      aria-label="Flag of Liberia"
    >
      {Array.from({ length: 11 }, (_, n) => (
        <rect
          key={n}
          x="0"
          y={n * STRIPE}
          width="190"
          height={STRIPE + 0.2}
          fill={n % 2 === 0 ? "#BF0A30" : "#FFFFFF"}
        />
      ))}

      <rect x="0" y="0" width={CANTON} height={CANTON} fill="#002868" />
      <polygon points={STAR} fill="#FFFFFF" />
    </svg>
  );
}

const INTROS = [
  ["Ah ask you small:", "Eh you know this one?", "Easy one, my people:"],
  ["Listen small:", "Teh me this one:", "Let we see:"],
  ["These ones hard hard oh:", "Think good oh:", "Now we dey on course:"],
];

export default function Page() {
  const [view, setView] = useState<"home" | "level" | "quiz" | "result">("home");
  const [mode, setMode] = useState<"cat" | "daily">("cat");
  const [cat, setCat] = useState("");
  const [lvlName, setLvlName] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [opts, setOpts] = useState<string[][]>([]);
  const [i, setI] = useState(0);
  const [marks, setMarks] = useState<("ok" | "no")[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [best, setBest] = useState<Record<string, number>>({});
  const [timed, setTimed] = useState(false);
  const [left, setLeft] = useState(SECS);
  const [today, setToday] = useState("");
  const [daily, setDaily] = useState<{ date: string; points: number } | null>(null);

  useEffect(() => {
    setToday(new Date().toLocaleDateString("en-CA"));

    try {
      setBest(JSON.parse(localStorage.getItem("lib3-best") || "{}"));
      setDaily(JSON.parse(localStorage.getItem("lib3-daily") || "null"));
    } catch {}
  }, []);

  const right = marks.filter((m) => m === "ok").length;
  const wrong = marks.length - right;
  const points = (right - wrong) * POINTS;

  let streak = 0;

  for (let k = marks.length - 1; k >= 0 && marks[k] === "ok"; k--) {
    streak++;
  }

  const dailyDone = daily !== null && daily.date === today;

  function begin(
    pool: Item[],
    name: string,
    m: "cat" | "daily",
    rnd: () => number = Math.random
  ) {
    const chosen = m === "daily" ? pool : shuffle(pool);

    setMode(m);
    setLvlName(name);
    setItems(chosen);
    setOpts(chosen.map((it) => (it.fixed ? it.opts : shuffle(it.opts, rnd))));
    setI(0);
    setMarks([]);
    setPicked(null);
    setLeft(SECS);
    setView("quiz");
  }

  function startLevel(level: Level | "all") {
    const pool =
      level === "all"
        ? ITEMS[cat]
        : ITEMS[cat].filter((q) => q.level === level);

    begin(
      pool,
      level === "all" ? "All levels" : LEVELS[level],
      "cat"
    );
  }

  function startDaily() {
    if (!today) return;

    const pool = shuffle(ALL, seeded(today)).slice(0, 10);

    setCat("Daily Challenge");
    begin(pool, "Daily", "daily", seeded(today + "-options"));
  }

  function answer(a: string) {
    if (picked !== null) return;

    setPicked(a);
    setMarks((previous) => [
      ...previous,
      a === items[i].ans ? "ok" : "no",
    ]);
  }

  function next() {
    if (i + 1 < items.length) {
      setI(i + 1);
      setPicked(null);
      setLeft(SECS);
      return;
    }

    try {
      if (mode === "daily") {
        const d = { date: today, points };

        setDaily(d);
        localStorage.setItem("lib3-daily", JSON.stringify(d));
      } else {
        const key = cat + " | " + lvlName;

        if (best[key] === undefined || points > best[key]) {
          const nb = { ...best, [key]: points };

          setBest(nb);
          localStorage.setItem("lib3-best", JSON.stringify(nb));
        }
      }
    } catch {}

    setView("result");
  }

  useEffect(() => {
    if (view !== "quiz" || !timed || picked !== null) return;

    if (left <= 0) {
      answer("__timeout__");
      return;
    }

    const t = setTimeout(() => setLeft((l) => l - 1), 1000);

    return () => clearTimeout(t);
  }, [view, timed, picked, left]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (view !== "quiz" || picked !== null || !opts[i]) return;

      const n = parseInt(e.key, 10);

      if (n >= 1 && n <= opts[i].length) {
        answer(opts[i][n - 1]);
      }
    };

    window.addEventListener("keydown", h);

    return () => window.removeEventListener("keydown", h);
  }, [view, picked, i, opts, marks]);

  function share() {
    const what =
      mode === "daily" ? "the Daily Challenge" : cat + " (" + lvlName + ")";

    const message = `Lib3via: I get ${points} points on ${what}, ${right}/${items.length} right. Let we see if you can beat me! ${window.location.origin}`;

    window.open(
      "https://wa.me/?text=" + encodeURIComponent(message),
      "_blank"
    );
  }

  // Scores, counters and timers use a font with slashed zeros (#7)
  const num = "font-mono slashed-zero tabular-nums";

  // Cards hold several lines of text, so they are allowed to wrap
  const card =
    "group min-h-[105px] w-full whitespace-normal rounded-2xl border border-border bg-card p-5 text-left transition-[translate,background-color,border-color] duration-200 hover:-translate-y-1 hover:border-liberia-red hover:bg-card-raised";

  const primary =
    "min-h-[64px] w-full rounded-2xl bg-liberia-red px-6 py-4 text-lg font-extrabold text-foreground shadow-flag-red transition-[scale,background-color] hover:bg-liberia-red-deep active:scale-[0.98]";

  const ghost =
    "mt-3 min-h-[58px] w-full rounded-2xl border border-border bg-card px-5 py-4 text-base font-bold text-foreground transition-colors hover:border-foreground";

  const dim = "text-navy-200";

  const bar = (
    <div className="mb-7 flex h-3.5 w-full gap-1" aria-hidden="true">
      {items.map((_, k) => (
        <i
          key={k}
          className={
            "min-w-0 flex-1 rounded-full transition-colors " +
            (marks[k] === "ok"
              ? "bg-liberia-green"
              : marks[k] === "no"
                ? "bg-liberia-red"
                : k === i && view === "quiz"
                  ? "bg-foreground"
                  : "bg-navy-700")
          }
        />
      ))}
    </div>
  );

  const logo = (
    <div className="flex items-center gap-3">
      <LiberiaFlag />
      <div>
        <div className="text-3xl font-black tracking-tight text-foreground sm:text-4xl">
          Lib<span className="text-liberia-red-light">3</span>via
        </div>
        <div className="text-sm font-bold text-navy-300">
          Liberia in every question
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-svh w-full bg-background font-sans text-base leading-relaxed text-foreground">
      <header className="border-b border-navy-800 bg-navy-900">
        <div className="page-column flex items-center justify-between py-5">
          {logo}
          <div className="hidden rounded-full border border-border px-4 py-2 text-sm font-bold uppercase tracking-wider text-navy-200 sm:block">
            🇱🇷 The Liberian Trivia Experience
          </div>
        </div>
      </header>

      <main className="page-column min-h-[calc(100svh-90px)] py-7 sm:py-10 lg:py-12">

        {view === "home" && (
          <div>
            <section className="mb-8 rounded-3xl border border-border bg-card bg-glow-blue p-6 sm:p-10 lg:p-14">
              <div>
                <span className="mb-5 inline-flex rounded-full border border-liberia-red/40 bg-liberia-red/10 px-4 py-2 text-sm font-bold uppercase tracking-widest text-foreground">
                  🇱🇷 Made for Liberia
                </span>

                <h1 className="max-w-4xl text-4xl font-black leading-[1.1] tracking-tight sm:text-5xl lg:text-7xl">
                  Whole day you love Liberia,
                  <span className="text-liberia-red-light"> kan prove it here!</span>
                </h1>

                <p className="mt-6 max-w-2xl text-base text-navy-200 sm:text-lg">
                  Test what you know about Liberia. Challenge yourself, earn
                  points, and show everybody how much you know.
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <span className="rounded-full bg-liberia-green/20 px-4 py-2 text-sm font-bold text-liberia-green-light">
                    +{POINTS} for correct answers
                  </span>
                  <span className="rounded-full bg-liberia-red/20 px-4 py-2 text-sm font-bold text-liberia-red-light">
                    −{POINTS} for wrong answers
                  </span>
                </div>
              </div>
            </section>

            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-liberia-red-light">
                  Choose your challenge
                </p>
                <h2 className="mt-1 text-2xl font-black sm:text-3xl">
                  Where should we start?
                </h2>
              </div>
              <p className={"text-sm " + dim}>{CATS.length} categories</p>
            </div>

            <button
              onClick={startDaily}
              disabled={dailyDone || !today}
              className="mb-5 flex min-h-[120px] w-full items-center justify-between gap-4 whitespace-normal rounded-2xl border border-liberia-red/60 bg-liberia-red/20 p-6 text-left transition-colors hover:border-liberia-red-light hover:bg-liberia-red/30 disabled:cursor-not-allowed disabled:opacity-60 sm:p-8"
            >
              <div>
                <span className="mb-2 block text-sm font-bold uppercase tracking-widest text-liberia-red-light">
                  Your daily test
                </span>
                <b className="block text-2xl font-black sm:text-3xl">
                  Daily Challenge
                </b>
                <span className="mt-1 block text-base text-navy-100">
                  {dailyDone
                    ? `Today: ${daily?.points} pts. A new set arrives tomorrow.`
                    : "10 questions. Same challenge for everyone today."}
                </span>
              </div>
              <span className="text-4xl" aria-hidden="true">🏆</span>
            </button>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CATS.map((c, n) => {
                const icons = ["🎵", "🏛️", "🍲", "📚", "🌍", "🇱🇷"];
                return (
                  <button
                    key={c}
                    onClick={() => {
                      setCat(c);
                      setView("level");
                    }}
                    className={card}
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-3xl">{icons[n % icons.length]}</span>
                      <span className="text-xl text-navy-300 transition-transform group-hover:translate-x-1">
                        →
                      </span>
                    </div>
                    <b className="block text-xl font-extrabold">{c}</b>
                    <span className={"mt-1 block text-sm " + dim}>
                      {ITEMS[c].length} questions
                    </span>
                  </button>
                );
              })}
            </div>

            <section className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <b className="block text-lg">Timed mode</b>
                  <span className={"text-base " + dim}>
                    {SECS} seconds to answer each question
                  </span>
                </div>
                <button
                  onClick={() => setTimed(!timed)}
                  aria-pressed={timed}
                  className={
                    "min-w-28 rounded-full px-6 py-3 text-sm font-extrabold transition-colors " +
                    (timed
                      ? "bg-liberia-green text-foreground"
                      : "border border-navy-600 bg-background text-navy-200")
                  }
                >
                  {timed ? "ON ✓" : "OFF"}
                </button>
              </div>
            </section>
          </div>
        )}

        {view === "level" && (
          <div>
            <button
              onClick={() => setView("home")}
              className="mb-7 text-sm font-bold text-navy-200 hover:text-foreground"
            >
              ← Back to categories
            </button>

            <p className="text-sm font-bold uppercase tracking-[0.2em] text-liberia-red-light">
              Select your difficulty
            </p>
            <h1 className="mt-2 text-4xl font-black sm:text-5xl">{cat}</h1>
            <p className={"mb-8 mt-3 text-lg " + dim}>
              Pick your level. Let we go!
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              {LEVELS.map((l, n) => (
                <button
                  key={l}
                  onClick={() => startLevel(n as Level)}
                  className={card}
                >
                  <span className="mb-3 block text-2xl">
                    {["🟢", "🟡", "🔴"][n] || "⭐"}
                  </span>
                  <b className="block text-2xl font-black">{l}</b>
                  <span className={"mt-2 block text-sm " + dim}>
                    {ITEMS[cat].filter((q) => q.level === n).length} questions
                    {" · "}Best {best[cat + " | " + l] ?? "–"} pts
                  </span>
                </button>
              ))}

              <button
                onClick={() => startLevel("all")}
                className={card + " border-liberia-red/60 sm:col-span-2"}
              >
                <span className="mb-2 block text-2xl">🔥</span>
                <b className="block text-2xl font-black">All levels</b>
                <span className={"mt-2 block text-sm " + dim}>
                  {ITEMS[cat].length} questions
                  {" · "}Best {best[cat + " | All levels"] ?? "–"} pts
                </span>
              </button>
            </div>
          </div>
        )}

        {view === "quiz" && items[i] && (
          <div className="flex min-h-[calc(100svh-180px)] flex-col">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-liberia-red-light">
                  {mode === "daily" ? "Daily Challenge" : cat}
                </p>
                <p className={"mt-1 text-sm " + dim}>
                  {mode === "daily" ? "Daily round" : lvlName}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className={"rounded-xl border border-border bg-card px-4 py-2 text-sm font-bold " + num}>
                  {i + 1} / {items.length}
                </span>
                <span className={"rounded-xl border border-border bg-card px-4 py-2 text-sm font-bold " + num}>
                  ⭐ {points} pts
                </span>
                {timed && picked === null && (
                  <span
                    className={
                      "rounded-xl border border-liberia-red/50 bg-liberia-red/15 px-4 py-2 text-sm font-bold text-liberia-red-light " +
                      num
                    }
                  >
                    ⏱ {left <= 5 ? "Hurry! " : ""}
                    {left}s left
                  </span>
                )}
              </div>
            </div>

            {bar}

            <div className="flex flex-1 flex-col">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className={"text-sm font-bold " + dim}>
                  {INTROS[items[i].level][i % 3]}
                </p>
                {streak >= 2 && (
                  <span className="rounded-full bg-liberia-green/20 px-3 py-1 text-sm font-bold text-liberia-green-light">
                    🔥 {streak} streak
                  </span>
                )}
              </div>

              <section className="mb-6 rounded-3xl border border-border bg-card bg-glow-blue p-6 shadow-xl sm:p-10 lg:p-12">
                <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-liberia-red-light">
                  Your question
                </p>
                <h2 className="break-words text-[clamp(1.75rem,4.5vw,3.25rem)] font-black leading-[1.2] tracking-tight">
                  {items[i].q}
                </h2>
              </section>

              <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {opts[i].map((o, n) => {
                  const state =
                    picked === null
                      ? "border-border bg-card hover:border-liberia-red hover:bg-card-raised"
                      : o === items[i].ans
                        ? "border-liberia-green bg-liberia-green/20"
                        : o === picked
                          ? "border-liberia-red bg-liberia-red/20"
                          : "border-border bg-card opacity-50";

                  return (
                    <button
                      key={o}
                      onClick={() => answer(o)}
                      disabled={picked !== null}
                      className={
                        "flex min-h-[82px] w-full items-center gap-4 whitespace-normal rounded-2xl border-2 px-5 py-5 text-left text-base font-bold leading-relaxed transition-colors sm:min-h-[100px] sm:px-7 sm:text-lg " +
                        state
                      }
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-700 text-sm font-black text-foreground">
                        {String.fromCharCode(65 + n)}
                      </span>
                      <span className="break-words">{o}</span>
                      {picked !== null && o === items[i].ans && (
                        <span className="ml-auto text-xl text-liberia-green-light" aria-hidden="true">
                          ✓
                        </span>
                      )}
                      {picked !== null && o === picked && o !== items[i].ans && (
                        <span className="ml-auto text-xl text-liberia-red-light" aria-hidden="true">
                          ✕
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div role="status" aria-live="polite">
                {picked !== null && (
                  <div className="rounded-2xl border border-border bg-card p-5 sm:p-7">
                    <p
                      className={
                        "mb-3 text-lg font-black " +
                        (picked === items[i].ans
                          ? "text-liberia-green-light"
                          : "text-liberia-red-light")
                      }
                    >
                      {picked === items[i].ans
                        ? "Da true! +" + POINTS + " points."
                        : picked === "__timeout__"
                          ? "Time fini. −" + POINTS + " points."
                          : "Ah-ah, no so. −" + POINTS + " points."}
                    </p>

                    <p className={"mb-5 text-base leading-relaxed " + dim}>
                      {items[i].fact}
                    </p>

                    <button onClick={next} autoFocus className={primary}>
                      {i + 1 < items.length
                        ? "Next question →"
                        : "See my score →"}
                    </button>
                  </div>
                )}
              </div>

              <button
                onClick={() =>
                  setView(mode === "daily" ? "home" : "level")
                }
                className="mt-6 self-start rounded-lg px-2 py-2 text-sm font-bold text-navy-300 underline underline-offset-4 hover:text-foreground"
              >
                Quit this round
              </button>
            </div>
          </div>
        )}

        {view === "result" && (
          <div className="max-w-3xl">
            {bar}

            <section className="rounded-3xl border border-border bg-card bg-glow-blue p-7 text-center sm:p-12">
              <span className="text-5xl">🏆</span>
              <p className="mt-5 text-sm font-bold uppercase tracking-[0.2em] text-liberia-red-light">
                {mode === "daily" ? "Daily Challenge" : cat + " · " + lvlName}
              </p>

              <h1 className="mt-3 text-4xl font-black sm:text-5xl">
                Round complete!
              </h1>

              <div className={"my-7 text-7xl font-black tracking-tight text-liberia-red-light sm:text-8xl " + num}>
                {points}
              </div>

              <p className="text-lg font-bold">Points out of {items.length * POINTS}</p>

              <p className="mx-auto mt-5 max-w-xl text-xl font-extrabold">
                {right / items.length >= 0.8
                  ? "You know your Liberia, my people!"
                  : right / items.length >= 0.5
                    ? "Not bad, small-small you getting there."
                    : "No worry, small-small. Play again."}
              </p>

              <div className="mt-8 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-liberia-green/15 p-5">
                  <p className={"text-3xl font-black text-liberia-green-light " + num}>{right}</p>
                  <p className="mt-1 text-sm font-bold uppercase tracking-wider text-navy-200">
                    Correct
                  </p>
                  <p className="mt-1 text-sm text-liberia-green-light">+{right * POINTS} pts</p>
                </div>
                <div className="rounded-2xl bg-liberia-red/15 p-5">
                  <p className={"text-3xl font-black text-liberia-red-light " + num}>{wrong}</p>
                  <p className="mt-1 text-sm font-bold uppercase tracking-wider text-navy-200">
                    Wrong
                  </p>
                  <p className="mt-1 text-sm text-liberia-red-light">−{wrong * POINTS} pts</p>
                </div>
              </div>
            </section>

            <button onClick={share} className={primary + " mt-6"}>
              Share on WhatsApp ↗
            </button>

            {mode === "cat" && (
              <button
                onClick={() =>
                  startLevel(
                    lvlName === "All levels"
                      ? "all"
                      : (LEVELS.indexOf(
                          lvlName as (typeof LEVELS)[number]
                        ) as Level)
                  )
                }
                className={ghost}
              >
                Play {lvlName} again
              </button>
            )}

            {mode === "cat" && (
              <button onClick={() => setView("level")} className={ghost}>
                Choose another level
              </button>
            )}

            <button onClick={() => setView("home")} className={ghost}>
              Back to home
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-navy-800 py-7">
        <div className="page-column">
          <p className="text-sm font-bold text-navy-300">
            Made with 🇱🇷 for Liberia and the world.
          </p>
          <p className="mt-1 text-sm text-navy-300">Lib3via · Test your Liberia knowledge.</p>
        </div>
      </footer>
    </div>
  );
}