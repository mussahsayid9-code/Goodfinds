import { auth } from "@/auth";
import { cookies } from "next/headers";
import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const session = await auth();
  const cookieStore = await cookies();

  const cookieNames = cookieStore.getAll().map((cookie) => cookie.name);

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
  });

  return NextResponse.json({
    sessionExists: !!session,
    userExists: !!session?.user,
    cookieNames: cookieNames.filter((name) =>
      name.toLowerCase().includes("authjs"),
    ),
    jwtDecoded: !!token,
    djangoTokenExists: typeof token?.djangoToken === "string",
  });
}