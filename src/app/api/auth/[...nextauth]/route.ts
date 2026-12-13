import { handlers } from "@/auth";
import type { NextRequest } from "next/server";

function makeSessionCookieTemporary(response: Response) {
  // Keep active sessions browser-session-only, but preserve Auth.js deletion
  // attributes so sign-out always removes the cookie immediately.
  const cookies = response.headers.getSetCookie();

  if (!cookies.length) {
    return response;
  }

  const headers = new Headers(response.headers);
  headers.delete("set-cookie");

  for (const cookie of cookies) {
    const cookieName = cookie.slice(0, cookie.indexOf("="));
    const cookieValue = cookie.slice(
      cookie.indexOf("=") + 1,
      cookie.indexOf(";") === -1 ? undefined : cookie.indexOf(";"),
    );
    const isSessionCookie = /^(?:__Secure-)?authjs\.session-token(?:\.\d+)?$/i.test(
      cookieName,
    );
    const isCookieDeletion =
      cookieValue === "" || /;\s*max-age=0(?:;|$)/i.test(cookie);

    headers.append(
      "set-cookie",
      isSessionCookie && !isCookieDeletion
        ? cookie.replace(/;\s*(?:expires|max-age)=[^;]*/gi, "")
        : cookie,
    );
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function GET(request: NextRequest) {
  return makeSessionCookieTemporary(await handlers.GET(request));
}

export async function POST(request: NextRequest) {
  return makeSessionCookieTemporary(await handlers.POST(request));
}
