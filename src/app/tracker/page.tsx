"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpenCheck,
  CalendarCheck,
  Camera,
  CheckCircle2,
  Circle,
  FileCheck2,
  Plus,
  Trash2,
} from "lucide-react";
import {
  HomeworkAssignment,
  TestAttempt,
  TrackerCategory,
  TrackerEntry,
} from "@/domain/types";
import { useGuru } from "@/context/GuruContext";

export default function TrackerPage() {
  const { language } = useGuru();
  const [entries, setEntries] = useState<TrackerEntry[]>([]);
  const [tests, setTests] = useState<TestAttempt[]>([]);
  const [homework, setHomework] = useState<HomeworkAssignment[]>([]);
  const [filter, setFilter] = useState<"all" | TrackerCategory>("all");

  const [newCategory, setNewCategory] =
    useState<TrackerCategory>("class_attended");
  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [newDuration, setNewDuration] = useState("25");
  const [newNotes, setNewNotes] = useState("");

  const loadAll = async () => {
    const [trkRes, tRes, hwRes] = await Promise.all([
      fetch("/api/tracker", { cache: "no-store" }),
      fetch("/api/tests", { cache: "no-store" }),
      fetch("/api/homework", { cache: "no-store" }),
    ]);
    if (trkRes.ok) {
      const d = (await trkRes.json()) as { entries: TrackerEntry[] };
      setEntries(d.entries || []);
    }
    if (tRes.ok) {
      const d = (await tRes.json()) as { tests: TestAttempt[] };
      setTests(d.tests || []);
    }
    if (hwRes.ok) {
      const d = (await hwRes.json()) as { homework: HomeworkAssignment[] };
      setHomework(d.homework || []);
    }
  };

  useEffect(() => {
    let active = true;
    async function init() {
      const [trkRes, tRes, hwRes] = await Promise.all([
        fetch("/api/tracker", { cache: "no-store" }),
        fetch("/api/tests", { cache: "no-store" }),
        fetch("/api/homework", { cache: "no-store" }),
      ]);
      if (!active) return;
      if (trkRes.ok) {
        const d = (await trkRes.json()) as { entries: TrackerEntry[] };
        setEntries(d.entries || []);
      }
      if (tRes.ok) {
        const d = (await tRes.json()) as { tests: TestAttempt[] };
        setTests(d.tests || []);
      }
      if (hwRes.ok) {
        const d = (await hwRes.json()) as { homework: HomeworkAssignment[] };
        setHomework(d.homework || []);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const res = await fetch("/api/tracker", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: newCategory,
        title: newTitle.trim(),
        date: newDate,
        completed: true,
        durationMinutes: Number(newDuration) || 20,
        notes: newNotes.trim() || undefined,
      }),
    });
    if (res.ok) {
      setNewTitle("");
      setNewNotes("");
      await loadAll();
    }
  };

  const handleToggle = async (
    kind: "tracker" | "test" | "homework",
    id: string,
    completed: boolean
  ) => {
    await fetch("/api/tracker", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, completed }),
    });
    await loadAll();
  };

  const handleDeleteEntry = async (id: string) => {
    await fetch(`/api/tracker?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadAll();
  };

  const classesDone = entries.filter(
    (e) => e.category === "class_attended" && e.completed
  ).length;
  const testsDoneCount = tests.filter((t) => t.markedDone).length;
  const hwDoneCount = homework.filter((h) => h.markedDone).length;

  const filteredEntries =
    filter === "all"
      ? entries
      : entries.filter((e) => e.category === filter);

  return (
    <div className="space-y-6">
      <section className="manuscript-card rounded-2xl p-5 sm:p-6">
        <h1 className="font-serif-display text-2xl font-semibold text-[#1f2421]">
          {language === "hi"
            ? "उपस्थिति, परीक्षा एवं गृहकार्य ट्रैकर"
            : "Attendance, Tests Done & Homework Tracker"}
        </h1>
        <p className="mt-1 text-xs text-[#5c635e]">
          {language === "hi"
            ? "यहाँ अपनी उपस्थित कक्षाएँ, पूर्ण परीक्षाएँ और गृहकार्य चिह्नित करें।"
            : "Mark classes attended, tests completed, and homeworks finished in one calm log."}
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2f5249]">
              <CalendarCheck className="h-4 w-4" />
              {language === "hi" ? "उपस्थित कक्षाएँ" : "Classes Attended"}
            </div>
            <p className="mt-1.5 text-2xl font-semibold text-[#1f2421]">
              {classesDone}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2e6b4e]">
              <FileCheck2 className="h-4 w-4" />
              {language === "hi" ? "पूर्ण परीक्षाएँ" : "Tests Marked Done"}
            </div>
            <p className="mt-1.5 text-2xl font-semibold text-[#1f2421]">
              {testsDoneCount} / {tests.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#3e5663]">
              <Camera className="h-4 w-4" />
              {language === "hi" ? "पूर्ण गृहकार्य" : "Homeworks Done"}
            </div>
            <p className="mt-1.5 text-2xl font-semibold text-[#1f2421]">
              {hwDoneCount} / {homework.length}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="manuscript-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2 border-b border-[#e4e2dc] pb-2.5">
            <FileCheck2 className="h-4 w-4 text-[#2e6b4e]" />
            <h2 className="text-sm font-semibold text-[#1f2421]">
              {language === "hi" ? "परीक्षा पूर्ण चिह्नित करें" : "Mark Tests Done"}
            </h2>
          </div>
          <div className="space-y-2">
            {tests.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => void handleToggle("test", t.id, !t.markedDone)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-2.5 text-left hover:bg-[#f1efea]"
              >
                <div className="flex items-center gap-2.5">
                  {t.markedDone ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2e6b4e]" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-[#5c635e]" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-[#1f2421]">
                      {t.title}
                    </p>
                    <p className="text-[11px] text-[#5c635e]">
                      {t.score !== undefined
                        ? `Score: ${t.score}%`
                        : "Not graded yet"}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    t.markedDone
                      ? "bg-[#edf4f0] text-[#2e6b4e]"
                      : "border border-[#e4e2dc] bg-white text-[#5c635e]"
                  }`}
                >
                  {t.markedDone ? "Done" : "Mark Done"}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="manuscript-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2 border-b border-[#e4e2dc] pb-2.5">
            <BookOpenCheck className="h-4 w-4 text-[#2f5249]" />
            <h2 className="text-sm font-semibold text-[#1f2421]">
              {language === "hi"
                ? "गृहकार्य पूर्ण चिह्नित करें"
                : "Mark Homeworks Done"}
            </h2>
          </div>
          <div className="space-y-2">
            {homework.map((hw) => (
              <button
                key={hw.id}
                type="button"
                onClick={() =>
                  void handleToggle("homework", hw.id, !hw.markedDone)
                }
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-2.5 text-left hover:bg-[#f1efea]"
              >
                <div className="flex items-center gap-2.5">
                  {hw.markedDone ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2e6b4e]" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-[#5c635e]" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-[#1f2421]">
                      {hw.title}
                    </p>
                    <p className="text-[11px] text-[#5c635e]">
                      Due {hw.dueDate}
                      {hw.crossCheck ? ` • ${hw.crossCheck.overallScore}%` : ""}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    hw.markedDone
                      ? "bg-[#edf4f0] text-[#2e6b4e]"
                      : "border border-[#e4e2dc] bg-white text-[#5c635e]"
                  }`}
                >
                  {hw.markedDone ? "Done" : "Mark Done"}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="manuscript-card rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-[#1f2421]">
          {language === "hi"
            ? "नई कक्षा उपस्थिति या कार्य जोड़ें"
            : "Log Class Attended / Study Session"}
        </h2>
        <form
          onSubmit={handleAddEntry}
          className="mt-3 grid gap-3 sm:grid-cols-12"
        >
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as TrackerCategory)}
            className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-xs font-medium sm:col-span-3"
          >
            <option value="class_attended">
              {language === "hi" ? "कक्षा उपस्थिति" : "Class Attended"}
            </option>
            <option value="homework_done">
              {language === "hi" ? "गृहकार्य पूर्ण" : "Homework Done"}
            </option>
            <option value="test_done">
              {language === "hi" ? "परीक्षा पूर्ण" : "Test Done"}
            </option>
          </select>

          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={
              language === "hi"
                ? "उदा. गीता अध्याय २ पाठ १"
                : "e.g. Attended Sandhi Live Lesson"
            }
            className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-xs sm:col-span-4"
          />

          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-xs sm:col-span-2"
          />

          <input
            type="number"
            min={5}
            max={180}
            value={newDuration}
            onChange={(e) => setNewDuration(e.target.value)}
            placeholder="Mins"
            className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-xs sm:col-span-1"
          />

          <button
            type="submit"
            className="calm-primary-btn inline-flex items-center justify-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold sm:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" />
            {language === "hi" ? "जोड़ें" : "Log Entry"}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap gap-2">
          {(
            [
              { id: "all", label: language === "hi" ? "सभी" : "All" },
              {
                id: "class_attended",
                label: language === "hi" ? "कक्षाएँ" : "Classes Attended",
              },
              {
                id: "test_done",
                label: language === "hi" ? "परीक्षाएँ" : "Tests Done",
              },
              {
                id: "homework_done",
                label: language === "hi" ? "गृहकार्य" : "Homeworks Done",
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                filter === f.id
                  ? "bg-[#2f5249] text-white"
                  : "border border-[#e4e2dc] bg-[#f7f6f2] text-[#5c635e]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          {filteredEntries.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2]/70 px-3.5 py-2.5"
            >
              <button
                type="button"
                onClick={() =>
                  void handleToggle("tracker", entry.id, !entry.completed)
                }
                className="flex items-center gap-2.5 text-left"
              >
                {entry.completed ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2e6b4e]" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-[#5c635e]" />
                )}
                <div>
                  <p className="text-xs font-semibold text-[#1f2421]">
                    {entry.title}
                  </p>
                  <p className="text-[11px] text-[#5c635e]">
                    {entry.date} • {entry.category.replace("_", " ")}
                    {entry.durationMinutes
                      ? ` • ${entry.durationMinutes} min`
                      : ""}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => void handleDeleteEntry(entry.id)}
                className="rounded-lg p-1.5 text-[#5c635e] hover:bg-[#fbf3f3] hover:text-[#9b4a4a]"
                title="Delete entry"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
