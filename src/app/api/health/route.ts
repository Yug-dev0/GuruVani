import { NextResponse } from "next/server";
import { getServerAiKeyPools } from "@/lib/aiKeyPool";
import { isFirebaseConfigured } from "@/lib/firebaseAdmin";
import { isPostgresConfigured } from "@/lib/postgresDb";

export async function GET() {
  const pools = getServerAiKeyPools();
  const totalAiKeys =
    pools.geminiKeys.length +
    pools.groqKeys.length +
    pools.xaiKeys.length +
    pools.openrouterKeys.length +
    pools.openaiKeys.length;

  return NextResponse.json({
    ok: true,
    storage: isPostgresConfigured()
      ? "postgres"
      : isFirebaseConfigured()
      ? "firebase"
      : "local",
    aiReady: totalAiKeys > 0,
    pools: {
      gemini: pools.geminiKeys.length,
      groq: pools.groqKeys.length,
      xaiGrok: pools.xaiKeys.length,
    },
  });
}
