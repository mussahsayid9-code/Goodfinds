
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice, products } from "@/data/products";
import { useStore } from "@/components/store-provider";
import { capitalizeNameInitials } from "@/lib/name-format";
import LogoutButton from "@/components/logout-button";
import styles from "./account-dashboard.module.css";

type AccountDashboardProps = {
  name: string;
  email: string;
};

type Profile = {
  full_name: string;
  email: string;
};

const navigation = [
  { id: "overview", label: "Overview", icon: "bi-grid" },
  { id: "profile", label: "My Profile", icon: "bi-person" },
  { id: "orders", label: "My Orders", icon: "bi-bag" },
  { id: "wishlist", label: "Wishlist", icon: "bi-heart" },
  { id: "security", label: "Security", icon: "bi-shield-lock" },
];

export default function AccountDashboard({
  name,
  email,
}: AccountDashboardProps) {
  const {
    wishlistProductIds,
    wishlistLoading,
    wishlistError,
    wishlistPendingIds,
    refreshWishlist,
    removeWishlistItem,
  } = useStore();
  const [activeSection, setActiveSection] = useState("overview");

  const [profile, setProfile] = useState<Profile>({
    full_name: name,
    email,
  });

  const [editProfile, setEditProfile] = useState<Profile>({
    full_name: name,
    email,
  });

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const currentSection = navigation.find(
    (item) => item.id === activeSection
  );
  const wishlistProducts = wishlistProductIds.flatMap((productId) => {
    const product = products.find((item) => item.id === productId);
    return product ? [product] : [];
  });

  async function handleRemoveFromWishlist(productId: string) {
    try {
      await removeWishlistItem(productId);
    } catch {
      // The provider exposes the error in the wishlist section.
    }
  }

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch("/api/account/profile", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load your profile."
          );
        }

        setProfile(data.user);
        setEditProfile(data.user);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading your profile."
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadProfile();
  }, []);

  function handleCancel() {
    setEditProfile(profile);
    setIsEditing(false);
    setMessage("");
    setError("");
  }

  async function handleSave() {
    setMessage("");
    setError("");

    if (!editProfile.full_name.trim() || !editProfile.email.trim()) {
      setError("Both your name and email address are required.");
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: editProfile.full_name.trim(),
          email: editProfile.email.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const validationErrors = Object.values(data)
          .flat()
          .filter((value): value is string => typeof value === "string");

        throw new Error(
          validationErrors.join(" ") ||
            data.message ||
            "Unable to update your profile."
        );
      }

      setProfile(data.user);
      setEditProfile(data.user);
      setIsEditing(false);
      setMessage("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving your profile."
      );
    } finally {
      setIsSaving(false);
    }
  }

  const displayName = profile.full_name || name;
  const displayEmail = profile.email || email;

  return (
    <main className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <h2>GOODFINDS</h2>
          <span>CUSTOMER ACCOUNT</span>
        </div>

        <div className={styles.sidebarProfile}>
          <div className={styles.avatar}>
            {displayName.charAt(0).toUpperCase()}
          </div>

          <div className={styles.profileSummary}>
            <strong>{displayName}</strong>
            <span>{displayEmail}</span>
          </div>
        </div>

        <div className={styles.navigation}>
          <span className={styles.navHeading}>MY ACCOUNT</span>

          {navigation.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`${styles.navItem} ${
                activeSection === item.id ? styles.active : ""
              }`}
              onClick={() => setActiveSection(item.id)}
            >
              <i className={`bi ${item.icon}`} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className={styles.sidebarBottom}>
          <LogoutButton />
        </div>
      </aside>

      <section className={styles.content}>
        <header className={styles.topbar}>
          <div>
            <span className={styles.eyebrow}>GOODFINDS ACCOUNT</span>
            <h1>{currentSection?.label}</h1>
          </div>

          <div className={styles.topbarUser}>
            <span>{displayName}</span>
            <div className={styles.smallAvatar}>
              {displayName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {activeSection === "overview" && (
          <div className={styles.sectionContent}>
            <div className={styles.welcome}>
              <span>YOUR ACCOUNT</span>
              <h2>Welcome back, {displayName}.</h2>
              <p>
                Manage your personal information and keep track of
                your Goodfinds activity.
              </p>
            </div>

            <div className={styles.sectionHeading}>
              <h3>Account overview</h3>
              <p>Your personal account information.</p>
            </div>

            <div className={styles.infoGrid}>
              <div className={styles.infoCard}>
                <div className={styles.cardIcon}>
                  <i className="bi bi-person" />
                </div>
                <span>FULL NAME</span>
                <strong>{displayName}</strong>
              </div>

              <div className={styles.infoCard}>
                <div className={styles.cardIcon}>
                  <i className="bi bi-envelope" />
                </div>
                <span>EMAIL ADDRESS</span>
                <strong>{displayEmail || "Not available"}</strong>
              </div>
            </div>

            <div className={styles.activityCard}>
              <div className={styles.activityIcon}>
                <i className="bi bi-bag-check" />
              </div>
              <div>
                <h3>Your shopping activity</h3>
                <p>
                  Your orders and saved products will appear here
                  as you start shopping.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeSection === "profile" && (
          <div className={styles.sectionContent}>
            <div className={styles.sectionHeading}>
              <h3>Personal information</h3>
              <p>Manage your registered account details.</p>
            </div>

            {isLoading ? (
              <div className={styles.detailsCard}>
                <p>Loading your profile...</p>
              </div>
            ) : (
              <div className={styles.detailsCard}>
                <div className={styles.detailRow}>
                  <span>Full name</span>

                  {isEditing ? (
                    <input
                      type="text"
                      value={editProfile.full_name}
                      onChange={(event) =>
                        setEditProfile({
                          ...editProfile,
                          full_name: capitalizeNameInitials(event.target.value),
                        })
                      }
                    />
                  ) : (
                    <strong>{displayName}</strong>
                  )}
                </div>

                <div className={styles.detailRow}>
                  <span>Email address</span>

                  {isEditing ? (
                    <input
                      type="email"
                      value={editProfile.email}
                      onChange={(event) =>
                        setEditProfile({
                          ...editProfile,
                          email: event.target.value,
                        })
                      }
                    />
                  ) : (
                    <strong>{displayEmail}</strong>
                  )}
                </div>

                {isEditing ? (
                  <div className={styles.profileActions}>
                    <button
                      type="button"
                      className={styles.saveProfileButton}
                      onClick={handleSave}
                      disabled={isSaving}
                    >
                      <i
                        className={`bi ${isSaving ? "bi-hourglass-split" : "bi-check2"}`}
                        aria-hidden="true"
                      />
                      {isSaving ? "Saving..." : "Save changes"}
                    </button>

                    <button
                      type="button"
                      className={styles.cancelProfileButton}
                      onClick={handleCancel}
                      disabled={isSaving}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className={styles.editProfileButton}
                    onClick={() => {
                      setEditProfile(profile);
                      setIsEditing(true);
                      setMessage("");
                      setError("");
                    }}
                  >
                    <i className="bi bi-pencil-square" aria-hidden="true" />
                    Edit profile
                  </button>
                )}
              </div>
            )}

            {message && <p role="status">{message}</p>}
            {error && <p role="alert">{error}</p>}
          </div>
        )}

        {activeSection === "orders" && (
          <div className={styles.sectionContent}>
            <div className={styles.emptyState}>
              <i className="bi bi-bag" />
              <h3>Your orders</h3>
              <p>
                You haven't placed any orders yet.
              </p>
            </div>
          </div>
        )}

        {activeSection === "wishlist" && (
          <div className={styles.sectionContent}>
            <div className={styles.sectionHeading}>
              <h3>Your saved finds</h3>
              <p>Keep the things you love close by.</p>
            </div>

            {wishlistLoading ? (
              <div className={styles.detailsCard}>
                <p>Loading your wishlist...</p>
              </div>
            ) : (
              <>
                {wishlistError && wishlistProducts.length > 0 && (
                  <p className={styles.wishlistError} role="alert">
                    {wishlistError}
                  </p>
                )}

                {wishlistError && wishlistProducts.length === 0 ? (
                  <div className={styles.emptyState} role="alert">
                    <i className="bi bi-heartbreak" aria-hidden="true" />
                    <h3>Wishlist unavailable</h3>
                    <p>{wishlistError}</p>
                    <button
                      type="button"
                      className={styles.editProfileButton}
                      onClick={() => void refreshWishlist()}
                      disabled={wishlistLoading}
                    >
                      Try again
                    </button>
                  </div>
                ) : wishlistProducts.length > 0 ? (
                  <div className={styles.wishlistGrid}>
                    {wishlistProducts.map((product) => (
                      <article className={styles.wishlistCard} key={product.id}>
                        <Link
                          href={`/#product-${product.id}`}
                          className={styles.wishlistImageLink}
                          aria-label={`View ${product.name} in the shop`}
                        >
                          <div className={styles.wishlistImageWrap}>
                            <Image
                              src={product.image}
                              alt={product.imageAlt}
                              fill
                              sizes="(max-width: 650px) 80vw, (max-width: 1000px) 40vw, 25vw"
                              className={styles.wishlistImage}
                            />
                          </div>
                        </Link>

                        <button
                          type="button"
                          className={styles.removeWishlistButton}
                          aria-label={`Remove ${product.name} from wishlist`}
                          disabled={wishlistPendingIds.includes(product.id)}
                          onClick={() => void handleRemoveFromWishlist(product.id)}
                        >
                          <i className="bi bi-heart-fill" aria-hidden="true" />
                        </button>

                        <div className={styles.wishlistCardInfo}>
                          <span>{product.category}</span>
                          <h4>{product.name}</h4>
                          <strong>{formatPrice(product.price)}</strong>
                          <Link
                            href={`/#product-${product.id}`}
                            className={styles.wishlistViewLink}
                          >
                            View in shop
                            <i className="bi bi-arrow-up-right" aria-hidden="true" />
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className={styles.emptyState}>
                    <i className="bi bi-heart" aria-hidden="true" />
                    <h3>Your wishlist is waiting</h3>
                    <p>Tap the heart on anything you’d like to come back to.</p>
                    <Link href="/#products" className={styles.wishlistBrowseLink}>
                      Browse the collection
                      <i className="bi bi-arrow-up-right" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeSection === "security" && (
          <div className={styles.sectionContent}>
            <div className={styles.sectionHeading}>
              <h3>Account security</h3>
              <p>Manage access to your Goodfinds account.</p>
            </div>

            <div className={styles.detailsCard}>
              <div className={styles.detailRow}>
                <span>Account email</span>
                <strong>{displayEmail || "Not available"}</strong>
              </div>

              <div className={styles.detailRow}>
                <span>Login status</span>
                <strong className={styles.status}>Authenticated</strong>
              </div>
            </div>

            <p className={styles.note}>
              Password management and additional security settings
              will be implemented separately.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
