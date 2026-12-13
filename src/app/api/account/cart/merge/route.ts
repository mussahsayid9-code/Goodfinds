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

const productIds = new Set(products.map((product) => product.id));
const maxQuantity = 999;

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return noStoreJson({ message: "Cross-origin request blocked." }, 403);
  }

  try {
    const token = await getToken({
      req: request,
      secret: process.env.AUTH_SECRET,
    });
    const djangoToken = token?.djangoToken;
    if (typeof djangoToken !== "string") {
      return noStoreJson(
        { message: "Sign in with your customer account to use your cart." },
        401,
      );
    }

    const data = await readLimitedJsonBody(request, 8 * 1024);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return noStoreJson({ message: "Invalid cart migration details." }, 400);
    }

    const input = data as Record<string, unknown>;
    if (
      typeof input.migration_id !== "string" ||
      !/^[A-Za-z0-9-]{16,64}$/.test(input.migration_id) ||
      !Array.isArray(input.items) ||
      input.items.length > productIds.size
    ) {
      return noStoreJson({ message: "Invalid cart migration details." }, 400);
    }

    const quantities = new Map<string, number>();
    for (const item of input.items) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return noStoreJson({ message: "Invalid cart migration details." }, 400);
      }

      const line = item as Record<string, unknown>;
      if (
        typeof line.product_id !== "string" ||
        !productIds.has(line.product_id) ||
        typeof line.quantity !== "number" ||
        !Number.isInteger(line.quantity) ||
        line.quantity < 1 ||
        line.quantity > maxQuantity
      ) {
        return noStoreJson({ message: "Invalid cart migration details." }, 400);
      }

      const total = (quantities.get(line.product_id) ?? 0) + line.quantity;
      if (total > maxQuantity) {
        return noStoreJson(
          { message: `A product can have at most ${maxQuantity} in your cart.` },
          400,
        );
      }
      quantities.set(line.product_id, total);
    }

    const body = JSON.stringify({
      migration_id: input.migration_id,
      items: Array.from(quantities, ([product_id, quantity]) => ({
        product_id,
        quantity,
      })),
    });
    const response = await fetch(djangoApiUrl("api/auth/cart/merge/"), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${djangoToken}`,
        "Content-Type": "application/json",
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
