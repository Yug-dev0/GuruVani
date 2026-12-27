"use client";

import React, { useEffect, useState } from "react";
import { BellRing, CheckCircle2, Save, ShieldCheck } from "lucide-react";
import {
  AiProviderMode,
  PublicUser,
  SanskritLevel,
  TeachingLanguage,
} from "@/domain/types";
import { useGuru } from "@/context/GuruContext";

export default function SettingsPage() {
  const { user, language, refreshUser, triggerLessonReminder } = useGuru();
  const [name, setName] = useState("");
  const [preferredLanguage, setPreferredLanguage] =
    useState<TeachingLanguage>("en");
  const [level, setLevel] = useState<SanskritLevel>("Prarambhika");
  const [dailyReminderTime, setDailyReminderTime] = useState("19:00");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [aiProvider, setAiProvider] = useState<AiProviderMode>("auto");
  const [aiModel, setAiModel] = useState("");
  const [aiApiKey, setAiApiKey] = useState("");
  const [envProviders, setEnvProviders] = useState<{
    openrouter?: boolean;
    gemini?: boolean;
    groq?: boolean;
    openai?: boolean;
  }>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (!res.ok || !active) return;
      const data = (await res.json()) as {
        user: PublicUser;
        serverEnvProviders?: {
          openrouter?: boolean;
          gemini?: boolean;
          groq?: boolean;
          openai?: boolean;
        };
      };
      setName(data.user.name);
      setPreferredLanguage(data.user.preferredLanguage);
      setLevel(data.user.level);
      setDailyReminderTime(data.user.dailyReminderTime);
      setNotificationsEnabled(data.user.notificationsEnabled);
      setAiProvider(data.user.aiProvider);
      setAiModel(data.user.aiModel || "");
      setEnvProviders(data.serverEnvProviders || {});
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          preferredLanguage,
          level,
          dailyReminderTime,
          notificationsEnabled,
          aiProvider,
          aiModel,
          aiApiKey: aiApiKey.trim() || undefined,
        }),
      });
      if (res.ok) {
        setAiApiKey("");
        await refreshUser();
        setSavedMsg(
          language === "hi"
            ? "सेटिंग्स सफलतापूर्वक सहेजी गईं!"
            : "Settings saved securely!"
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="manuscript-card rounded-2xl p-6">
        <h1 className="font-serif-display text-2xl font-semibold text-[#1f2421]">
          {language === "hi"
            ? "सेटिंग्स, पाठ सूचनाएँ और AI सुरक्षा"
            : "Settings, Lesson Notifications & Security"}
        </h1>
        <p className="mt-1 text-xs text-[#5c635e]">
          {language === "hi"
            ? "दैनिक संस्कृत पाठ का समय तय करें, भाषा चुनें और AI प्रदाता कॉन्फ़िगर करें।"
            : "Customize your teaching language, daily lesson alert schedule, and encrypted AI credentials."}
        </p>

        {savedMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#2e6b4e]/30 bg-[#edf4f0] px-4 py-2.5 text-xs font-semibold text-[#2e6b4e]">
            <CheckCircle2 className="h-4 w-4" />
            {savedMsg}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#5c635e]">
                Student Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-2.5 text-sm text-[#1f2421]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#5c635e]">
                Default Teaching Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) =>
                  setPreferredLanguage(e.target.value as TeachingLanguage)
                }
                className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-2.5 text-sm text-[#1f2421]"
              >
                <option value="en">English + Sanskrit</option>
                <option value="hi">हिन्दी + संस्कृत</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#5c635e]">
                Sanskrit Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as SanskritLevel)}
                className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-2.5 text-sm text-[#1f2421]"
              >
                <option value="Prarambhika">Prarambhika (Beginner)</option>
                <option value="Praveshika">Praveshika (Intermediate)</option>
                <option value="Madhyama">Madhyama (Advanced)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#5c635e]">
                Daily Lesson Reminder Time
              </label>
              <input
                type="time"
                value={dailyReminderTime}
                onChange={(e) => setDailyReminderTime(e.target.value)}
                className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-2.5 text-sm text-[#1f2421]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
            <label className="flex items-center gap-2.5 text-sm font-medium text-[#1f2421]">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#2f5249]"
              />
              Enable Daily Lesson Reminder Notifications
            </label>

            <button
              type="button"
              onClick={() => void triggerLessonReminder()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f5249] bg-white px-3 py-1.5 text-xs font-semibold text-[#2f5249] hover:bg-[#2f5249] hover:text-white"
            >
              <BellRing className="h-3.5 w-3.5" />
              Test Lesson Notification
            </button>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#2f5249]">
              <ShieldCheck className="h-4 w-4" />
              AI Engine & Encrypted Key Storage
            </div>
            <p className="text-xs text-[#5c635e]">
              Server environment:{" "}
              {envProviders.gemini
                ? "Google Gemini ✓ "
                : envProviders.groq
                ? "Groq ✓ "
                : envProviders.openrouter
                ? "OpenRouter ✓ "
                : envProviders.openai
                ? "OpenAI ✓ "
                : "Local Pedagogical Engine"}
              {envProviders.gemini && envProviders.groq ? "• Groq Backup ✓ " : ""}
              {user?.hasCustomAiKey &&
                " • Personal API key encrypted (AES-256-GCM) ✓"}
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={aiProvider}
                onChange={(e) =>
                  setAiProvider(e.target.value as AiProviderMode)
                }
                className="rounded-xl border border-[#e4e2dc] bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="auto">Auto (Prefer Gemini)</option>
                <option value="gemini">Google Gemini</option>
                <option value="openrouter">OpenRouter</option>
                <option value="openai">OpenAI</option>
                <option value="offline">Local Engine Only</option>
              </select>

              <input
                type="text"
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                placeholder="Model ID (default: gemini-2.5-flash)"
                className="rounded-xl border border-[#e4e2dc] bg-white px-3 py-2 text-xs"
              />
            </div>

            <input
              type="password"
              value={aiApiKey}
              onChange={(e) => setAiApiKey(e.target.value)}
              placeholder={
                user?.hasCustomAiKey
                  ? "•••••••• (Leave blank to keep saved personal key)"
                  : "Optional personal API key override"
              }
              className="w-full rounded-xl border border-[#e4e2dc] bg-white px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="calm-primary-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </form>
      </section>
    </div>
  );
}
