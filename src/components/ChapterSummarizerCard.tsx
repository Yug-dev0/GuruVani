"use client";

import React, { useState } from "react";
import {
  BookOpen,
  FileText,
  Image as ImageIcon,
  Languages,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { Chapter, TeachingLanguage } from "@/domain/types";
import {
  prepareImageForUpload,
  safeReadJsonResponse,
  uploadLargePdfViaChunks,
} from "@/lib/clientUploadPrep";

interface ChapterSummarizerCardProps {
  defaultLanguage: TeachingLanguage;
  onChapterCreated: (chapters: Chapter[]) => void;
}

export function ChapterSummarizerCard({
  defaultLanguage,
  onChapterCreated,
}: ChapterSummarizerCardProps) {
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [summaryLang, setSummaryLang] =
    useState<TeachingLanguage>(defaultLanguage);
  const [splitMode, setSplitMode] = useState<"single" | "textbook">("single");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justGenerated, setJustGenerated] = useState<Chapter[]>([]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError(
        summaryLang === "hi"
          ? "कृपया अध्याय या पुस्तक की PDF या फोटो चुनें।"
          : "Please select a school book PDF or chapter photo."
      );
      return;
    }

    setError(null);
    setUploadProgress(null);
    setUploading(true);
    try {
      const effectiveTitle = title.trim() || file.name.replace(/\.[^.]+$/, "");
      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");
      const DIRECT_UPLOAD_LIMIT = 3.2 * 1024 * 1024;

      let res: Response;
      if (isPdf && file.size > DIRECT_UPLOAD_LIMIT) {
        setUploadProgress("Uploading large PDF securely in chunks (0%)...");
        const uploaded = await uploadLargePdfViaChunks(file, (pct) => {
          setUploadProgress(
            pct < 100
              ? `Uploading large PDF securely in chunks (${pct}%)...`
              : "Analyzing uploaded PDF with Gemini AI..."
          );
        });
        res = await fetch("/api/chapters", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileUri: uploaded.fileUri,
            fileName: file.name,
            mimeType: uploaded.mimeType,
            title: effectiveTitle,
            language: summaryLang,
            splitMode,
          }),
        });
      } else {
        const preparedFile = isPdf
          ? file
          : await prepareImageForUpload(file, 1800, 650 * 1024);

        const fd = new FormData();
        fd.append("file", preparedFile);
        fd.append("title", effectiveTitle);
        fd.append("language", summaryLang);
        fd.append("splitMode", splitMode);

        res = await fetch("/api/chapters", {
          method: "POST",
          body: fd,
        });
      }

      const parsed = await safeReadJsonResponse<{
        chapter?: Chapter;
        chapters?: Chapter[];
        error?: string;
      }>(res);
      const created =
        parsed.data?.chapters ??
        (parsed.data?.chapter ? [parsed.data.chapter] : []);
      if (!parsed.ok || created.length === 0) {
        setError(
          parsed.errorMessage || "Failed to process uploaded book or chapter."
        );
        return;
      }

      setJustGenerated(created);
      setTitle("");
      setFile(null);
      onChapterCreated(created);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Upload failed. Please check your connection and try again."
      );
    } finally {
      setUploadProgress(null);
      setUploading(false);
    }
  };

  const firstChapter = justGenerated[0];
  const activeSummary = firstChapter?.summaries[summaryLang];

  return (
    <section className="manuscript-card rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[#e4e2dc] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ecf2f0] px-3 py-1 text-xs font-semibold text-[#2f5249]">
            <BookOpen className="h-3.5 w-3.5" />
            {summaryLang === "hi"
              ? "स्कूल पुस्तक PDF व अध्याय अपलोड"
              : "School Textbook PDF & Chapter Upload"}
          </div>
          <h2 className="font-serif-display mt-2 text-xl font-semibold text-[#1f2421]">
            {summaryLang === "hi"
              ? "पुस्तक PDF या फोटो अपलोड करें — अध्याय-वार अध्ययन व सारांश"
              : "Upload School Book PDF or Chapter Photo — Teach Chapter-Wise"}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 self-start rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] p-1">
          <Languages className="ml-2 h-4 w-4 text-[#5c635e]" />
          <button
            type="button"
            onClick={() => setSummaryLang("en")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              summaryLang === "en"
                ? "bg-[#2f5249] text-white"
                : "text-[#5c635e] hover:text-[#1f2421]"
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setSummaryLang("hi")}
            className={`font-devanagari rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              summaryLang === "hi"
                ? "bg-[#2f5249] text-white"
                : "text-[#5c635e] hover:text-[#1f2421]"
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      {/* Single Chapter vs Whole Textbook Mode */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSplitMode("single")}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
            splitMode === "single"
              ? "bg-[#ecf2f0] text-[#2f5249] border border-[#2f5249]/30"
              : "border border-[#e4e2dc] bg-[#f7f6f2] text-[#5c635e]"
          }`}
        >
          {summaryLang === "hi" ? "एकल अध्याय (फोटो/PDF)" : "Single Chapter (Photo or PDF)"}
        </button>
        <button
          type="button"
          onClick={() => setSplitMode("textbook")}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
            splitMode === "textbook"
              ? "bg-[#ecf2f0] text-[#2f5249] border border-[#2f5249]/30"
              : "border border-[#e4e2dc] bg-[#f7f6f2] text-[#5c635e]"
          }`}
        >
          {summaryLang === "hi"
            ? "पूरी स्कूल पुस्तक PDF (अध्याय-वार विभाजन)"
            : "Full School Textbook PDF (Split Chapter-Wise)"}
        </button>
      </div>

      <form onSubmit={handleUpload} className="mt-4 grid gap-4 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          <label className="block text-xs font-semibold uppercase tracking-wide text-[#5c635e]">
            {summaryLang === "hi"
              ? "पुस्तक या अध्याय का नाम"
              : "Book or Chapter Title"}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              splitMode === "textbook"
                ? "e.g. Class 8 Ruchira Sanskrit Textbook"
                : "e.g. Chapter 4: Subhashitani"
            }
            className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-2.5 text-sm text-[#1f2421] outline-none focus:border-[#2f5249] focus:bg-white"
          />
        </div>

        <div className="space-y-2 lg:col-span-5">
          <label className="block text-xs font-semibold uppercase tracking-wide text-[#5c635e]">
            {summaryLang === "hi"
              ? "PDF या फोटो फ़ाइल चुनें"
              : "Select PDF or Photo"}
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[#cfd4cf] bg-[#f7f6f2] px-4 py-2.5 text-sm hover:bg-[#f1efea]">
            <span className="flex items-center gap-2 truncate text-[#1f2421]">
              {file ? (
                file.type.includes("pdf") ? (
                  <FileText className="h-4 w-4 shrink-0 text-[#2f5249]" />
                ) : (
                  <ImageIcon className="h-4 w-4 shrink-0 text-[#2f5249]" />
                )
              ) : (
                <UploadCloud className="h-4 w-4 shrink-0 text-[#2f5249]" />
              )}
              <span className="truncate font-medium">
                {file
                  ? file.name
                  : summaryLang === "hi"
                  ? "फोटो या PDF फ़ाइल चुनें..."
                  : "Choose chapter photo or textbook PDF..."}
              </span>
            </span>
            <span className="shrink-0 rounded-lg border border-[#e4e2dc] bg-white px-2.5 py-1 text-xs font-semibold text-[#2f5249]">
              Browse
            </span>
            <input
              type="file"
              accept="image/*,application/pdf,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex items-end lg:col-span-2">
          <button
            type="submit"
            disabled={uploading}
            className="calm-primary-btn flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {summaryLang === "hi" ? "विश्लेषण..." : "Processing..."}
              </>
            ) : (
              <span>{summaryLang === "hi" ? "पाठ बनाएँ" : "Analyze & Teach"}</span>
            )}
          </button>
        </div>
      </form>

      {uploading && (
        <p className="mt-3 text-xs text-[#5c635e]">
          {uploadProgress
            ? uploadProgress
            : splitMode === "textbook"
            ? "Uploading your full school textbook PDF and splitting chapters via Gemini AI... this can take 15–30 seconds for large books."
            : "Uploading & analyzing your chapter with Gemini AI..."}
        </p>
      )}

      {error && (
        <div className="mt-3 rounded-xl border border-[#9b4a4a]/30 bg-[#fbf3f3] px-4 py-2.5 text-xs font-medium text-[#9b4a4a]">
          {error}
        </div>
      )}

      {firstChapter && activeSummary && (
        <div className="mt-5 rounded-2xl border border-[#2f5249]/25 bg-[#ecf2f0]/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#2f5249]">
              {justGenerated.length > 1
                ? `${justGenerated.length} chapters extracted & ready to study!`
                : `Chapter Ready: ${firstChapter.title}`}
            </h3>
            <span className="rounded-full border border-[#e4e2dc] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5c635e]">
              {firstChapter.aiEngineUsed}
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#1f2421]">
            {activeSummary.overview}
          </p>
        </div>
      )}
    </section>
  );
}
