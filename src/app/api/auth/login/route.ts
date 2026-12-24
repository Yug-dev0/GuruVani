import { NextResponse } from "next/server";
import {
  checkRateLimit,
  clearLoginRateLimit,
  extractClientIp,
} from "@/lib/cryptoVault";
import { signInUser } from "@/services/authService";

export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const ipRateKey = `login:ip:${ip}`;
  const ipLimit = checkRateLimit(ipRateKey, 12, 15 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many sign-in attempts. Please try again in ${ipLimit.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  let emailKey = "";
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const normalizedEmail = (body.email ?? "").trim().toLowerCase();
    emailKey = normalizedEmail ? `login:email:${normalizedEmail}` : "";
    if (emailKey) {
      const acctLimit = checkRateLimit(emailKey, 8, 15 * 60_000);
      if (!acctLimit.allowed) {
        return NextResponse.json(
          {
            error: `Account temporarily locked due to failed sign-in attempts. Try again in ${acctLimit.retryAfterSeconds}s.`,
          },
          { status: 429 }
        );
      }
    }

    const user = await signInUser({
      email: body.email ?? "",
      password: body.password ?? "",
    });
    clearLoginRateLimit(ipRateKey);
    if (emailKey) clearLoginRateLimit(emailKey);
    return NextResponse.json({ user });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sign in failed" },
      { status: 401 }
    );
  }
}
