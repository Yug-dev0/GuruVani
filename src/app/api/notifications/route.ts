import { NextResponse } from "next/server";
import { apiErrorResponse, requireAuthenticatedUser } from "@/lib/apiAuth";
import { listChaptersByUser } from "@/repositories/chapterRepository";
import {
  listNotifications,
  markNotificationRead,
} from "@/repositories/trackerRepository";
import { triggerLessonReminderNotification } from "@/services/trackerService";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  try {
    const notifications = await listNotifications(auth.user.id);
    return NextResponse.json({ notifications });
  } catch (err) {
    return apiErrorResponse(err, "Failed to load notifications.");
  }
}

export async function POST() {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  try {
    const chapters = await listChaptersByUser(auth.user.id);
    const notification = await triggerLessonReminderNotification({
      userId: auth.user.id,
      chapterTitle: chapters[0]?.title,
    });
    return NextResponse.json({ notification }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err, "Failed to create notification.");
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  try {
    const body = (await request.json().catch(() => ({}))) as { id?: string };
    const notifications = await markNotificationRead(auth.user.id, body.id);
    return NextResponse.json({ notifications });
  } catch (err) {
    return apiErrorResponse(err, "Failed to update notifications.");
  }
}
