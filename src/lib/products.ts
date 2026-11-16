import { database } from "./db";
import { previewProducts, type Product } from "./catalog";
export async function products(): Promise<Product[]> {
  if (!process.env.DATABASE_URL) return previewProducts;
  const rows = await database().product.findMany({
    where: { published: true },
    include: { variants: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category,
    department: p.department,
    price: p.price,
    material: p.material,
    description: p.description,
    images: p.images,
    colors: [...new Set(p.variants.map((v) => v.color))],
    sizes: [...new Set(p.variants.map((v) => v.size))],
  }));
}
