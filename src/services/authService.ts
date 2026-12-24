import { PublicUser, SanskritLevel, TeachingLanguage } from "@/domain/types";
import {
  clearSessionCookie,
  getSessionIdFromCookie,
  setSessionCookie,
} from "@/lib/authCookie";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  createSession,
  createUser,
  deleteSession,
  findUserByEmail,
  findUserById,
  findValidSession,
  toPublicUser,
} from "@/repositories/userRepository";
import { ensureDailyLessonNotification } from "@/repositories/trackerRepository";
import { listChaptersByUser } from "@/repositories/chapterRepository";

export async function getAuthenticatedUser(): Promise<PublicUser | null> {
  const sessionId = await getSessionIdFromCookie();
  if (!sessionId) return null;
  const session = await findValidSession(sessionId);
  if (!session) return null;
  const user = await findUserById(session.userId);
  if (!user) return null;
  return toPublicUser(user);
}

export async function getAuthenticatedUserRecord() {
  const sessionId = await getSessionIdFromCookie();
  if (!sessionId) return null;
  const session = await findValidSession(sessionId);
  if (!session) return null;
  return findUserById(session.userId);
}

export async function signUpUser(params: {
  name: string;
  email: string;
  password: string;
  preferredLanguage?: TeachingLanguage;
  level?: SanskritLevel;
}): Promise<PublicUser> {
  const email = params.email.trim().toLowerCase();
  const name = params.name.trim();
  if (!name || name.length < 2 || name.length > 80) {
    throw new Error("Please enter your full name (2 to 80 characters).");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    throw new Error("Please enter a valid email address.");
  }
  if (
    !params.password ||
    params.password.length < 8 ||
    params.password.length > 128 ||
    !/[A-Za-z]/.test(params.password) ||
    !/\d/.test(params.password)
  ) {
    throw new Error(
      "Password must be 8–128 characters and include both letters and numbers."
    );
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    throw new Error("An account with this email already exists. Please sign in.");
  }

  const user = await createUser({
    name,
    email,
    passwordHash: hashPassword(params.password),
    preferredLanguage: params.preferredLanguage ?? "en",
    dailyReminderTime: "19:00",
    notificationsEnabled: true,
    level: params.level ?? "Prarambhika",
    aiProvider: "auto",
  });

  const session = await createSession(user.id);
  await setSessionCookie(session.id);
  await ensureDailyLessonNotification(user.id);

  return toPublicUser(user);
}

export async function signInUser(params: {
  email: string;
  password: string;
}): Promise<PublicUser> {
  const email = params.email.trim().toLowerCase();
  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(params.password, user.passwordHash)) {
    throw new Error("Invalid email or password.");
  }

  const session = await createSession(user.id);
  await setSessionCookie(session.id);

  const chapters = await listChaptersByUser(user.id);
  await ensureDailyLessonNotification(user.id, chapters[0]?.title);

  return toPublicUser(user);
}

export async function signOutUser(): Promise<void> {
  const sessionId = await getSessionIdFromCookie();
  if (sessionId) {
    await deleteSession(sessionId);
  }
  await clearSessionCookie();
}
