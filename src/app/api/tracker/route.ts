import { NextResponse } from "next/server";
import { TrackerCategory } from "@/domain/types";
import { apiErrorResponse, requireAuthenticatedUser } from "@/lib/apiAuth";
import {
  addOrUpdateTrackerItem,
  getTrackerSnapshot,
  removeTrackerItem,
  toggleTrackerOrAssessmentDone,
} from "@/services/trackerService";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  try {
    const entries = await getTrackerSnapshot(auth.user.id);
    return NextResponse.json({ entries });
  } catch (err) {
    return apiErrorResponse(err, "Failed to load study tracker.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  try {
    const body = (await request.json()) as {
      category?: TrackerCategory;
      title?: string;
      date?: string;
      completed?: boolean;
      chapterTitle?: string;
      durationMinutes?: number;
      notes?: string;
    };
    const category: TrackerCategory =
      body.category === "test_done" || body.category === "homework_done"
        ? body.category
        : "class_attended";

    const entry = await addOrUpdateTrackerItem({
      userId: auth.user.id,
      category,
      title: body.title ?? "",
      date: body.date ?? new Date().toISOString().slice(0, 10),
      completed: body.completed ?? true,
      chapterTitle: body.chapterTitle,
      durationMinutes: body.durationMinutes,
      notes: body.notes,
    });
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err, "Could not add tracker entry", 400);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  try {
    const body = (await request.json()) as {
      kind?: "tracker" | "test" | "homework";
      id?: string;
      completed?: boolean;
    };
    if (!body.id || !body.kind) {
      return NextResponse.json({ error: "kind and id are required" }, { status: 400 });
    }
    await toggleTrackerOrAssessmentDone({
      userId: auth.user.id,
      kind: body.kind,
      id: body.id,
      completed: Boolean(body.completed),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err, "Could not toggle completion", 400);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }
    await removeTrackerItem(auth.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err, "Could not delete entry", 400);
  }
}
