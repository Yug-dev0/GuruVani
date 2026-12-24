"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  LessonNotification,
  PublicUser,
  TeachingLanguage,
} from "@/domain/types";

interface GuruContextValue {
  user: PublicUser | null;
  loadingUser: boolean;
  language: TeachingLanguage;
  notifications: LessonNotification[];
  unreadCount: number;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  setLanguage: (lang: TeachingLanguage) => Promise<void>;
  markNotificationRead: (id?: string) => Promise<void>;
  triggerLessonReminder: () => Promise<void>;
  signOut: () => Promise<void>;
}

const GuruContext = createContext<GuruContextValue | undefined>(undefined);

export function GuruProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [language, setLanguageState] = useState<TeachingLanguage>("en");
  const [notifications, setNotifications] = useState<LessonNotification[]>([]);
  const pathname = usePathname();
  const router = useRouter();

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications: LessonNotification[];
      };
      setNotifications(data.notifications || []);
    } catch {
      // Ignore network glitch
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        setLoadingUser(false);
        return;
      }
      const data = (await res.json()) as { user: PublicUser | null };
      setUser(data.user);
      if (data.user) {
        setLanguageState(data.user.preferredLanguage);
        await refreshNotifications();
      }
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    let active = true;
    async function syncSession() {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (!active) return;
        if (!res.ok) {
          setUser(null);
          setLoadingUser(false);
          return;
        }
        const data = (await res.json()) as { user: PublicUser | null };
        if (!active) return;
        setUser(data.user);
        if (data.user) {
          setLanguageState(data.user.preferredLanguage);
          const nRes = await fetch("/api/notifications", { cache: "no-store" });
          if (nRes.ok && active) {
            const nData = (await nRes.json()) as {
              notifications: LessonNotification[];
            };
            setNotifications(nData.notifications || []);
          }
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoadingUser(false);
      }
    }
    void syncSession();
    return () => {
      active = false;
    };
  }, [pathname]);

  const setLanguage = useCallback(
    async (lang: TeachingLanguage) => {
      setLanguageState(lang);
      if (!user) return;
      try {
        const res = await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferredLanguage: lang }),
        });
        if (res.ok) {
          const data = (await res.json()) as { user: PublicUser };
          setUser(data.user);
        }
      } catch {
        // Optimistic UI remains
      }
    },
    [user]
  );

  const markNotificationRead = useCallback(async (id?: string) => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          notifications: LessonNotification[];
        };
        setNotifications(data.notifications || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const triggerLessonReminder = useCallback(async () => {
    const res = await fetch("/api/notifications", { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as {
        notification: LessonNotification;
      };
      await refreshNotifications();
      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted" &&
        data.notification
      ) {
        const title =
          language === "hi"
            ? data.notification.titleHi
            : data.notification.titleEn;
        const body =
          language === "hi"
            ? data.notification.messageHi
            : data.notification.messageEn;
        new Notification(title, { body });
      }
    }
  }, [language, refreshNotifications]);

  // Scheduled daily reminder watcher
  useEffect(() => {
    if (!user || !user.notificationsEnabled || !user.dailyReminderTime) return;
    const interval = setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const currentHm = `${hh}:${mm}`;
      const todayKey = now.toISOString().slice(0, 10);
      const storageKey = `guruvani_reminded_${user.id}_${todayKey}`;
      if (
        currentHm === user.dailyReminderTime &&
        !localStorage.getItem(storageKey)
      ) {
        localStorage.setItem(storageKey, "1");
        void triggerLessonReminder();
      }
    }, 20_000);
    return () => clearInterval(interval);
  }, [user, triggerLessonReminder]);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setNotifications([]);
    router.push("/auth");
    router.refresh();
  }, [router]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <GuruContext.Provider
      value={{
        user,
        loadingUser,
        language,
        notifications,
        unreadCount,
        refreshUser,
        refreshNotifications,
        setLanguage,
        markNotificationRead,
        triggerLessonReminder,
        signOut,
      }}
    >
      {children}
    </GuruContext.Provider>
  );
}

export function useGuru() {
  const ctx = useContext(GuruContext);
  if (!ctx) {
    throw new Error("useGuru must be used within GuruProvider");
  }
  return ctx;
}
