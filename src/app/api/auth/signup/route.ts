import { NextResponse } from "next/server";
import { signUpUser } from "@/services/authService";
import { SanskritLevel, TeachingLanguage } from "@/domain/types";
import { checkRateLimit, extractClientIp } from "@/lib/cryptoVault";

export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const limit = checkRateLimit(`signup:ip:${ip}`, 6, 30 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many account creation attempts. Please wait ${limit.retryAfterSeconds}s and try again.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
      preferredLanguage?: TeachingLanguage;
      level?: SanskritLevel;
    };
    const user = await signUpUser({
      name: body.name ?? "",
      email: body.email ?? "",
      password: body.password ?? "",
      preferredLanguage: body.preferredLanguage,
      level: body.level,
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sign up failed" },
      { status: 400 }
    );
  }
}
