const unsplash = (photoId: string, width = 900) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=${width}&q=85`;

/** Central registry for every product and hero image used by the storefront. */
export const images = {
  products: {
    studioHeadphones: unsplash("photo-1505740420928-5e560c06d30e"),
    everydayWatch: unsplash("photo-1523275335684-37898b6baf30"),
    weekenderBag: unsplash("photo-1548036328-c9fa89d128fa"),
    instantCamera: unsplash("photo-1516035069371-29a1b244cc32"),
    citySneakers: unsplash("photo-1542291026-7eec264c27ff"),
    solsticeSunglasses: unsplash("photo-1511499767150-a48a237f0083"),
    deskLamp: unsplash("photo-1507473885765-e6ed057f782c"),
    pourOverSet: unsplash("photo-1495474472287-4d71bcdd2085"),
    canvasDaypack: unsplash("photo-1553062407-98eeb64c6a62"),
    insulatedBottle: unsplash("photo-1602143407151-7111542de6e8"),
    botanicalPlanter: unsplash("photo-1485955900006-10f4d324d411"),
    linenJournalSet: unsplash("photo-1544947950-fa07a98d237f"),
  },
  hero: {
    everydayEdit: unsplash("photo-1494438639946-1ebd1d20bf85", 2000),
    cameraAdventure: unsplash("photo-1526170375885-4d8ecf77b99f", 2000),
    newArrivals: unsplash("photo-1542291026-7eec264c27ff", 2000),
  },
} as const;
