"use client";

import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import CartDrawer from "@/components/cart-drawer";
import { useStore } from "@/components/store-provider";
import "./header.css";

type HeaderProps = {
  isAuthenticated: boolean;
  userName?: string;
};

export default function Header({ isAuthenticated, userName = "" }: HeaderProps) {
  const { cartCount, searchQuery, setSearchQuery } = useStore();
  const [showSearch, setShowSearch] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const closeCart = useCallback(() => setShowCart(false), []);
  const userInitial = Array.from(userName.trim())[0]?.toUpperCase() ?? "";

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <header className="site-header" id="top">
        <div className="header-container">
          <Link href="/" className="header-logo" aria-label="Goodfinds home">
            <span className="header-logo-mark" aria-hidden="true">
              <img
                className="header-logo-favicon"
                src="/favicon.ico"
                width={25}
                height={25}
                alt=""
              />
            </span>
            <span className="header-logo-copy">
              <strong>Goodfinds</strong>
              <small>Become outstanding</small>
            </span>
          </Link>

          <nav className="header-nav" aria-label="Main navigation">
            <Link
              href="/"
              className="header-home-link"
              aria-label="Home"
              title="Home"
              onClick={(event) => {
                if (window.location.pathname === "/") {
                  event.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
            >
              <i className="bi bi-house-door" aria-hidden="true" />
            </Link>
            <Link href="/#products">Shop all</Link>
            <Link href="/#products">New finds</Link>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="header-icon-button header-search-button"
              onClick={() => setShowSearch((isVisible) => !isVisible)}
              aria-label={showSearch ? "Close product search" : "Search products"}
              aria-expanded={showSearch}
              aria-controls="header-search-form"
            >
              <i
                className={`bi ${showSearch ? "bi-x-lg" : "bi-search"}`}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              className="header-cart-button"
              onClick={() => setShowCart(true)}
              aria-label={`Open shopping cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
              aria-haspopup="dialog"
            >
              <i className="bi bi-bag" aria-hidden="true" />
              <span>Cart</span>
              <span className="header-cart-count" aria-hidden="true">
                {cartCount}
              </span>
            </button>
            {isAuthenticated ? (
              <Link
                href="/account"
                className="header-icon-button header-account-button"
                aria-label={userName ? `${userName}'s account` : "My account"}
                title={userName ? `${userName}'s account` : "My account"}
              >
                {userInitial ? (
                  <span className="header-account-initial" aria-hidden="true">
                    {userInitial}
                  </span>
                ) : (
                  <i className="bi bi-person" aria-hidden="true" />
                )}
                <span className="header-account-name">Account</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="header-icon-button header-login-button"
                aria-label="Sign in"
                title="Sign in"
              >
                <span>Sign in</span>
              </Link>
            )}
          </div>

          {showSearch && (
            <form
              id="header-search-form"
              className="header-search-panel"
              role="search"
              onSubmit={handleSearch}
              onKeyDown={(event) => {
                if (event.key === "Escape") setShowSearch(false);
              }}
            >
              <i className="bi bi-search" aria-hidden="true" />
              <input
                type="search"
                placeholder="Search..."
                aria-label="Search products"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="header-clear-search"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                >
                  <i className="bi bi-x" aria-hidden="true" />
                </button>
              )}
              <button
                type="submit"
                className="header-search-submit"
                aria-label="Show search results"
              >
                <i className="bi bi-arrow-return-left" aria-hidden="true" />
              </button>
            </form>
          )}
        </div>
      </header>

      {showCart && <CartDrawer onClose={closeCart} />}
    </>
  );
}
