import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { djangoApiUrl } from "@/lib/django-api";
import {
  isSameOriginMutation,
  noStoreJson,
  readLimitedJsonBody,
  RequestBodyError,
} from "@/lib/request-security";

type WishlistMethod = "GET" | "POST" | "DELETE";

async function getDjangoToken(request: NextRequest) {
  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
  });

  return typeof token?.djangoToken === "string" ? token.djangoToken : null;
}

async function forwardToDjango(request: NextRequest, method: WishlistMethod) {
  if (method !== "GET" && !isSameOriginMutation(request)) {
    return noStoreJson({ message: "Cross-origin request blocked." }, 403);
  }

  try {
    const djangoToken = await getDjangoToken(request);
    if (!djangoToken) {
      return noStoreJson(
        { message: "Sign in with your customer account to use your wishlist." },
        401,
      );
    }

    let body: string | undefined;
    if (method !== "GET") {
      const data = await readLimitedJsonBody(request, 1024);
      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data) ||
        !("product_id" in data) ||
        typeof data.product_id !== "string" ||
        data.product_id.length > 100
      ) {
        return noStoreJson({ message: "A valid product ID is required." }, 400);
      }

      body = JSON.stringify({ product_id: data.product_id });
    }

    const response = await fetch(djangoApiUrl("api/auth/wishlist/"), {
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
      message: "The wishlist service returned an invalid response.",
    }));
    return noStoreJson(data, response.status);
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return noStoreJson({ message: error.message }, error.status);
    }

    return noStoreJson(
      { message: "Unable to connect to the wishlist service." },
      502,
    );
  }
}

export async function GET(request: NextRequest) {
  return forwardToDjango(request, "GET");
}

export async function POST(request: NextRequest) {
  return forwardToDjango(request, "POST");
}

export async function DELETE(request: NextRequest) {
  return forwardToDjango(request, "DELETE");
}
