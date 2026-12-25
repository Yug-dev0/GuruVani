import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/apiAuth";
import { getAuthenticatedUser } from "@/services/authService";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch (err) {
    return apiErrorResponse(err, "Session verification failed.");
  }
}
