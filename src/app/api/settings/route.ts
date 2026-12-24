import { NextResponse } from "next/server";
import {
  AiProviderMode,
  SanskritLevel,
  TeachingLanguage,
} from "@/domain/types";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { toPublicUser, updateUser } from "@/repositories/userRepository";

export async function GET() {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    user: toPublicUser(user),
    serverEnvProviders: {
      openrouter: Boolean(process.env.OPENROUTER_API_KEY),
      gemini: Boolean(process.env.GEMINI_API_KEY),
      openai: Boolean(process.env.OPENAI_API_KEY),
    },
  });
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    name?: string;
    preferredLanguage?: TeachingLanguage;
    dailyReminderTime?: string;
    notificationsEnabled?: boolean;
    level?: SanskritLevel;
    aiProvider?: AiProviderMode;
    aiApiKey?: string;
    aiModel?: string;
    clearCustomAiKey?: boolean;
  };

  const validLevels = new Set<SanskritLevel>(["Prarambhika", "Praveshika", "Madhyama"]);
  const validProviders = new Set<AiProviderMode>(["auto", "gemini", "openrouter", "openai", "offline"]);
  const cleanName = body.name?.trim();
  const reminderOk =
    typeof body.dailyReminderTime === "string" &&
    /^\d{2}:\d{2}$/.test(body.dailyReminderTime)
      ? body.dailyReminderTime
      : undefined;

  const updated = await updateUser(user.id, {
    name: cleanName && cleanName.length >= 2 && cleanName.length <= 80 ? cleanName : undefined,
    preferredLanguage:
      body.preferredLanguage === "hi"
        ? "hi"
        : body.preferredLanguage === "en"
        ? "en"
        : undefined,
    dailyReminderTime: reminderOk,
    notificationsEnabled:
      typeof body.notificationsEnabled === "boolean"
        ? body.notificationsEnabled
        : undefined,
    level: body.level && validLevels.has(body.level) ? body.level : undefined,
    aiProvider:
      body.aiProvider && validProviders.has(body.aiProvider)
        ? body.aiProvider
        : undefined,
    aiApiKey: body.clearCustomAiKey
      ? ""
      : body.aiApiKey !== undefined && body.aiApiKey.trim().length > 0
      ? body.aiApiKey.trim().slice(0, 300)
      : undefined,
    aiModel: body.aiModel?.trim().slice(0, 100),
  });

  if (!updated) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ user: toPublicUser(updated) });
}
