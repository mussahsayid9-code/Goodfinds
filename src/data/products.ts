import { images } from "@/data/images";

export type Product = {
  id: string;
  name: string;
  category: string;
  editorNote: string;
  price: number;
  compareAtPrice?: number;
  rating: number;
  reviewCount: number;
  badge?: string;
  image: string;
  imageAlt: string;
};

export const products: Product[] = [
  {
    id: "studio-headphones",
    name: "Studio Wireless Headphones",
    category: "Audio",
    editorNote: "For the long way home, and one more song.",
    price: 8490,
    compareAtPrice: 10990,
    rating: 4.9,
    reviewCount: 128,
    badge: "Best seller",
    image: images.products.studioHeadphones,
    imageAlt: "Premium wireless headphones",
  },
  {
    id: "everyday-watch",
    name: "Everyday Minimal Watch",
    category: "Wearables",
    editorNote: "A quiet little nudge to take the day as it comes.",
    price: 12400,
    rating: 4.8,
    reviewCount: 86,
    badge: "New",
    image: images.products.everydayWatch,
    imageAlt: "Minimal wristwatch on a light background",
  },
  {
    id: "weekender-bag",
    name: "The Weekender Bag",
    category: "Accessories",
    editorNote: "Room for the overnight stay you decided on at lunch.",
    price: 6950,
    compareAtPrice: 8200,
    rating: 4.7,
    reviewCount: 54,
    image: images.products.weekenderBag,
    imageAlt: "Structured everyday handbag",
  },
  {
    id: "instant-camera",
    name: "Pocket Instant Camera",
    category: "Tech",
    editorNote: "Keep the blurry ones. They’re usually the best ones.",
    price: 15800,
    rating: 4.9,
    reviewCount: 73,
    image: images.products.instantCamera,
    imageAlt: "Compact camera ready for a day out",
  },
  {
    id: "city-sneakers",
    name: "City Runner Sneakers",
    category: "Footwear",
    editorNote: "For taking the scenic route, even on a Tuesday.",
    price: 9200,
    compareAtPrice: 11000,
    rating: 4.8,
    reviewCount: 102,
    badge: "Popular",
    image: images.products.citySneakers,
    imageAlt: "Red running sneaker",
  },
  {
    id: "sun-frame",
    name: "Solstice Sunglasses",
    category: "Accessories",
    editorNote: "A little shade for all that bright-side energy.",
    price: 4250,
    rating: 4.6,
    reviewCount: 41,
    image: images.products.solsticeSunglasses,
    imageAlt: "Classic sunglasses in warm sunlight",
  },
  {
    id: "desk-lamp",
    name: "Soft Glow Desk Lamp",
    category: "Home",
    editorNote: "Makes the last email of the day feel less like the last email.",
    price: 5800,
    rating: 4.7,
    reviewCount: 39,
    image: images.products.deskLamp,
    imageAlt: "Modern lamp creating a soft warm glow",
  },
  {
    id: "morning-pour-over-set",
    name: "Morning Pour-Over Set",
    category: "Home",
    editorNote: "A slower first cup. The morning can wait a minute.",
    price: 4950,
    rating: 4.8,
    reviewCount: 62,
    badge: "New",
    image: images.products.pourOverSet,
    imageAlt: "Freshly brewed coffee in a ceramic cup",
  },
  {
    id: "canvas-daypack",
    name: "Canvas Daypack",
    category: "Accessories",
    editorNote: "Pack the essentials. Leave room for the unexpected.",
    price: 7200,
    compareAtPrice: 8500,
    rating: 4.8,
    reviewCount: 47,
    image: images.products.canvasDaypack,
    imageAlt: "Durable daypack for commuting and day trips",
  },
  {
    id: "insulated-bottle",
    name: "Everyday Insulated Bottle",
    category: "Home",
    editorNote: "A small reminder to pause and have a sip.",
    price: 2850,
    rating: 4.7,
    reviewCount: 35,
    image: images.products.insulatedBottle,
    imageAlt: "Reusable bottle for water on the go",
  },
  {
    id: "botanical-planter",
    name: "Small Botanical Planter",
    category: "Home",
    editorNote: "A little green roommate who’s happy to stay in.",
    price: 3250,
    rating: 4.9,
    reviewCount: 28,
    badge: "Fresh pick",
    image: images.products.botanicalPlanter,
    imageAlt: "Leafy green plant in a simple ceramic planter",
  },
  {
    id: "linen-journal-set",
    name: "Linen Journal Set",
    category: "Stationery",
    editorNote: "For the plans, the lists, and the thoughts in between.",
    price: 1950,
    rating: 4.6,
    reviewCount: 31,
    image: images.products.linenJournalSet,
    imageAlt: "A small stack of thoughtfully chosen books and journals",
  },
];

export const heroSlides = [
  {
    eyebrow: "Good things, well chosen",
    title: "Make room for better things.",
    description:
      "Thoughtful finds for the way you live, work, and get out there.",
    action: "Shop the collection",
    image: images.hero.everydayEdit,
    imageAlt: "Warm, carefully styled modern living space",
    theme: "warm",
  },
  {
    eyebrow: "A little more everyday magic",
    title: "Carry your next great idea.",
    description:
      "Everyday accessories with the details that make them feel special.",
    action: "Find your next favorite",
    image: images.hero.cameraAdventure,
    imageAlt: "Vintage camera ready to capture a new adventure",
    theme: "cool",
  },
  {
    eyebrow: "Fresh picks for the season",
    title: "Step into something new.",
    description:
      "Easy-to-love essentials, selected to keep up with wherever life goes.",
    action: "Explore new arrivals",
    image: images.hero.newArrivals,
    imageAlt: "Bright red sneaker against a bold red background",
    theme: "rose",
  },
];

export const formatPrice = (amount: number) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount);
