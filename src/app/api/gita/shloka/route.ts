import { NextResponse } from "next/server";
import { BHAGAVAD_GITA_LESSONS } from "@/domain/gitaLessons";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { fetchGitaShlokasWithAi } from "@/services/aiService";
import {
  extractGitaVerseNumber,
  getAllGitaVerseCounts,
  getGitaAdhyayaVerses,
  saveGitaAdhyayaVerses,
} from "@/repositories/gitaRepository";

export const maxDuration = 60;

function getChapterMaxVerses(adhyayaNumber: number): number {
  return (
    BHAGAVAD_GITA_LESSONS.find((c) => c.adhyayaNumber === adhyayaNumber)
      ?.totalShlokas ?? 78
  );
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const adhyayaNumber = Math.min(
    18,
    Math.max(1, Number(searchParams.get("adhyaya") ?? 1))
  );

  const [verses, counts] = await Promise.all([
    getGitaAdhyayaVerses(adhyayaNumber),
    getAllGitaVerseCounts(),
  ]);

  return NextResponse.json({ verses, counts });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rl = isUserRateLimited(user.id, "ai", 35, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      adhyayaNumber?: number;
      fromVerse?: number;
      toVerse?: number;
    };
    const adhyayaNumber = Math.min(
      18,
      Math.max(1, Number(body.adhyayaNumber ?? 1))
    );
    const maxVerses = getChapterMaxVerses(adhyayaNumber);
    const fromVerse = Math.min(
      maxVerses,
      Math.max(1, Number(body.fromVerse ?? 1))
    );
    const toVerse = Math.min(
      maxVerses,
      Math.max(fromVerse, Number(body.toVerse ?? fromVerse + 9))
    );

    const existing = await getGitaAdhyayaVerses(adhyayaNumber);
    const haveSet = new Set(existing.map((v) => extractGitaVerseNumber(v)));

    const missing: number[] = [];
    for (let v = fromVerse; v <= toVerse; v++) {
      if (!haveSet.has(v)) missing.push(v);
    }

    let latestList = existing;
    let newlyFetched = 0;

    if (missing.length > 0) {
      let idx = 0;
      while (idx < missing.length) {
        const batchStart = missing[idx];
        let batchEnd = batchStart;
        while (
          idx + 1 < missing.length &&
          missing[idx + 1] - batchStart < 10 &&
          missing[idx + 1] === batchEnd + 1
        ) {
          idx++;
          batchEnd = missing[idx];
        }
        idx++;

        const fetched = await fetchGitaShlokasWithAi({
          user,
          adhyayaNumber,
          fromVerse: batchStart,
          toVerse: batchEnd,
        });

        if (fetched.length > 0) {
          newlyFetched += fetched.length;
          latestList = await saveGitaAdhyayaVerses(adhyayaNumber, fetched);
        }
      }
    }

    if (missing.length > 0 && newlyFetched === 0 && latestList.length === existing.length) {
      return NextResponse.json(
        {
          error:
            "Could not fetch those shlokas right now. Ensure your Gemini API key is configured in Settings.",
        },
        { status: 502 }
      );
    }

    const counts = await getAllGitaVerseCounts();
    return NextResponse.json({
      verses: latestList,
      fetchedCount: newlyFetched,
      counts,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load Gita verses" },
      { status: 400 }
    );
  }
}
