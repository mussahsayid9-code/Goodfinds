import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { products } from "@/data/products";
import { djangoApiUrl } from "@/lib/django-api";
import {
  isSameOriginMutation,
  noStoreJson,
  readLimitedJsonBody,
  RequestBodyError,
} from "@/lib/request-security";

type CartMethod = "GET" | "POST" | "PATCH" | "DELETE";
const productIds = new Set(products.map((product) => product.id));
const maxQuantity = 999;

async function getDjangoToken(request: NextRequest) {
  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
  });

  return typeof token?.djangoToken === "string" ? token.djangoToken : null;
}

function validProductId(value: unknown): value is string {
  return typeof value === "string" && productIds.has(value);
}

async function forwardToDjango(request: NextRequest, method: CartMethod) {
  if (method !== "GET" && !isSameOriginMutation(request)) {
    return noStoreJson({ message: "Cross-origin request blocked." }, 403);
  }

  try {
    const djangoToken = await getDjangoToken(request);
    if (!djangoToken) {
      return noStoreJson(
        { message: "Sign in with your customer account to use your cart." },
        401,
      );
    }

    let body: string | undefined;
    if (method !== "GET") {
      const data = await readLimitedJsonBody(request, 1024);
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return noStoreJson({ message: "Invalid cart details." }, 400);
      }

      const input = data as Record<string, unknown>;
      if (method === "POST") {
        if (!validProductId(input.product_id)) {
          return noStoreJson({ message: "Choose a valid product to add." }, 400);
        }
        const quantity = input.quantity ?? 1;
        if (
          typeof quantity !== "number" ||
          !Number.isInteger(quantity) ||
          quantity < 1 ||
          quantity > maxQuantity
        ) {
          return noStoreJson({ message: "Choose a valid cart quantity." }, 400);
        }
        body = JSON.stringify({ product_id: input.product_id, quantity });
      } else if (method === "PATCH") {
        if (
          !validProductId(input.product_id) ||
          typeof input.quantity !== "number" ||
          !Number.isInteger(input.quantity) ||
          input.quantity < 0 ||
          input.quantity > maxQuantity
        ) {
          return noStoreJson({ message: "Choose a valid product and quantity." }, 400);
        }
        body = JSON.stringify({
          product_id: input.product_id,
          quantity: input.quantity,
        });
      } else if (input.clear === true) {
        body = JSON.stringify({ clear: true });
      } else if (validProductId(input.product_id)) {
        body = JSON.stringify({ product_id: input.product_id });
      } else {
        return noStoreJson({ message: "Choose a valid product to remove." }, 400);
      }
    }

    const response = await fetch(djangoApiUrl("api/auth/cart/"), {
      method,
      headers: {
        Authorization: `Bearer ${djangoToken}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    const responseData = await response.json().catch(() => ({
      message: "The cart service returned an invalid response.",
    }));
    return noStoreJson(responseData, response.status);
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return noStoreJson({ message: error.message }, error.status);
    }

    return noStoreJson(
      { message: "Unable to connect to the cart service." },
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

export async function PATCH(request: NextRequest) {
  return forwardToDjango(request, "PATCH");
}

export async function DELETE(request: NextRequest) {
  return forwardToDjango(request, "DELETE");
}
