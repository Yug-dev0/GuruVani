import { NextResponse } from "next/server";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { computeProgressAnalytics } from "@/services/testService";

export async function GET() {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const analytics = await computeProgressAnalytics(user.id);
  return NextResponse.json({ analytics });
}
