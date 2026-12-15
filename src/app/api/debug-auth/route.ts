import { auth } from "@/auth";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();

  return NextResponse.json({
    sessionExists: !!session,
    user: session?.user ?? null,
    djangoTokenAvailable: false,
  });
}