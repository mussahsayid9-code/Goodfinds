import type { NextRequest } from "next/server";
import { djangoApiUrl } from "@/lib/django-api";
import {
  isSameOriginMutation,
  noStoreJson,
  readLimitedJsonBody,
  RequestBodyError,
} from "@/lib/request-security";

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return noStoreJson({ message: "Cross-origin request blocked." }, 403);
  }

  try {
    const body = await readLimitedJsonBody(request, 16 * 1024);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return noStoreJson({ message: "Invalid registration details." }, 400);
    }

    const input = body as Record<string, unknown>;
    if (
      typeof input.full_name !== "string" ||
      input.full_name.trim().length === 0 ||
      input.full_name.length > 150 ||
      typeof input.email !== "string" ||
      input.email.trim().length === 0 ||
      input.email.length > 254 ||
      typeof input.password !== "string" ||
      input.password.length < 8 ||
      input.password.length > 128
    ) {
      return noStoreJson({ message: "Invalid registration details." }, 400);
    }

    const response = await fetch(djangoApiUrl("api/auth/signup/"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: input.full_name.trim(),
        email: input.email.trim(),
        password: input.password,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    const data = await response.json().catch(() => ({
      message: "The registration service returned an invalid response.",
    }));
    return noStoreJson(data, response.status);
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return noStoreJson({ message: error.message }, error.status);
    }

    return noStoreJson(
      { message: "Unable to connect to the registration service." },
      502,
    );
  }
}
