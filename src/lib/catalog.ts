import { asosPreviewProducts } from "./asos-preview";
export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  department: string;
  price: number;
  section?: string;
  categorySlug?: string;
  currency?: string;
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
    currency?: string;
    availability?: string;
  };
};
const image = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`;
export const campaign = image("photo-1539109136881-3be0616acf4b");
export const editorial = image("photo-1483985988355-763728e1935b");
export const previewProducts: Product[] = asosPreviewProducts;
export { money } from "./format";
