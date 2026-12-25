import { NextResponse } from "next/server";
import { UserAccount } from "@/domain/types";
import { getAuthenticatedUserRecord } from "@/services/authService";

export function isQuotaExceededError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /RESOURCE_EXHAUSTED|Quota exceeded/i.test(msg);
}

export function apiErrorResponse(
  err: unknown,
  fallbackMessage: string,
  defaultStatus = 500
): NextResponse {
  if (isQuotaExceededError(err)) {
    return NextResponse.json(
      {
        error:
          "Firestore daily quota temporarily exceeded on the Firebase Spark plan. Please wait for the daily reset or upgrade to Firebase Blaze.",
      },
      { status: 503 }
    );
  }
  const message = err instanceof Error ? err.message : fallbackMessage;
  return NextResponse.json({ error: message }, { status: defaultStatus });
}

/**
 * Loads the authenticated user record while returning clean JSON errors on
 * unauthenticated requests (401) or upstream Firestore quota/network issues (503/500).
 */
export async function requireAuthenticatedUser(): Promise<
  | { user: UserAccount; response?: never }
  | { user?: never; response: NextResponse }
> {
  try {
    const user = await getAuthenticatedUserRecord();
    if (!user) {
      return {
        response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      };
    }
    return { user };
  } catch (err) {
    return {
      response: apiErrorResponse(err, "Authentication check failed."),
    };
  }
}
