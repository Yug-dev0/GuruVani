"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookMarked,
  BookOpen,
  Camera,
  CheckSquare,
  FileCheck2,
  Home,
  Languages,
  LogOut,
  Menu,
  Mic,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { useGuru } from "@/context/GuruContext";
import { NotificationCenter } from "./NotificationCenter";

const NAV_ITEMS = [
  { href: "/", labelEn: "Study Overview", labelHi: "अध्ययन मुख्य पृष्ठ", icon: Home },
  {
    href: "/gita",
    labelEn: "Bhagavad Gita Audio",
    labelHi: "भगवद्गीता पाठ व हिन्दी",
    icon: BookMarked,
  },
  {
    href: "/chapters",
    labelEn: "Textbook & Chapters",
    labelHi: "पुस्तक व अध्याय",
    icon: BookOpen,
  },
  {
    href: "/tutor",
    labelEn: "Verbal Acharya",
    labelHi: "मौखिक आचार्य",
    icon: Mic,
  },
  {
    href: "/tests",
    labelEn: "Written & Oral Tests",
    labelHi: "लिखित व मौखिक परीक्षा",
    icon: FileCheck2,
  },
  {
    href: "/homework",
    labelEn: "Camera Homework",
    labelHi: "कैमरा गृहकार्य",
    icon: Camera,
  },
  {
    href: "/tracker",
    labelEn: "Study Tracker",
    labelHi: "उपस्थिति व कार्य लॉग",
    icon: CheckSquare,
  },
  {
    href: "/progress",
    labelEn: "Progress & Reports",
    labelHi: "प्रगति व रिपोर्ट",
    icon: BarChart3,
  },
  {
    href: "/settings",
    labelEn: "Settings & Alerts",
    labelHi: "सेटिंग्स व अलर्ट",
    icon: Settings,
  },
  {
    href: "/welcome",
    labelEn: "Landing Page",
    labelHi: "स्वागत पृष्ठ (ॐ)",
    icon: Sparkles,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, language, setLanguage, signOut } = useGuru();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStandaloneView =
    pathname.startsWith("/auth") ||
    pathname.startsWith("/welcome") ||
    (pathname === "/" && !user);

  if (isStandaloneView) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen bg-[#f7f6f2] text-[#1f2421]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#e4e2dc] bg-white lg:flex">
        <Link
          href="/welcome"
          className="flex items-center gap-3 border-b border-[#e4e2dc] px-5 py-5 transition hover:bg-[#f7f6f2]"
          title="Back to Landing Page"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2f5249] font-devanagari text-sm font-bold text-white">
            ॐ
          </div>
          <div>
            <p className="font-serif-display text-lg font-semibold leading-none text-[#1f2421]">
              GuruVani
            </p>
            <p className="font-devanagari mt-1 text-xs font-medium text-[#5c635e]">
              गुरुवाणी • Landing Page
            </p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#ecf2f0] font-semibold text-[#2f5249]"
                    : "text-[#5c635e] hover:bg-[#f7f6f2] hover:text-[#1f2421]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? "text-[#2f5249]" : ""}`}
                />
                <span>{language === "hi" ? item.labelHi : item.labelEn}</span>
              </Link>
            );
          })}
        </nav>

        {user && (
          <div className="border-t border-[#e4e2dc] p-4">
            <div className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] p-3">
              <p className="truncate text-sm font-semibold text-[#1f2421]">
                {user.name}
              </p>
              <p className="truncate text-xs text-[#5c635e]">{user.email}</p>
              <div className="mt-2.5 flex items-center justify-between text-[11px]">
                <span className="rounded-md border border-[#e4e2dc] bg-white px-2 py-0.5 font-medium text-[#2f5249]">
                  {user.level}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1 font-medium text-[#5c635e] hover:text-[#1f2421]"
                >
                  <LogOut className="h-3 w-3" />
                  {language === "hi" ? "लॉग आउट" : "Sign Out"}
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/25 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex w-72 flex-col bg-white p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#e4e2dc] pb-3">
              <span className="font-serif-display text-lg font-semibold text-[#1f2421]">
                GuruVani गुरुवाणी
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1 text-[#5c635e]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-[#ecf2f0] font-semibold text-[#2f5249]"
                        : "text-[#5c635e] hover:bg-[#f7f6f2]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{language === "hi" ? item.labelHi : item.labelEn}</span>
                  </Link>
                );
              })}
            </nav>
            {user && (
              <button
                type="button"
                onClick={() => void signOut()}
                className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-[#e4e2dc] py-2 text-sm font-medium text-[#5c635e]"
              >
                <LogOut className="h-4 w-4" />
                {language === "hi" ? "साइन आउट" : "Sign Out"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#e4e2dc] bg-[#f7f6f2]/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-[#e4e2dc] bg-white p-2 text-[#1f2421] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2f5249]">
                {language === "hi"
                  ? "व्यक्तिगत संस्कृत अध्ययन कक्ष"
                  : "Personal Sanskrit Study Space"}
              </p>
              <p className="text-xs text-[#5c635e]">
                {language === "hi"
                  ? "भगवद्गीता • अध्याय-वार शिक्षण • लिखित व मौखिक परीक्षा"
                  : "Bhagavad Gita • Chapter-Wise Lessons • Written & Oral Exams"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/welcome"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-white px-3 py-2 text-xs font-semibold text-[#2f5249] transition hover:bg-[#ecf2f0]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {language === "hi" ? "स्वागत पृष्ठ" : "Landing Page"}
              </span>
            </Link>

            <div className="flex items-center rounded-xl border border-[#e4e2dc] bg-white p-1">
              <Languages className="ml-2 mr-1 hidden h-4 w-4 text-[#5c635e] sm:block" />
              <button
                type="button"
                onClick={() => void setLanguage("en")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  language === "en"
                    ? "bg-[#2f5249] text-white"
                    : "text-[#5c635e] hover:text-[#1f2421]"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => void setLanguage("hi")}
                className={`font-devanagari rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  language === "hi"
                    ? "bg-[#2f5249] text-white"
                    : "text-[#5c635e] hover:text-[#1f2421]"
                }`}
              >
                हिन्दी
              </button>
            </div>

            <NotificationCenter />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
