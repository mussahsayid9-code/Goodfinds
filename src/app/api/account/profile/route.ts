import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { djangoApiUrl } from "@/lib/django-api";
import {
  isSameOriginMutation,
  noStoreJson,
  readLimitedJsonBody,
  RequestBodyError,
} from "@/lib/request-security";

async function getDjangoToken(request: NextRequest) {
  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
  });

  return typeof token?.djangoToken === "string" ? token.djangoToken : null;
}

async function forwardToDjango(
  request: NextRequest,
  method: "GET" | "PATCH",
) {
  if (method === "PATCH" && !isSameOriginMutation(request)) {
    return noStoreJson({ message: "Cross-origin request blocked." }, 403);
  }

  try {
    const djangoToken = await getDjangoToken(request);
    if (!djangoToken) {
      return noStoreJson(
        {
          message:
            "Your account does not have a linked customer profile. Please sign in with your email and password.",
        },
        401,
      );
    }

    let body: string | undefined;
    if (method === "PATCH") {
      const data = await readLimitedJsonBody(request, 8 * 1024);
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return noStoreJson({ message: "Invalid profile details." }, 400);
      }

      const input = data as Record<string, unknown>;
      const updates: Record<string, string> = {};
      for (const [field, maxLength] of [
        ["full_name", 150],
        ["email", 254],
      ] as const) {
        if (!(field in input)) continue;
        const value = input[field];
        if (typeof value !== "string" || value.length > maxLength) {
          return noStoreJson({ message: "Invalid profile details." }, 400);
        }
        updates[field] = value;
      }

      if (Object.keys(updates).length === 0) {
        return noStoreJson({ message: "No profile details were provided." }, 400);
      }
      body = JSON.stringify(updates);
    }

    const response = await fetch(djangoApiUrl("api/auth/profile/"), {
      method,
      headers: {
        Authorization: `Bearer ${djangoToken}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    const data = await response.json().catch(() => ({
      message: "The profile service returned an invalid response.",
    }));
    return noStoreJson(data, response.status);
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return noStoreJson({ message: error.message }, error.status);
    }

    return noStoreJson(
      { message: "Unable to connect to the profile service." },
      502,
    );
  }
}

export async function GET(request: NextRequest) {
  return forwardToDjango(request, "GET");
}

export async function PATCH(request: NextRequest) {
  return forwardToDjango(request, "PATCH");
}
