import crypto from "crypto";
import { PublicUser, SessionRecord, UserAccount } from "@/domain/types";
import { decryptSecret, encryptSecret } from "@/lib/cryptoVault";
import {
  deleteDocById,
  getDocById,
  mutateDocById,
  queryCollectionWhere,
  setDocById,
} from "./db";

function hydrateUserSecrets(user: UserAccount | undefined | null): UserAccount | null {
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
  const normalized = email.trim().toLowerCase();
  const matches = await queryCollectionWhere<UserAccount>(
    "users",
    "email",
    normalized,
    1
  );
  return hydrateUserSecrets(matches[0]);
}

export async function findUserById(userId: string): Promise<UserAccount | null> {
  const user = await getDocById<UserAccount>("users", userId);
  return hydrateUserSecrets(user);
}

export async function createUser(
  input: Omit<UserAccount, "id" | "createdAt">
): Promise<UserAccount> {
  const newUser: UserAccount = {
    ...input,
    email: input.email.trim().toLowerCase(),
    aiApiKey: input.aiApiKey ? encryptSecret(input.aiApiKey) : undefined,
    id: `user-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
  };
  await setDocById("users", newUser);
  return hydrateUserSecrets(newUser)!;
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
  const updated = await mutateDocById<UserAccount>("users", userId, (user) => {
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
    return user;
  });
  return hydrateUserSecrets(updated);
}

export async function createSession(userId: string): Promise<SessionRecord> {
  const now = Date.now();
  const session: SessionRecord = {
    id: `sess-${crypto.randomUUID()}`,
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 14 * 86400_000).toISOString(),
  };
  await setDocById("sessions", session);
  return session;
}

export async function findValidSession(
  sessionId: string
): Promise<SessionRecord | null> {
  const session = await getDocById<SessionRecord>("sessions", sessionId);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    return null;
  }
  return session;
}

export async function deleteSession(sessionId: string): Promise<void> {
  await deleteDocById("sessions", sessionId);
}
