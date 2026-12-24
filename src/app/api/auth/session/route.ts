import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/services/authService";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user });
}
