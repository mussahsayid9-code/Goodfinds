
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSession } from "next-auth/react";
import { products } from "@/data/products";

export type CartItem = { productId: string; quantity: number };

type CartRequest = {
  method: "POST" | "PATCH" | "DELETE";
  body: Record<string, string | number | boolean>;
};

type CartUpdater = (items: CartItem[]) => CartItem[];

type PendingCartMutation = {
  ownerKey: string;
  updateItems: CartUpdater;
  request: CartRequest;
  sequence: number;
  resolve: () => void;
  reject: (error: unknown) => void;
};

const cartStorageKey = "goodfinds-cart-v1";
const cartMigrationIdKey = "goodfinds-cart-migration-id-v1";
const maxCartQuantity = 999;
const productIds = new Set(products.map((product) => product.id));

function normalizeCartItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];

  const quantities = new Map<string, number>();

  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;

    const cartItem = item as Record<string, unknown>;

    // Accept both Django's product_id and the frontend's productId.
    const productId = cartItem.productId ?? cartItem.product_id;

    if (
      typeof productId !== "string" ||
      !productIds.has(productId) ||
      typeof cartItem.quantity !== "number" ||
      !Number.isInteger(cartItem.quantity) ||
      cartItem.quantity < 1 ||
      cartItem.quantity > maxCartQuantity
    ) {
      continue;
    }

    const total =
      (quantities.get(productId) ?? 0) + cartItem.quantity;

    if (total <= maxCartQuantity) {
      quantities.set(productId, total);
    }
  }

  return Array.from(quantities, ([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

function newCartMigrationId() {
  return window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function readGuestCart() {
  try {
    const storedCart = window.localStorage.getItem(cartStorageKey);
    const value: unknown = storedCart ? JSON.parse(storedCart) : [];
    return {
      items: normalizeCartItems(value),
      migrationId: window.localStorage.getItem(cartMigrationIdKey),
      error: "",
    };
  } catch {
    return {
      items: [] as CartItem[],
      migrationId: null,
      error: "Your saved cart could not be read from this browser.",
    };
  }
}

function writeGuestCart(items: CartItem[]) {
  window.localStorage.setItem(cartStorageKey, JSON.stringify(items));
  if (items.length > 0) {
    window.localStorage.setItem(cartMigrationIdKey, newCartMigrationId());
  } else {
    window.localStorage.removeItem(cartMigrationIdKey);
  }
}

type StoreContextValue = {
  cartItems: CartItem[];
  cartCount: number;
  cartLoading: boolean;
  cartError: string;
  refreshCart: () => void;
  addToCart: (productId: string) => Promise<void>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  wishlistProductIds: string[];
  wishlistLoading: boolean;
  wishlistError: string;
  wishlistPendingIds: string[];
  refreshWishlist: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  removeWishlistItem: (productId: string) => Promise<void>;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const session = useSession();
  const sessionUser = session.data?.user as { id?: string } | undefined;
  const customerId = sessionUser?.id ?? null;
  const ownerKey =
    session.status === "loading"
      ? null
      : session.status === "authenticated"
        ? `customer:${customerId ?? "unknown"}`
        : "guest";

  const [storedCartItems, setStoredCartItems] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [cartOwner, setCartOwner] = useState<string | null>(null);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState("");
  const [cartReloadKey, setCartReloadKey] = useState(0);
  const [wishlistProductIds, setWishlistProductIds] = useState<string[]>([]);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [wishlistError, setWishlistError] = useState("");
  const [wishlistPendingIds, setWishlistPendingIds] = useState<string[]>([]);

  const cartItemsRef = useRef<CartItem[]>([]);
  const cartOwnerRef = useRef<string | null>(null);
  const ownerKeyRef = useRef<string | null>(ownerKey);
  const generationRef = useRef(0);
  const mutationSequenceRef = useRef(0);
  const cartQueueRef = useRef<Promise<void>>(Promise.resolve());
  const cartReadyRef = useRef(false);
  const pendingCartMutationsRef = useRef<PendingCartMutation[]>([]);
  ownerKeyRef.current = ownerKey;

  const refreshCart = useCallback(() => {
    setCartReloadKey((current) => current + 1);
  }, []);

  const persistCustomerCartRequest = useCallback(
    (
      request: CartRequest,
      activeOwner: string,
      sequence: number,
    ): Promise<void> => {
      const generation = generationRef.current;
      const sendRequest = async () => {
        if (
          generationRef.current !== generation ||
          ownerKeyRef.current !== activeOwner
        ) {
          return;
        }

        const response = await fetch("/api/account/cart", {
          method: request.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request.body),
          cache: "no-store",
        });
        const data = (await response.json().catch(() => ({}))) ?? {};
        if (!response.ok) {
          throw new Error(
            typeof data.message === "string"
              ? data.message
              : "Unable to update your cart.",
          );
        }
        if (!Array.isArray(data.items)) {
          throw new Error("The cart service returned an invalid cart.");
        }

        if (
          generationRef.current === generation &&
          ownerKeyRef.current === activeOwner &&
          sequence === mutationSequenceRef.current
        ) {
          const confirmedItems = normalizeCartItems(data.items);
          cartItemsRef.current = confirmedItems;
          setStoredCartItems(confirmedItems);
        }
      };

      const operation = cartQueueRef.current.then(sendRequest).catch(async (error) => {
        if (
          generationRef.current === generation &&
          ownerKeyRef.current === activeOwner &&
          sequence === mutationSequenceRef.current
        ) {
          setCartError(
            error instanceof Error ? error.message : "Unable to update your cart.",
          );

          try {
            const response = await fetch("/api/account/cart", {
              method: "GET",
              cache: "no-store",
            });
            const data = (await response.json().catch(() => ({}))) ?? {};
            if (
              response.ok &&
              Array.isArray(data.items) &&
              generationRef.current === generation &&
              ownerKeyRef.current === activeOwner &&
              sequence === mutationSequenceRef.current
            ) {
              const confirmedItems = normalizeCartItems(data.items);
              cartItemsRef.current = confirmedItems;
              setStoredCartItems(confirmedItems);
            }
          } catch {
            // Keep the optimistic cart visible and let the user retry later.
          }
        }
        throw error;
      });

      const result = operation.then(() => {
        if (
          generationRef.current === generation &&
          ownerKeyRef.current === activeOwner &&
          sequence === mutationSequenceRef.current
        ) {
          setCartError("");
        }
      });
      cartQueueRef.current = result.then(
        () => undefined,
        () => undefined,
      );
      return result;
    },
    [],
  );

  useEffect(() => {
    if (ownerKey === null) return;

    const generation = ++generationRef.current;
    const activeOwner = ownerKey;
    const isCurrent = () =>
      generationRef.current === generation &&
      ownerKeyRef.current === activeOwner;

    const staleMutations = pendingCartMutationsRef.current.filter(
      (mutation) => mutation.ownerKey !== activeOwner,
    );
    pendingCartMutationsRef.current = pendingCartMutationsRef.current.filter(
      (mutation) => mutation.ownerKey === activeOwner,
    );
    for (const mutation of staleMutations) {
      mutation.reject(new Error("Your sign-in changed before the cart update completed."));
    }

    cartReadyRef.current = false;
    cartQueueRef.current = Promise.resolve();
    cartItemsRef.current = [];
    cartOwnerRef.current = null;
    setStoredCartItems([]);
    setCartOwner(null);
    setCartLoading(true);
    setCartError("");

    const showCart = (items: CartItem[]) => {
      const queued = pendingCartMutationsRef.current.filter(
        (mutation) => mutation.ownerKey === activeOwner,
      );
      const optimisticItems = queued.reduce(
        (currentItems, mutation) => mutation.updateItems(currentItems),
        items,
      );
      cartItemsRef.current = optimisticItems;
      cartOwnerRef.current = activeOwner;
      setStoredCartItems(optimisticItems);
      setCartOwner(activeOwner);
    };

    const finishCustomerCartLoad = (baseItems: CartItem[], error = "") => {
      if (!isCurrent()) return;

      const pending = pendingCartMutationsRef.current.filter(
        (mutation) => mutation.ownerKey === activeOwner,
      );
      pendingCartMutationsRef.current = pendingCartMutationsRef.current.filter(
        (mutation) => mutation.ownerKey !== activeOwner,
      );
      const optimisticItems = pending.reduce(
        (currentItems, mutation) => mutation.updateItems(currentItems),
        baseItems,
      );

      cartItemsRef.current = optimisticItems;
      cartOwnerRef.current = activeOwner;
      setStoredCartItems(optimisticItems);
      setCartOwner(activeOwner);
      setCartError(error);
      cartReadyRef.current = true;
      setCartLoading(false);

      for (const mutation of pending) {
        void persistCustomerCartRequest(
          mutation.request,
          activeOwner,
          mutation.sequence,
        ).then(mutation.resolve, mutation.reject);
      }
    };

    async function loadCart() {
      if (activeOwner === "guest") {
        const guestCart = readGuestCart();
        if (!isCurrent()) return;

        showCart(guestCart.items);
        setCartError(guestCart.error);
        cartReadyRef.current = true;
        setCartLoading(false);
        return;
      }

      if (!customerId) {
        if (!isCurrent()) return;
        finishCustomerCartLoad(
          [],
          "Your customer session could not be identified. Please sign in again.",
        );
        return;
      }

      try {
        const response = await fetch("/api/account/cart", {
          method: "GET",
          cache: "no-store",
        });
        const data = (await response.json().catch(() => ({}))) ?? {};
        if (!response.ok) {
          throw new Error(
            typeof data.message === "string"
              ? data.message
              : "Unable to load your cart.",
          );
        }
        if (!isCurrent()) return;

        const serverItems = normalizeCartItems(data.items);
        const guestCart = readGuestCart();
        showCart(
          guestCart.items.length > 0
            ? normalizeCartItems([...serverItems, ...guestCart.items])
            : serverItems,
        );
        let migrationError = guestCart.error;
        let baseItems = serverItems;
        if (guestCart.items.length > 0 && !guestCart.error) {
          try {
            const migrationId =
              guestCart.migrationId && /^[A-Za-z0-9-]{16,64}$/.test(guestCart.migrationId)
                ? guestCart.migrationId
                : newCartMigrationId();
            if (migrationId !== guestCart.migrationId) {
              window.localStorage.setItem(cartMigrationIdKey, migrationId);
            }

            const mergeResponse = await fetch("/api/account/cart/merge", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                migration_id: migrationId,
                items: guestCart.items.map((item) => ({
                  product_id: item.productId,
                  quantity: item.quantity,
                })),
              }),
            });
            const mergeData = (await mergeResponse.json().catch(() => ({}))) ?? {};
            if (!mergeResponse.ok || mergeData.migration_complete !== true) {
              throw new Error(
                typeof mergeData.message === "string"
                  ? mergeData.message
                  : "Your saved cart could not be merged yet.",
              );
            }
            if (!isCurrent()) return;

            baseItems = normalizeCartItems(mergeData.items);
            try {
              window.localStorage.removeItem(cartStorageKey);
              window.localStorage.removeItem(cartMigrationIdKey);
            } catch {
              // The server keeps a migration record, so retrying the same
              // browser snapshot cannot add its quantities a second time.
            }
          } catch (error) {
            migrationError =
              error instanceof Error
                ? error.message
                : "Your saved cart could not be merged yet.";
          }
        }

        if (!isCurrent()) return;
        finishCustomerCartLoad(baseItems, migrationError);
      } catch (error) {
        if (!isCurrent()) return;
        finishCustomerCartLoad(
          [],
          error instanceof Error ? error.message : "Unable to load your cart.",
        );
      }
    }

    void loadCart();

    return () => {
      if (generationRef.current === generation) {
        generationRef.current += 1;
        cartReadyRef.current = false;
      }
    };
  }, [ownerKey, customerId, cartReloadKey, persistCustomerCartRequest]);

  const refreshWishlist = useCallback(async () => {
    setWishlistLoading(true);

    try {
      const response = await fetch("/api/account/wishlist", {
        method: "GET",
        cache: "no-store",
      });
      const data = (await response.json().catch(() => ({}))) ?? {};

      if (!response.ok) {
        if (response.status === 401) {
          setWishlistProductIds([]);
          setWishlistError(
            typeof data.message === "string" ? data.message : "Sign in to use your wishlist.",
          );
          return;
        }

        throw new Error(
          typeof data.message === "string"
            ? data.message
            : "Unable to load your wishlist.",
        );
      }

      const savedIds = Array.isArray(data.product_ids)
        ? data.product_ids.filter(
            (productId: unknown): productId is string =>
              typeof productId === "string" && productIds.has(productId),
          )
        : [];

      setWishlistProductIds(Array.from(new Set(savedIds)));
      setWishlistError("");
    } catch (error) {
      setWishlistError(
        error instanceof Error ? error.message : "Unable to load your wishlist.",
      );
    } finally {
      setWishlistLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshWishlist();
  }, [refreshWishlist]);

  const updateWishlist = useCallback(
    async (productId: string, method: "POST" | "DELETE") => {
      if (!productIds.has(productId)) {
        throw new Error("That product is not available in the catalogue.");
      }

      setWishlistPendingIds((currentIds) =>
        currentIds.includes(productId) ? currentIds : [...currentIds, productId],
      );
      setWishlistError("");

      try {
        const response = await fetch("/api/account/wishlist", {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ product_id: productId }),
        });
        const data = (await response.json().catch(() => ({}))) ?? {};

        if (!response.ok) {
          throw new Error(
            typeof data.message === "string"
              ? data.message
              : "Unable to update your wishlist.",
          );
        }

        setWishlistProductIds((currentIds) => {
          if (method === "POST") {
            return currentIds.includes(productId)
              ? currentIds
              : [...currentIds, productId];
          }

          return currentIds.filter((savedId) => savedId !== productId);
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to update your wishlist.";
        setWishlistError(message);
        throw new Error(message);
      } finally {
        setWishlistPendingIds((currentIds) =>
          currentIds.filter((pendingId) => pendingId !== productId),
        );
      }
    },
    [],
  );

  const toggleWishlist = useCallback(
    (productId: string) =>
      updateWishlist(
        productId,
        wishlistProductIds.includes(productId) ? "DELETE" : "POST",
      ),
    [updateWishlist, wishlistProductIds],
  );

  const removeWishlistItem = useCallback(
    (productId: string) => updateWishlist(productId, "DELETE"),
    [updateWishlist],
  );

  const updateCart = useCallback(
    (
      updateItems: CartUpdater,
      request: CartRequest,
    ): Promise<void> => {
      const activeOwner = ownerKeyRef.current;

      if (activeOwner === null || activeOwner === "guest") {
        try {
          const guestItems =
            activeOwner === "guest" &&
            cartReadyRef.current &&
            cartOwnerRef.current === "guest"
              ? cartItemsRef.current
              : readGuestCart().items;
          const nextItems = updateItems(guestItems);
          writeGuestCart(nextItems);
          cartItemsRef.current = nextItems;
          cartOwnerRef.current = "guest";
          setStoredCartItems(nextItems);
          setCartOwner("guest");
          setCartError("");
          return Promise.resolve();
        } catch {
          const message = "Your cart changed, but this browser could not save it.";
          setCartError(message);
          return Promise.reject(new Error(message));
        }
      }

      const sequence = ++mutationSequenceRef.current;
      const shouldQueue =
        !cartReadyRef.current || cartOwnerRef.current !== activeOwner;
      const currentItems =
        cartOwnerRef.current === activeOwner ? cartItemsRef.current : [];
      const nextItems = updateItems(currentItems);
      cartItemsRef.current = nextItems;
      cartOwnerRef.current = activeOwner;
      setStoredCartItems(nextItems);
      setCartOwner(activeOwner);
      setCartError("");

      if (shouldQueue) {
        return new Promise<void>((resolve, reject) => {
          pendingCartMutationsRef.current.push({
            ownerKey: activeOwner,
            updateItems,
            request,
            sequence,
            resolve,
            reject,
          });
        });
      }

      return persistCustomerCartRequest(request, activeOwner, sequence);
    },
    [persistCustomerCartRequest],
  );

  const addToCart = useCallback(
    (productId: string) => {
      if (!productIds.has(productId)) {
        return Promise.reject(new Error("That product is not in the catalogue."));
      }
      const activeOwner = ownerKeyRef.current;
      const existingQuantity = cartOwnerRef.current === activeOwner
        ? cartItemsRef.current.find((item) => item.productId === productId)
            ?.quantity ?? 0
        : 0;
      if (existingQuantity >= maxCartQuantity) {
        const message = `A product can have at most ${maxCartQuantity} in your cart.`;
        setCartError(message);
        return Promise.reject(new Error(message));
      }

      return updateCart(
        (currentItems) => {
          const existingItem = currentItems.find(
            (item) => item.productId === productId,
          );
          if (existingItem) {
            return currentItems.map((item) =>
              item.productId === productId
                ? { ...item, quantity: item.quantity + 1 }
                : item,
            );
          }
          return [...currentItems, { productId, quantity: 1 }];
        },
        { method: "POST", body: { product_id: productId } },
      );
    },
    [updateCart],
  );

  const setQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (!productIds.has(productId) || !Number.isInteger(quantity)) {
        return Promise.reject(new Error("Choose a valid product quantity."));
      }
      if (quantity > maxCartQuantity) {
        const message = `A product can have at most ${maxCartQuantity} in your cart.`;
        setCartError(message);
        return Promise.reject(new Error(message));
      }

      return updateCart(
        (currentItems) =>
          quantity <= 0
            ? currentItems.filter((item) => item.productId !== productId)
            : currentItems.map((item) =>
                item.productId === productId ? { ...item, quantity } : item,
              ),
        quantity <= 0
          ? { method: "DELETE", body: { product_id: productId } }
          : {
              method: "PATCH",
              body: { product_id: productId, quantity },
            },
      );
    },
    [updateCart],
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      if (!productIds.has(productId)) {
        return Promise.reject(new Error("That product is not in the catalogue."));
      }
      return updateCart(
        (currentItems) =>
          currentItems.filter((item) => item.productId !== productId),
        { method: "DELETE", body: { product_id: productId } },
      );
    },
    [updateCart],
  );

  const clearCart = useCallback(
    () => updateCart(() => [], { method: "DELETE", body: { clear: true } }),
    [updateCart],
  );

  const visibleOwnerKey = ownerKey ?? "guest";
  const visibleCartItems = visibleOwnerKey === cartOwner ? storedCartItems : [];

  const value = useMemo(
    () => ({
      cartItems: visibleCartItems,
      cartCount: visibleCartItems.reduce((total, item) => total + item.quantity, 0),
      cartLoading,
      cartError,
      refreshCart,
      addToCart,
      setQuantity,
      removeFromCart,
      clearCart,
      wishlistProductIds,
      wishlistLoading,
      wishlistError,
      wishlistPendingIds,
      refreshWishlist,
      toggleWishlist,
      removeWishlistItem,
      searchQuery,
      setSearchQuery,
    }),
    [
      visibleCartItems,
      cartLoading,
      cartError,
      refreshCart,
      addToCart,
      setQuantity,
      removeFromCart,
      clearCart,
      wishlistProductIds,
      wishlistLoading,
      wishlistError,
      wishlistPendingIds,
      refreshWishlist,
      toggleWishlist,
      removeWishlistItem,
      searchQuery,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);

  if (!context) {
    throw new Error("useStore must be used within a StoreProvider.");
  }

  return context;
}
