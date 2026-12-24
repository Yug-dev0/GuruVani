"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  BookMarked,
  BookOpen,
  Camera,
  CheckCircle2,
  CheckSquare,
  FileCheck2,
  Languages,
  Mic,
  ShieldCheck,
  Sparkles,
  Volume2,
} from "lucide-react";

interface LandingPageProps {
  isAuthenticated?: boolean;
}

const TOP_SUTRAS = [
  {
    sa: "असतो मा सद्गमय। तमसो मा ज्योतिर्गमय॥",
    meaning: "Lead us from untruth to truth, from darkness to light.",
  },
  {
    sa: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।",
    meaning: "Focus sincerely on action without anxiety over results.",
  },
  {
    sa: "विद्या ददाति विनयं विनयाद्याति पात्रताम्।",
    meaning: "Knowledge nurtures humility and quiet capability.",
  },
  {
    sa: "न हि ज्ञानेन सदृशं पवित्रमिह विद्यते।",
    meaning: "Nothing in this world purifies like clear wisdom.",
  },
  {
    sa: "समत्वं योग उच्यते।",
    meaning: "Calm equanimity in success and failure is true Yoga.",
  },
];

const GITA_HIGHLIGHTS = [
  { adhyaya: "Adhyaya 1", title: "अर्जुनविषादयोगः", note: "47 Shlokas" },
  { adhyaya: "Adhyaya 2", title: "सांख्ययोगः", note: "72 Shlokas" },
  { adhyaya: "Adhyaya 3", title: "कर्मयोगः", note: "43 Shlokas" },
  { adhyaya: "Adhyaya 4", title: "ज्ञानकर्मसंन्यासयोगः", note: "42 Shlokas" },
  { adhyaya: "Adhyaya 6", title: "आत्मसंयमयोगः", note: "47 Shlokas" },
  { adhyaya: "Adhyaya 9", title: "राजविद्यायोगः", note: "34 Shlokas" },
  { adhyaya: "Adhyaya 12", title: "भक्तियोगः", note: "20 Shlokas" },
  { adhyaya: "Adhyaya 15", title: "पुरुषोत्तमयोगः", note: "20 Shlokas" },
  { adhyaya: "Adhyaya 18", title: "मोक्षसंन्यासयोगः", note: "78 Shlokas" },
];

function SacredOmAura({ size = "lg" }: { size?: "lg" | "sm" }) {
  const isLg = size === "lg";
  const boxSize = isLg ? "h-48 w-48 sm:h-56 sm:w-56" : "h-32 w-32";
  const glyphSize = isLg ? "text-6xl sm:text-7xl" : "text-4xl";

  return (
    <div
      className={`group relative mx-auto flex ${boxSize} items-center justify-center transition-transform duration-500 hover:scale-105`}
      aria-label="Sacred Om Emblem"
    >
      {/* Outer soft breathing aura glow */}
      <div
        className="animate-aura-breathe pointer-events-none absolute -inset-5 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(169,149,111,0.24) 0%, rgba(47,82,73,0.14) 48%, rgba(247,246,242,0) 75%)",
        }}
      />

      {/* Concentric rotating sacred rings around a stationary Om */}
      <svg
        viewBox="0 0 200 200"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`om-glow-${size}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="68%" stopColor="#f3efe6" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#e5ece9" stopOpacity="0.92" />
          </radialGradient>
        </defs>

        {/* Ring 1 (Outermost): Slow clockwise dashed orbit with 8 subtle nodes */}
        <g className="animate-ring-cw-slow">
          <circle
            cx="100"
            cy="100"
            r="96"
            fill="none"
            stroke="#2f5249"
            strokeOpacity="0.2"
            strokeWidth="1"
            strokeDasharray="6 6"
          />
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = (i * 45 * Math.PI) / 180;
            const x = (100 + Math.cos(angle) * 96).toFixed(2);
            const y = (100 + Math.sin(angle) * 96).toFixed(2);
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="2.1"
                fill="#2f5249"
                fillOpacity="0.4"
              />
            );
          })}
        </g>

        {/* Ring 2: Counter-clockwise 16-point sacred lotus geometry ring */}
        <g className="animate-ring-ccw-med">
          <circle
            cx="100"
            cy="100"
            r="86"
            fill="none"
            stroke="#8c7a5b"
            strokeOpacity="0.28"
            strokeWidth="1"
          />
          {Array.from({ length: 16 }).map((_, i) => {
            const angle = (i * 22.5 * Math.PI) / 180;
            const x = (100 + Math.cos(angle) * 86).toFixed(2);
            const y = (100 + Math.sin(angle) * 86).toFixed(2);
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={i % 2 === 0 ? "2.4" : "1.4"}
                fill="#8c7a5b"
                fillOpacity={i % 2 === 0 ? "0.6" : "0.35"}
              />
            );
          })}
        </g>

        {/* Ring 3: Gentle clockwise fine dotted mandala circle */}
        <g className="animate-ring-cw-inner">
          <circle
            cx="100"
            cy="100"
            r="77"
            fill="none"
            stroke="#2f5249"
            strokeOpacity="0.25"
            strokeWidth="1.2"
            strokeDasharray="2 5"
          />
        </g>

        {/* Stationary inner medallion framing the still Om */}
        <circle
          cx="100"
          cy="100"
          r="68"
          fill={`url(#om-glow-${size})`}
          stroke="#d8d2c5"
          strokeWidth="1.5"
        />
        <circle
          cx="100"
          cy="100"
          r="61"
          fill="none"
          stroke="#2f5249"
          strokeOpacity="0.16"
          strokeWidth="1"
        />
      </svg>

      {/* Dead-center optically aligned stationary Om glyph */}
      <span
        className={`font-devanagari relative z-10 flex items-center justify-center select-none leading-none font-semibold text-[#2f5249] ${glyphSize}`}
        style={{ transform: "translateY(4%)" }}
      >
        ॐ
      </span>
    </div>
  );
}

