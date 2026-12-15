"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { formatPrice, products } from "@/data/products";
import { useStore } from "@/components/store-provider";
import "./cart-drawer.css";

export default function CartDrawer({ onClose }: { onClose: () => void }) {
  const {
    cartItems,
    setQuantity,
    removeFromCart,
    clearCart,
    cartLoading,
    cartError,
    refreshCart,
  } = useStore();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const lines = useMemo(
    () =>
      cartItems.flatMap((item) => {
        const product = products.find((entry) => entry.id === item.productId);
        return product ? [{ ...item, product }] : [];
      }),
    [cartItems],
  );
  const subtotal = lines.reduce(
    (total, line) => total + line.product.price * line.quantity,
    0,
  );
  const delivery = subtotal === 0 || subtotal >= 10000 ? 0 : 350;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  const submitOrder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    void clearCart()
      .then(() => setOrderComplete(true))
      .catch(() => {})
      .finally(() => setSubmitting(false));
  };

  return (
    <div className="cart-backdrop" onMouseDown={onClose}>
      <aside
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="cart-drawer-header">
          <div>
            <p className="cart-kicker">YOUR SELECTION</p>
            <h2 id="cart-title">
              {orderComplete ? "Order received" : checkoutOpen ? "Delivery details" : "Your cart"}
            </h2>
          </div>
          <button
            type="button"
            className="cart-close"
            aria-label="Close cart"
            onClick={onClose}
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>

        {cartError && !orderComplete && (
          <div className="cart-error" role="alert">
            <span>{cartError}</span>
            <button type="button" onClick={refreshCart}>
              Try again
            </button>
          </div>
        )}

        {orderComplete ? (
          <div className="cart-empty cart-success" role="status">
            <span className="cart-success-icon">
              <i className="bi bi-check2" aria-hidden="true" />
            </span>
            <h3>Thanks for your order.</h3>
            <p>
              Your demo order is confirmed. No payment was collected in this
              frontend preview.
            </p>
            <button type="button" className="cart-primary-button" onClick={onClose}>
              Continue shopping
            </button>
          </div>
        ) : cartLoading && lines.length === 0 ? (
          <div className="cart-empty" role="status">
            <h3>Loading your cart…</h3>
          </div>
        ) : checkoutOpen ? (
          <form className="checkout-form" onSubmit={submitOrder}>
            <p className="checkout-note">
              Add your delivery details to complete this demo order.
            </p>
            <label>
              Full name
              <input name="name" type="text" autoComplete="name" required />
            </label>
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </label>
            <label>
              Delivery address
              <textarea
                name="address"
                rows={3}
                autoComplete="street-address"
                required
              />
            </label>
            <div className="cart-summary checkout-summary">
              <div>
                <span>Total</span>
                <strong>{formatPrice(subtotal + delivery)}</strong>
              </div>
            </div>
            <button
              type="submit"
              className="cart-primary-button"
              disabled={cartLoading || submitting || lines.length === 0}
            >
              Place demo order
            </button>
            <button
              type="button"
              className="cart-back-button"
              onClick={() => setCheckoutOpen(false)}
            >
              <i className="bi bi-arrow-left" aria-hidden="true" /> Back to cart
            </button>
          </form>
        ) : lines.length === 0 ? (
          <div className="cart-empty">
            <span className="cart-empty-icon">
              <i className="bi bi-bag" aria-hidden="true" />
            </span>
            <h3>Your cart is taking a breather.</h3>
            <p>Add something you love and it will show up here.</p>
            <button type="button" className="cart-primary-button" onClick={onClose}>
              Explore the collection
            </button>
          </div>
        ) : (
          <>
            <div className="cart-actions">
              <button
                type="button"
                className="cart-clear-button"
                onClick={() => void clearCart().catch(() => {})}
              >
                <i className="bi bi-trash3" aria-hidden="true" />
                Empty cart
              </button>
            </div>
            <div className="cart-lines">
              {lines.map(({ product, quantity }) => (
                <article className="cart-line" key={product.id}>
                  <div className="cart-line-image">
                    <Image
                      src={product.image}
                      alt={product.imageAlt}
                      fill
                      sizes="76px"
                    />
                  </div>
                  <div className="cart-line-info">
                    <div className="cart-line-title-row">
                      <div>
                        <p>{product.category}</p>
                        <h3>{product.name}</h3>
                      </div>
                      <strong>{formatPrice(product.price * quantity)}</strong>
                    </div>
                    <div className="cart-line-controls">
                      <div className="quantity-control" aria-label={`Quantity: ${quantity}`}>
                        <button
                          type="button"
                          aria-label={`Remove one ${product.name}`}
                          onClick={() => void setQuantity(product.id, quantity - 1).catch(() => {})}
                        >
                          −
                        </button>
                        <span>{quantity}</span>
                        <button
                          type="button"
                          aria-label={`Add one ${product.name}`}
                          disabled={quantity >= 999}
                          onClick={() => void setQuantity(product.id, quantity + 1).catch(() => {})}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="cart-remove"
                        onClick={() => void removeFromCart(product.id).catch(() => {})}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="cart-delivery-note">
              <i className="bi bi-truck" aria-hidden="true" />
              {subtotal >= 10000
                ? "You have unlocked free delivery."
                : `Free delivery over KSh 10,000 · ${formatPrice(delivery)} delivery`}
            </div>

            <div className="cart-summary">
              <div>
                <span>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>
              <div>
                <span>Delivery</span>
                <strong>{delivery === 0 ? "Free" : formatPrice(delivery)}</strong>
              </div>
              <div className="cart-total">
                <span>Total</span>
                <strong>{formatPrice(subtotal + delivery)}</strong>
              </div>
            </div>
            <button
              type="button"
              className="cart-primary-button"
              onClick={() => setCheckoutOpen(true)}
            >
              Continue to checkout
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
            <p className="cart-secure-note">
              <i className="bi bi-shield-check" aria-hidden="true" /> Secure demo checkout
            </p>
          </>
        )}
      </aside>
    </div>
  );
}
