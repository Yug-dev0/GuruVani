"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bell, BellRing, CheckCheck, ExternalLink, X } from "lucide-react";
import { useGuru } from "@/context/GuruContext";

export function NotificationCenter() {
  const {
    notifications,
    unreadCount,
    language,
    markNotificationRead,
    triggerLessonReminder,
  } = useGuru();
  const [open, setOpen] = useState(false);
  const [browserPerm, setBrowserPerm] = useState<string>("default");

  const handleToggleOpen = () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setBrowserPerm(Notification.permission);
    } else {
      setBrowserPerm("unsupported");
    }
    setOpen((v) => !v);
  };

  const requestPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setBrowserPerm(perm);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleToggleOpen}
        className="relative flex items-center gap-2 rounded-xl border border-[#e4e2dc] bg-white px-3 py-2 text-sm font-medium text-[#1f2421] transition hover:bg-[#f1efea]"
        aria-label="Lesson Notifications"
      >
        <Bell className="h-4 w-4 text-[#2f5249]" />
        <span className="hidden sm:inline text-xs font-semibold">
          {language === "hi" ? "सूचनाएँ" : "Reminders"}
        </span>
        {unreadCount > 0 && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2f5249] px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[340px] sm:w-[390px] rounded-2xl border border-[#e4e2dc] bg-white p-4 shadow-lg">
          <div className="mb-3 flex items-center justify-between border-b border-[#e4e2dc] pb-2.5">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-[#2f5249]" />
              <h3 className="text-sm font-semibold text-[#1f2421]">
                {language === "hi" ? "पाठ अनुस्मारक" : "Lesson Reminders"}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markNotificationRead()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2f5249] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  {language === "hi" ? "सभी पढ़ा मानें" : "Mark all read"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-[#5c635e] hover:bg-[#f1efea]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void triggerLessonReminder()}
              className="calm-primary-btn inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
            >
              {language === "hi" ? "अभी पाठ अलर्ट भेजें" : "Send Lesson Reminder"}
            </button>
            {browserPerm !== "granted" && browserPerm !== "unsupported" && (
              <button
                type="button"
                onClick={() => void requestPermission()}
                className="rounded-lg border border-[#e4e2dc] bg-[#f7f6f2] px-2.5 py-1.5 text-xs font-medium text-[#1f2421] hover:bg-[#f1efea]"
              >
                {language === "hi" ? "डेस्कटॉप अलर्ट" : "Enable Desktop Alerts"}
              </button>
            )}
          </div>

          <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5c635e]">
                {language === "hi" ? "कोई सूचना नहीं है।" : "No reminders right now."}
              </p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3 transition ${
                    n.read
                      ? "border-[#e4e2dc] bg-[#f7f6f2]/60"
                      : "border-[#2f5249]/30 bg-[#ecf2f0]/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1f2421]">
                      {language === "hi" ? n.titleHi : n.titleEn}
                    </p>
                    {!n.read && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#2f5249]" />
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5c635e]">
                    {language === "hi" ? n.messageHi : n.messageEn}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <Link
                      href={n.actionHref}
                      onClick={() => {
                        void markNotificationRead(n.id);
                        setOpen(false);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2f5249] hover:underline"
                    >
                      {language === "hi" ? "शुरू करें" : "Open"}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => void markNotificationRead(n.id)}
                        className="text-[11px] text-[#5c635e] hover:text-[#1f2421]"
                      >
                        {language === "hi" ? "पढ़ा गया" : "Dismiss"}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