export function LandingPage({ isAuthenticated = false }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[#f7f6f2] text-[#1f2421]">
      {/* Sticky Calm Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#e4e2dc]/80 bg-[#f7f6f2]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/welcome" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2f5249] font-devanagari text-sm font-bold leading-none text-white">
              ॐ
            </span>
            <span className="font-serif-display text-lg font-semibold tracking-tight text-[#1f2421]">
              GuruVani
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <>
                <Link
                  href="/gita"
                  className="hidden rounded-xl border border-[#e4e2dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#1f2421] transition hover:bg-[#f1efea] sm:inline-flex"
                >
                  Bhagavad Gita
                </Link>
                <Link
                  href="/chapters"
                  className="hidden rounded-xl border border-[#e4e2dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#1f2421] transition hover:bg-[#f1efea] md:inline-flex"
                >
                  Chapters
                </Link>
                <Link
                  href="/tests"
                  className="hidden rounded-xl border border-[#e4e2dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#1f2421] transition hover:bg-[#f1efea] md:inline-flex"
                >
                  Tests
                </Link>
                <Link
                  href="/"
                  className="calm-primary-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Open Dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/auth"
                  className="rounded-xl border border-[#e4e2dc] bg-white px-4 py-2 text-xs font-semibold text-[#1f2421] transition hover:bg-[#f1efea]"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth"
                  className="calm-primary-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Begin Learning
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* SECTION 1: LARGE LUMINOUS OM + SANSKRIT INVOCATION & HERO WORDING */}
      <section className="mx-auto max-w-4xl px-6 pb-14 pt-10 text-center">
        <SacredOmAura size="lg" />

        <div className="mt-8 space-y-4">
          <div className="animate-float-slow inline-block rounded-full border border-[#e4e2dc] bg-white px-4 py-1.5 text-xs font-medium text-[#2f5249] shadow-2xs">
            ॐ शान्तिः • Personal Sanskrit &amp; Bhagavad Gita Sanctuary
          </div>

          <p className="font-devanagari pt-2 text-lg font-medium tracking-wide text-[#2f5249] sm:text-xl">
            ॐ असतो मा सद्गमय । तमसो मा ज्योतिर्गमय । मृत्योर्माऽमृतं गमय ॥
          </p>
          <p className="text-xs italic text-[#5c635e]">
            “Lead me from the unreal to the real, from darkness to light, from
            limitation to timeless clarity.”
          </p>

          <h1 className="font-serif-display pt-2 text-3xl font-semibold leading-tight text-[#1f2421] sm:text-5xl">
            A Quiet, Structured Space to Master Sanskrit &amp; the Bhagavad Gita
          </h1>

          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#5c635e] sm:text-base">
            GuruVani is built for calm, personal study. Upload your school
            Sanskrit textbook PDF or chapter photos to learn chapter-by-chapter
            in English or Hindi, listen to all 18 Adhyayas of the Bhagavad Gita
            with spoken Hindi explanations, submit handwritten test papers for AI
            scoring, and practice spoken Sanskrit at your own peaceful rhythm.
          </p>
        </div>

        {/* Hero Action Buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            href={isAuthenticated ? "/" : "/auth"}
            className="calm-primary-btn inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold"
          >
            {isAuthenticated ? "Open Study Dashboard" : "Sign In / Create Account"}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href={isAuthenticated ? "/gita" : "/auth"}
            className="inline-flex items-center gap-2 rounded-xl border border-[#e4e2dc] bg-white px-6 py-3.5 text-sm font-semibold text-[#1f2421] transition duration-200 hover:-translate-y-0.5 hover:border-[#2f5249]/40 hover:bg-[#f1efea]"
          >
            <Volume2 className="h-4 w-4 text-[#2f5249]" />
            Hear All 18 Gita Adhyayas
          </Link>
        </div>

        {/* Floating Quick Stat Pills */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {[
            "18 Gita Adhyayas (700 Shlokas)",
            "Hindi & English Explanations",
            "School Book PDF Splitter",
            "Written Paper Photo Grading",
            "Duolingo-Style Oral Voice Test",
          ].map((tag, i) => (
            <span
              key={tag}
              className="animate-float-gentle rounded-full border border-[#e4e2dc] bg-white px-3.5 py-1.5 text-xs font-medium text-[#5c635e] transition duration-300 hover:-translate-y-1 hover:border-[#2f5249]/40 hover:text-[#1f2421]"
              style={{ animationDelay: `${i * 0.45}s` }}
            >
              {tag}
            </span>
          ))}
        </div>
      </section>

      {/* SECTION 2: DUAL COUNTER-FLOWING MOVING SANSKRIT RIBBONS */}
      <section className="space-y-3 overflow-hidden border-y border-[#e4e2dc] bg-white/75 py-5">
        <div className="animate-marquee-calm gap-5">
          {[...TOP_SUTRAS, ...TOP_SUTRAS].map((item, idx) => (
            <div
              key={idx}
              className="flex shrink-0 items-center gap-3 rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] px-5 py-2.5 transition duration-300 hover:border-[#2f5249]/40 hover:bg-white"
            >
              <span className="font-devanagari text-sm font-semibold text-[#2f5249]">
                {item.sa}
              </span>
              <span className="text-xs text-[#5c635e]">— {item.meaning}</span>
            </div>
          ))}
        </div>

        <div className="animate-marquee-calm-reverse gap-4">
          {[...GITA_HIGHLIGHTS, ...GITA_HIGHLIGHTS].map((g, idx) => (
            <Link
              key={idx}
              href={isAuthenticated ? "/gita" : "/auth"}
              className="flex shrink-0 items-center gap-2.5 rounded-xl border border-[#e4e2dc] bg-white px-4 py-2 text-xs transition duration-200 hover:border-[#2f5249] hover:bg-[#ecf2f0]/60"
            >
              <span className="font-semibold text-[#2f5249]">{g.adhyaya}</span>
              <span className="font-devanagari font-medium text-[#1f2421]">
                {g.title}
              </span>
              <span className="text-[#5c635e]">• {g.note}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 3: HOW IT WORKS — 3-STEP CALM LEARNING FLOW */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-devanagari text-xs font-semibold uppercase tracking-widest text-[#2f5249]">
            अध्ययन क्रमः • How GuruVani Works
          </p>
          <h2 className="font-serif-display mt-2 text-2xl font-semibold text-[#1f2421] sm:text-3xl">
            A Gentle Three-Step Daily Study Rhythm
          </h2>
          <p className="mt-2 text-sm text-[#5c635e]">
            Everything flows naturally from your textbook or the Bhagavad Gita
            into daily lessons, spoken practice, and calm evaluation.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Upload Your Textbook or Open the Gita",
              desc: "Upload a single chapter photo, a PDF page, or your entire school Sanskrit textbook PDF. GuruVani splits chapters automatically or lets you open any of the 18 Adhyayas of the Bhagavad Gita.",
              href: isAuthenticated ? "/chapters" : "/auth",
              cta: "Explore Chapters",
            },
            {
              step: "02",
              title: "Listen, Read & Converse in Hindi or English",
              desc: "Hear each Sanskrit shloka and paragraph spoken aloud followed by clear Hindi or English explanations. Switch to the Verbal Acharya anytime to speak and practice pronunciation live.",
              href: isAuthenticated ? "/gita" : "/auth",
              cta: "Listen to Gita",
            },
            {
              step: "03",
              title: "Test on Paper or Voice & Track Progress",
              desc: "Take formal written exams on paper and upload a photo for AI marking, complete Duolingo-style oral voice challenges, and check off your classes, tests, and homework.",
              href: isAuthenticated ? "/tests" : "/auth",
              cta: "Try Written & Oral Tests",
            },
          ].map((item) => (
            <Link
              key={item.step}
              href={item.href}
              className="manuscript-card group flex flex-col justify-between rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1.5 hover:border-[#2f5249]/50 hover:shadow-md"
            >
              <div>
                <span className="inline-block rounded-lg bg-[#ecf2f0] px-2.5 py-1 text-xs font-bold text-[#2f5249]">
                  Step {item.step}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-[#1f2421] group-hover:text-[#2f5249]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5c635e]">
                  {item.desc}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2f5249]">
                {item.cta}
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 4: COMPLETE STUDIO CAPABILITIES (HOVERING & FLOATING CARDS) */}
      <section className="border-y border-[#e4e2dc] bg-white/60 px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 text-center">
            <p className="font-devanagari text-xs font-semibold uppercase tracking-widest text-[#2f5249]">
              सम्पूर्ण सुविधायें • Complete Study Toolkit
            </p>
            <h2 className="font-serif-display mt-2 text-2xl font-semibold text-[#1f2421] sm:text-3xl">
              Every Tool You Need in One Peaceful Place
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                href: isAuthenticated ? "/gita" : "/auth",
                icon: BookMarked,
                title: "All 18 Bhagavad Gita Adhyayas",
                desc: "Every chapter (700 verses) accessible with Sanskrit Devanagari, IAST transliteration, word meanings, sequential audio playback, and calm Hindi explanations.",
                delay: "0s",
              },
              {
                href: isAuthenticated ? "/chapters" : "/auth",
                icon: BookOpen,
                title: "School Book PDF Splitter & Summarizer",
                desc: "Upload a whole textbook PDF or single chapter photo. Generates chapter-wise breakdowns, Pada-chheda, Anvaya, bilingual summaries, and 4 progressive lessons.",
                delay: "0.6s",
              },
              {
                href: isAuthenticated ? "/tests" : "/auth",
                icon: FileCheck2,
                title: "Written Paper Exam Photo Grading",
                desc: "Receive formal marks-based questions, write answers by hand on paper, snap a photo, and let Gemini Vision grade every answer with marks and corrections.",
                delay: "1.2s",
              },
              {
                href: isAuthenticated ? "/tests" : "/auth",
                icon: Mic,
                title: "Duolingo-Style Oral Voice Test",
                desc: "Listen at normal or slow (0.62x) speed, tap the microphone to speak your Sanskrit answer or translation, and receive instant spoken evaluation.",
                delay: "0.3s",
              },
              {
                href: isAuthenticated ? "/homework" : "/auth",
                icon: Camera,
                title: "Live Camera Homework Cross-Check",
                desc: "Hold your notebook up to your webcam or phone camera. GuruVani reads your Devanagari handwriting and checks Sandhi, Vibhakti, and accuracy line by line.",
                delay: "0.9s",
              },
              {
                href: isAuthenticated ? "/tracker" : "/auth",
                icon: CheckSquare,
                title: "Attendance, Tests & Homework Tracker",
                desc: "Check off classes attended, tests completed, and homeworks finished while viewing score trends, skill accuracy, and daily lesson reminders.",
                delay: "1.5s",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  href={card.href}
                  className="manuscript-card animate-float-gentle group block rounded-2xl p-6 transition-all duration-300 hover:-translate-y-2 hover:border-[#2f5249]/60 hover:shadow-md"
                  style={{ animationDelay: card.delay }}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ecf2f0] text-[#2f5249] transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#1f2421] group-hover:text-[#2f5249]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5c635e]">
                    {card.desc}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: BILINGUAL CLARITY & PRIVACY ASSURANCE */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="manuscript-card rounded-2xl p-7 transition duration-300 hover:-translate-y-1 hover:border-[#2f5249]/40">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2f5249]">
              <Languages className="h-4 w-4" />
              Bilingual Learning (English + हिन्दी)
            </div>
            <h3 className="font-serif-display mt-2 text-2xl font-semibold text-[#1f2421]">
              Switch Effortlessly Between English &amp; Hindi
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5c635e]">
              Every chapter summary, shloka breakdown, Bhagavad Gita lesson,
              Verbal Acharya dialogue, written test feedback, and diagnostic
              report works cleanly in both English and हिन्दी—so concepts feel
              natural and intuitive.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] p-3.5 text-xs">
                <p className="font-semibold text-[#1f2421]">English Mode</p>
                <p className="mt-1 text-[#5c635e]">
                  Clear IAST transliteration, Sandhi breakdowns, and structured
                  grammar explanations.
                </p>
              </div>
              <div className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] p-3.5 text-xs">
                <p className="font-devanagari font-semibold text-[#1f2421]">
                  हिन्दी माध्यम
                </p>
                <p className="font-devanagari mt-1 text-[#5c635e]">
                  सरल शब्दार्थ, सस्वर संस्कृत पाठ और स्पष्ट हिन्दी भावार्थ।
                </p>
              </div>
            </div>
          </div>

          <div className="manuscript-card rounded-2xl p-7 transition duration-300 hover:-translate-y-1 hover:border-[#2f5249]/40">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2f5249]">
              <ShieldCheck className="h-4 w-4" />
              Private, Secure &amp; Habit-Friendly
            </div>
            <h3 className="font-serif-display mt-2 text-2xl font-semibold text-[#1f2421]">
              Protected Personal Workspace &amp; Daily Reminders
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-[#5c635e]">
              {[
                "Salted scrypt password hashing & HMAC-signed HttpOnly session cookies",
                "AES-256-GCM encryption at rest for personal API credentials",
                "Strict per-user isolation on uploaded textbook PDFs & homework photos",
                "Scheduled daily lesson notifications & browser alerts to stay consistent",
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 text-[#1f2421]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2e6b4e]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={isAuthenticated ? "/settings" : "/auth"}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-4 py-2 text-xs font-semibold text-[#1f2421] transition hover:bg-[#f1efea]"
              >
                <BellRing className="h-3.5 w-3.5 text-[#2f5249]" />
                Configure Reminders
              </Link>
              <Link
                href={isAuthenticated ? "/" : "/auth"}
                className="calm-primary-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isAuthenticated ? "Enter Study Desk" : "Start Free Personal Account"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: BOTTOM SACRED OM AURA FOOTER */}
      <footer className="border-t border-[#e4e2dc] bg-white/85 px-6 py-14 text-center">
        <SacredOmAura size="sm" />
        <p className="font-devanagari mt-6 text-lg font-medium text-[#2f5249]">
          ॐ शान्तिः शान्तिः शान्तिः ॥
        </p>
        <p className="mt-1 text-xs text-[#5c635e]">
          GuruVani — Personal Sanskrit &amp; Bhagavad Gita Learning Studio
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-[#2f5249]">
          <Link href={isAuthenticated ? "/" : "/auth"} className="hover:underline">
            {isAuthenticated ? "Dashboard" : "Sign In"}
          </Link>
          <span className="text-[#cfd4cf]">•</span>
          <Link href={isAuthenticated ? "/gita" : "/auth"} className="hover:underline">
            Bhagavad Gita (18 Adhyayas)
          </Link>
          <span className="text-[#cfd4cf]">•</span>
          <Link href={isAuthenticated ? "/chapters" : "/auth"} className="hover:underline">
            Textbook Chapters
          </Link>
          <span className="text-[#cfd4cf]">•</span>
          <Link href={isAuthenticated ? "/tests" : "/auth"} className="hover:underline">
            Written &amp; Oral Tests
          </Link>
        </div>
      </footer>
    </div>
  );
}
