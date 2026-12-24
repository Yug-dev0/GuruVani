import { NextResponse } from "next/server";
import { signOutUser } from "@/services/authService";

export async function POST() {
  await signOutUser();
  return NextResponse.json({ ok: true });
}
