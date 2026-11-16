import { asosPreviewProducts } from "./asos-preview";

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  department: string;
  price: number;
  colors: string[];
  sizes: string[];
  material: string;
  images: string[];
  description: string;
  preview?: boolean;
  source?: {
    retailer: string;
    brand: string;
    originalName: string;
    url: string;
    checkedAt: string;
  };
};
const image = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`;
export const campaign = image("photo-1539109136881-3be0616acf4b");
export const editorial = image("photo-1483985988355-763728e1935b");
const supportingPreviewProducts: Product[] = [
  [
    "the-city-tote",
    "The city tote",
    "Bags",
    "Accessories",
    16800,
    "Leather",
    "photo-1584917865442-de89df76afd3",
  ],
  [
    "the-overshirt",
    "The cotton overshirt",
    "Shirts",
    "Men",
    11800,
    "Cotton",
    "photo-1596755094514-f87e34085b2c",
  ],
  [
    "the-essential-tee",
    "The essential tee",
    "T-Shirts",
    "Men",
    4800,
    "Cotton",
    "photo-1521572163474-6864f9cf17ab",
  ],
  [
    "the-canvas-sneaker",
    "The everyday shoe",
    "Shoes",
    "Men",
    9800,
    "Canvas",
    "photo-1560343090-f0409e92791a",
  ],
].map(([slug, name, category, department, price, material, photo]) => ({
  id: String(slug),
  slug: String(slug),
  name: String(name),
  category: String(category),
  department: String(department),
  price: Number(price),
  material: String(material),
  colors: ["Stone", "Ink"],
  sizes:
    category === "Bags"
      ? ["One size"]
      : category === "Shoes"
        ? ["7", "8", "9", "10", "11"]
        : ["XS", "S", "M", "L", "XL"],
  images: [image(String(photo))],
  description:
    "A considered silhouette for an everyday wardrobe. Explore the fit, choose your shade, and make it your own.",
  preview: true,
}));
export const previewProducts: Product[] = [
  ...asosPreviewProducts,
  ...supportingPreviewProducts.filter(
    (product) => product.department !== "Women",
  ),
];
export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
