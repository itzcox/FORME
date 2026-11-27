import { database } from "./db";
import { previewProducts, type Product } from "./catalog";
import {controlledProductImage, developmentCatalogAllowed} from './production';
import {cache} from 'react';
export const products = cache(async function products(): Promise<Product[]> {
  if (!process.env.DATABASE_URL) return developmentCatalogAllowed() ? previewProducts : [];
  const rows = await database().product.findMany({
    where: { published: true, releaseAt:{lte:new Date()}, ...(process.env.NODE_ENV==='production'?{mediaVerified:true}:{}) },
    include: { variants: true, collection:{select:{published:true}} },
    orderBy: { createdAt: "desc" },
  });
  if (!rows.length && developmentCatalogAllowed()) return previewProducts;
  return rows.filter(p=>process.env.NODE_ENV!=='production'||(p.images.length>0&&p.images.every(controlledProductImage))).map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category,
    department: p.department,
    price: p.price,
    currency:p.currency,
    section:p.section||undefined,
    material: p.material,
    description: p.description,
    images: p.images,
    releaseAt:p.releaseAt.toISOString(),
    compareAtPrice:p.compareAtPrice||undefined,
    collectionId:p.collection?.published?p.collectionId||undefined:undefined,
    colors: [...new Set(p.variants.map((v) => v.color))],
    sizes: [...new Set(p.variants.map((v) => v.size))],
  }));
});
