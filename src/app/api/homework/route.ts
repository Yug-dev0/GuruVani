import { NextResponse } from "next/server";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { listHomeworkByUser } from "@/repositories/assessmentRepository";

export async function GET() {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const homework = await listHomeworkByUser(user.id);
  return NextResponse.json({ homework });
}
