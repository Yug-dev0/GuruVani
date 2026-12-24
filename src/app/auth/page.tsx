"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  KeyRound,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { SanskritLevel, TeachingLanguage } from "@/domain/types";
import { useGuru } from "@/context/GuruContext";

export default function AuthPage() {
  const router = useRouter();
  const { refreshUser } = useGuru();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [preferredLanguage, setPreferredLanguage] =
    useState<TeachingLanguage>("en");
  const [level, setLevel] = useState<SanskritLevel>("Prarambhika");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, preferredLanguage, level };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        setLoading(false);
        return;
      }

      await refreshUser();
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while authenticating. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "demo@guruvani.local",
          password: "sanskrit123",
        }),
      });
      if (!res.ok) {
        setError("Demo account login failed.");
        setLoading(false);
        return;
      }
      await refreshUser();
      router.push("/");
      router.refresh();
    } catch {
      setError("Unable to reach authentication server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7f6f2] px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#e4e2dc] bg-white shadow-sm lg:grid-cols-12">
        {/* Left Calm Editorial Panel */}
        <div className="flex flex-col justify-between bg-[#2f5249] p-8 text-[#f7f6f2] lg:col-span-5 lg:p-10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium">
              <ShieldCheck className="h-3.5 w-3.5" />
              Personal Sanskrit Study Studio
            </div>
            <h1 className="font-serif-display mt-6 text-3xl font-semibold leading-tight sm:text-4xl">
              GuruVani
              <span className="font-devanagari mt-1.5 block text-xl font-medium text-[#d5e3de]">
                गुरुवाणी संस्कृत शिक्षणम्
              </span>
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#d5e3de]">
              Upload your school Sanskrit textbook PDF or chapter photos to
              learn chapter-by-chapter in English or Hindi, submit handwritten
              test papers for AI scoring, and practice spoken oral challenges.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-white/15 bg-black/15 p-4">
            <p className="font-devanagari text-base font-medium text-white">
              “विद्या ददाति विनयं विनयाद्याति पात्रताम्।”
            </p>
            <p className="mt-1.5 text-xs text-[#d5e3de]">
              True learning brings calm clarity, humility, and steady growth.
            </p>
          </div>
        </div>

        {/* Right Sign-In / Sign-Up Form */}
        <div className="p-8 lg:col-span-7 lg:p-10">
          <div className="mb-6 flex items-center justify-between">
            <div className="inline-flex rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  mode === "login"
                    ? "bg-[#2f5249] text-white"
                    : "text-[#5c635e] hover:text-[#1f2421]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  mode === "signup"
                    ? "bg-[#2f5249] text-white"
                    : "text-[#5c635e] hover:text-[#1f2421]"
                }`}
              >
                Create Account
              </button>
            </div>
            <BookOpenCheck className="h-5 w-5 text-[#2f5249]" />
          </div>

          <h2 className="font-serif-display text-2xl font-semibold text-[#1f2421]">
            {mode === "login"
              ? "Welcome back to your study space"
              : "Create your personal student account"}
          </h2>
          <p className="mt-1 text-sm text-[#5c635e]">
            {mode === "login"
              ? "Protected with encrypted sessions, per-user storage, and scrypt authentication."
              : "Choose your preferred teaching language and level."}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-[#9b4a4a]/30 bg-[#fbf3f3] px-4 py-3 text-sm font-medium text-[#9b4a4a]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c635e]">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-[#5c635e]" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] py-2.5 pl-10 pr-4 text-sm text-[#1f2421] outline-none focus:border-[#2f5249] focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c635e]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#5c635e]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] py-2.5 pl-10 pr-4 text-sm text-[#1f2421] outline-none focus:border-[#2f5249] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c635e]">
                Password
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-[#5c635e]" />
                <input
                  type="password"
                  required
                  minLength={mode === "signup" ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "signup"
                      ? "8+ chars (letters & numbers)"
                      : "Enter your password"
                  }
                  className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] py-2.5 pl-10 pr-4 text-sm text-[#1f2421] outline-none focus:border-[#2f5249] focus:bg-white"
                />
              </div>
            </div>

            {mode === "signup" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c635e]">
                    Teaching Language
                  </label>
                  <select
                    value={preferredLanguage}
                    onChange={(e) =>
                      setPreferredLanguage(e.target.value as TeachingLanguage)
                    }
                    className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-2.5 text-sm text-[#1f2421] outline-none focus:border-[#2f5249]"
                  >
                    <option value="en">English (with Sanskrit)</option>
                    <option value="hi">हिन्दी (Hindi with Sanskrit)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5c635e]">
                    Sanskrit Level
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as SanskritLevel)}
                    className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-2.5 text-sm text-[#1f2421] outline-none focus:border-[#2f5249]"
                  >
                    <option value="Prarambhika">Prarambhika (Beginner)</option>
                    <option value="Praveshika">Praveshika (Intermediate)</option>
                    <option value="Madhyama">Madhyama (Advanced)</option>
                  </select>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="calm-primary-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                ? "Sign In"
                : "Create Secure Account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {(process.env.NODE_ENV !== "production" ||
            process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true") && (
            <div className="mt-6 border-t border-[#e4e2dc] pt-5">
              <div className="flex flex-col gap-3 rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#1f2421]">
                    Demo Student Workspace
                  </p>
                  <p className="text-xs text-[#5c635e]">
                    Pre-loaded with chapters, tests, camera homework, and
                    progress analytics (`demo@guruvani.local`).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleDemoSignIn()}
                  className="shrink-0 rounded-xl border border-[#2f5249] bg-white px-4 py-2 text-xs font-semibold text-[#2f5249] transition hover:bg-[#2f5249] hover:text-white"
                >
                  Enter Demo Studio
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
