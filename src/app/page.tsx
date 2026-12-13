"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Swiper as SwiperInstance } from "swiper";
import { Swiper, SwiperSlide } from "swiper/react";
import { formatPrice, heroSlides, products } from "@/data/products";
import { useStore } from "@/components/store-provider";
import styles from "@/app/page.module.css";

const categories = ["All finds", ...new Set(products.map((product) => product.category))];

export default function Storefront() {
  const {
    addToCart,
    cartLoading,
    searchQuery,
    setSearchQuery,
    wishlistProductIds,
    wishlistLoading,
    wishlistPendingIds,
    toggleWishlist,
  } = useStore();
  const [activeCategory, setActiveCategory] = useState("All finds");
  const [addedMessage, setAddedMessage] = useState("");
  const [cartFeedbackError, setCartFeedbackError] = useState(false);
  const [wishlistFeedback, setWishlistFeedback] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);
  const [swiperInstance, setSwiperInstance] = useState<SwiperInstance | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const visibleProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "All finds" || product.category === activeCategory;
      const matchesSearch =
        normalizedQuery.length === 0 ||
        `${product.name} ${product.category}`
          .toLocaleLowerCase()
          .includes(normalizedQuery);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  useEffect(() => {
    let cancelled = false;

    void import("aos").then(({ default: AOS }) => {
      if (!cancelled) {
        AOS.init({ duration: 650, once: false, offset: 35 });
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!addedMessage) return;

    const timeout = window.setTimeout(() => setAddedMessage(""), 2400);
    return () => window.clearTimeout(timeout);
  }, [addedMessage]);

  useEffect(() => {
    if (!wishlistFeedback) return;

    const timeout = window.setTimeout(() => setWishlistFeedback(null), 2800);
    return () => window.clearTimeout(timeout);
  }, [wishlistFeedback]);

  useEffect(() => {
    if (
      !swiperInstance ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      if (!swiperInstance.destroyed) swiperInstance.slideNext();
    }, 4000);

    return () => window.clearInterval(interval);
  }, [swiperInstance]);

  const handleAddToCart = (productId: string, productName: string) => {
    void addToCart(productId)
      .then(() => {
        setCartFeedbackError(false);
        setAddedMessage(`${productName} added to your cart`);
      })
      .catch((error: unknown) => {
        setCartFeedbackError(true);
        setAddedMessage(
          error instanceof Error ? error.message : "Unable to update your cart.",
        );
      });
  };

  async function handleWishlistToggle(productId: string, productName: string) {
    const wasSaved = wishlistProductIds.includes(productId);

    try {
      await toggleWishlist(productId);
      setWishlistFeedback({
        message: wasSaved
          ? `${productName} removed from your wishlist.`
          : `${productName} saved to your wishlist.`,
        isError: false,
      });
    } catch (error) {
      setWishlistFeedback({
        message:
          error instanceof Error
            ? error.message
            : "Unable to update your wishlist.",
        isError: true,
      });
    }
  }

  return (
    <div className={styles.storefront}>
      <section
        className={styles.heroSection}
        aria-label="Featured collections"
        aria-roledescription="carousel"
      >
        <Swiper
          className={styles.heroSwiper}
          slidesPerView={1}
          speed={1000}
          loop
          onSwiper={setSwiperInstance}
          onSlideChange={(swiper) => setActiveSlide(swiper.realIndex)}
        >
          {heroSlides.map((slide, index) => (
            <SwiperSlide key={slide.title}>
              <article
                className={`${styles.heroSlide} ${styles[slide.theme]}`}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${heroSlides.length}`}
              >
                <Image
                  src={slide.image}
                  alt={slide.imageAlt}
                  fill
                  priority={index === 0}
                  sizes="100vw"
                  className={styles.heroImage}
                />
                <div className={styles.heroShade} />
                <div className={styles.heroContent} data-aos="fade">
                  <span className={styles.heroEyebrow}>
                    <i className="bi bi-stars" aria-hidden="true" />
                    {slide.eyebrow}
                  </span>
                  <h1>{slide.title}</h1>
                  <p>{slide.description}</p>
                  <Link href="#products" className={styles.heroCta}>
                    {slide.action}
                    <i className="bi bi-arrow-up-right" aria-hidden="true" />
                  </Link>
                  <div className={styles.heroFootnote}>
                    <span>
                      <i className="bi bi-truck" aria-hidden="true" /> Free delivery over KSh 10,000
                    </span>
                    <span className={styles.heroFootnoteDivider} />
                    <span>Thoughtfully picked, just for you</span>
                  </div>
                </div>
              </article>
            </SwiperSlide>
          ))}
        </Swiper>
        <div className={styles.heroControls}>
          <div className={styles.heroDots} role="group" aria-label="Choose featured slide">
            {heroSlides.map((slide, index) => (
              <button
                type="button"
                key={slide.title}
                className={`${styles.heroDot} ${activeSlide === index ? styles.heroDotActive : ""}`}
                aria-label={`Show featured slide ${index + 1}: ${slide.title}`}
                aria-pressed={activeSlide === index}
                onClick={() => swiperInstance?.slideToLoop(index)}
              />
            ))}
          </div>
          <div className={styles.heroArrows}>
            <button
              type="button"
              aria-label="Previous featured collection"
              onClick={() => swiperInstance?.slidePrev()}
            >
              <i className="bi bi-arrow-left" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next featured collection"
              onClick={() => swiperInstance?.slideNext()}
            >
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className={styles.heroSideNote} aria-hidden="true">
          <span>CURATED FOR EVERY DAY</span>
          <span className={styles.heroSideLine} />
          <span>EST. 2026</span>
        </div>
      </section>

      <section
        className={styles.productsSection}
        id="products"
      >
        <div className={styles.productsContainer}>
          <div className={styles.sectionIntro}>
            <div>
              <span className={styles.sectionEyebrow}>THE GOOD STUFF</span>
              <h2>Find your new favorite.</h2>
              <p>Useful, beautiful things picked with a little extra care.</p>
            </div>
            <span className={styles.resultsCount}>
              {visibleProducts.length} {visibleProducts.length === 1 ? "find" : "finds"}
            </span>
          </div>

          <div className={styles.productToolbar}>
            <div className={styles.categoryFilters} aria-label="Filter products by category">
              {categories.map((category) => (
                <button
                  type="button"
                  key={category}
                  className={`${styles.categoryButton} ${
                    activeCategory === category ? styles.categoryActive : ""
                  }`}
                  aria-pressed={activeCategory === category}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
            <span className={styles.collectionNote}>
              <i className="bi bi-leaf" aria-hidden="true" />
              A collection with intention
            </span>
          </div>

          {visibleProducts.length > 0 ? (
            <div className={styles.productGrid}>
              {visibleProducts.map((product) => (
                <article
                  className={styles.productCard}
                  key={product.id}
                  id={`product-${product.id}`}
                >
                  <div className={styles.productImageWrap}>
                    <Image
                      src={product.image}
                      alt={product.imageAlt}
                      fill
                      sizes="(max-width: 620px) 90vw, (max-width: 980px) 45vw, 25vw"
                      className={styles.productImage}
                    />
                    <button
                      type="button"
                      className={`${styles.wishlistButton} ${
                        wishlistProductIds.includes(product.id)
                          ? styles.wishlistButtonSaved
                          : ""
                      }`}
                      onClick={() => void handleWishlistToggle(product.id, product.name)}
                      aria-label={`${wishlistProductIds.includes(product.id) ? "Remove" : "Add"} ${product.name} ${wishlistProductIds.includes(product.id) ? "from" : "to"} wishlist`}
                      aria-pressed={wishlistProductIds.includes(product.id)}
                      disabled={wishlistLoading || wishlistPendingIds.includes(product.id)}
                    >
                      <i
                        className={`bi ${
                          wishlistProductIds.includes(product.id)
                            ? "bi-heart-fill"
                            : "bi-heart"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className={styles.productInfo}>
                    <h3>{product.name}</h3>
                    <div className={styles.productPurchaseRow}>
                      <div className={styles.productPrices}>
                        <strong>{formatPrice(product.price)}</strong>
                        {product.compareAtPrice && (
                          <del>{formatPrice(product.compareAtPrice)}</del>
                        )}
                      </div>
                      <button
                        type="button"
                        className={styles.addButton}
                        onClick={() => handleAddToCart(product.id, product.name)}
                        disabled={cartLoading}
                      >
                        Add to bag
                        <i className="bi bi-arrow-up-right" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className={styles.emptyResults} role="status">
              <span className={styles.emptyResultsIcon}>
                <i className="bi bi-search" aria-hidden="true" />
              </span>
              <h3>No finds just yet.</h3>
              <p>Try a different search or browse the full collection.</p>
              <button
                type="button"
                className={styles.resetFiltersButton}
                onClick={() => {
                  setActiveCategory("All finds");
                  setSearchQuery("");
                }}
              >
                Show all finds
              </button>
            </div>
          )}
        </div>
      </section>

      {addedMessage && (
        <div
          className={`${styles.addedToast} ${cartFeedbackError ? styles.wishlistToastError : ""}`}
          role={cartFeedbackError ? "alert" : "status"}
          aria-live={cartFeedbackError ? "assertive" : "polite"}
        >
          <i
            className={`bi ${cartFeedbackError ? "bi-exclamation-circle-fill" : "bi-check-circle-fill"}`}
            aria-hidden="true"
          />
          {addedMessage}
        </div>
      )}
      {wishlistFeedback && (
        <div
          className={`${styles.addedToast} ${styles.wishlistToast} ${
            wishlistFeedback.isError ? styles.wishlistToastError : ""
          }`}
          role={wishlistFeedback.isError ? "alert" : "status"}
          aria-live={wishlistFeedback.isError ? "assertive" : "polite"}
        >
          <i
            className={`bi ${wishlistFeedback.isError ? "bi-exclamation-circle-fill" : "bi-heart-fill"}`}
            aria-hidden="true"
          />
          {wishlistFeedback.message}
        </div>
      )}
    </div>
  );
}
