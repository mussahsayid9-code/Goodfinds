import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";

export async function getCustomerApiToken(request: NextRequest) {
  const configuredAuthUrl = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL;
  let secureCookie: boolean;

  try {
    const forwardedProtocol = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      .trim();
    const protocol = configuredAuthUrl
      ? new URL(configuredAuthUrl).protocol
      : forwardedProtocol || new URL(request.url).protocol;
    secureCookie = protocol === "https:" || protocol === "https";
  } catch {
    secureCookie = request.nextUrl.protocol === "https:";
  }

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
    secureCookie,
  });

  return typeof token?.djangoToken === "string" ? token.djangoToken : null;
}
