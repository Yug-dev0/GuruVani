import { NextResponse } from "next/server";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { listChaptersByUser } from "@/repositories/chapterRepository";
import {
  listNotifications,
  markNotificationRead,
} from "@/repositories/trackerRepository";
import { triggerLessonReminderNotification } from "@/services/trackerService";

export async function GET() {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const notifications = await listNotifications(user.id);
  return NextResponse.json({ notifications });
}

export async function POST() {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const chapters = await listChaptersByUser(user.id);
  const notification = await triggerLessonReminderNotification({
    userId: user.id,
    chapterTitle: chapters[0]?.title,
  });
  return NextResponse.json({ notification }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { id?: string };
  const notifications = await markNotificationRead(user.id, body.id);
  return NextResponse.json({ notifications });
}
