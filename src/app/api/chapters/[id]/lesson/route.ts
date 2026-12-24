import { NextResponse } from "next/server";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { setLessonCompleted } from "@/services/chapterService";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = (await request.json()) as {
      lessonId?: string;
      completed?: boolean;
    };
    if (!body.lessonId) {
      return NextResponse.json({ error: "lessonId is required" }, { status: 400 });
    }
    const chapter = await setLessonCompleted({
      userId: user.id,
      chapterId: id,
      lessonId: body.lessonId,
      completed: Boolean(body.completed),
    });
    return NextResponse.json({ chapter });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update lesson" },
      { status: 400 }
    );
  }
}
