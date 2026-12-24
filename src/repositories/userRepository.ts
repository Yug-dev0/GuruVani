import crypto from "crypto";
import { PublicUser, SessionRecord, UserAccount } from "@/domain/types";
import { decryptSecret, encryptSecret } from "@/lib/cryptoVault";
import { readDb, withDbWrite } from "./db";

function hydrateUserSecrets(user: UserAccount | undefined): UserAccount | null {
  if (!user) return null;
  return {
    ...user,
    aiApiKey: decryptSecret(user.aiApiKey),
  };
}

export function toPublicUser(user: UserAccount): PublicUser {
  const { passwordHash: _ph, aiApiKey, ...rest } = user;
  void _ph;
  return {
    ...rest,
    hasCustomAiKey: Boolean(aiApiKey && aiApiKey.trim().length > 0),
  };
}

export async function findUserByEmail(email: string): Promise<UserAccount | null> {
  const db = await readDb();
  const normalized = email.trim().toLowerCase();
  return hydrateUserSecrets(
    db.users.find((u) => u.email.toLowerCase() === normalized)
  );
}

export async function findUserById(userId: string): Promise<UserAccount | null> {
  const db = await readDb();
  return hydrateUserSecrets(db.users.find((u) => u.id === userId));
}

export async function createUser(
  input: Omit<UserAccount, "id" | "createdAt">
): Promise<UserAccount> {
  return withDbWrite((db) => {
    const newUser: UserAccount = {
      ...input,
      aiApiKey: input.aiApiKey ? encryptSecret(input.aiApiKey) : undefined,
      id: `user-${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    return hydrateUserSecrets(newUser)!;
  });
}

export async function updateUser(
  userId: string,
  patch: Partial<
    Pick<
      UserAccount,
      | "name"
      | "preferredLanguage"
      | "dailyReminderTime"
      | "notificationsEnabled"
      | "level"
      | "aiProvider"
      | "aiApiKey"
      | "aiModel"
    >
  >
): Promise<UserAccount | null> {
  return withDbWrite((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;
    if (patch.name !== undefined) user.name = patch.name;
    if (patch.preferredLanguage !== undefined) user.preferredLanguage = patch.preferredLanguage;
    if (patch.dailyReminderTime !== undefined) user.dailyReminderTime = patch.dailyReminderTime;
    if (patch.notificationsEnabled !== undefined) {
      user.notificationsEnabled = patch.notificationsEnabled;
    }
    if (patch.level !== undefined) user.level = patch.level;
    if (patch.aiProvider !== undefined) user.aiProvider = patch.aiProvider;
    if (patch.aiApiKey !== undefined) {
      user.aiApiKey = patch.aiApiKey ? encryptSecret(patch.aiApiKey) : "";
    }
    if (patch.aiModel !== undefined) user.aiModel = patch.aiModel;
    return hydrateUserSecrets(user);
  });
}

export async function createSession(userId: string): Promise<SessionRecord> {
  return withDbWrite((db) => {
    const now = Date.now();
    const session: SessionRecord = {
      id: `sess-${crypto.randomUUID()}`,
      userId,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 14 * 86400_000).toISOString(),
    };
    db.sessions = db.sessions.filter(
      (s) => new Date(s.expiresAt).getTime() > now
    );
    db.sessions.push(session);
    return session;
  });
}

export async function findValidSession(
  sessionId: string
): Promise<SessionRecord | null> {
  const db = await readDb();
  const session = db.sessions.find((s) => s.id === sessionId);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    return null;
  }
  return session;
}

export async function deleteSession(sessionId: string): Promise<void> {
  await withDbWrite((db) => {
    db.sessions = db.sessions.filter((s) => s.id !== sessionId);
  });
}
