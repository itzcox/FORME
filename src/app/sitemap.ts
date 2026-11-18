import type { MetadataRoute } from 'next';
import {siteOrigin,siteIndexable} from '@/lib/production';
import {products} from '@/lib/products';
export default async function sitemap():Promise<MetadataRoute.Sitemap> {
  if(!siteIndexable())return [];
  const origin=siteOrigin();
  return [...['/','/women','/men','/bags','/shoes','/accessories','/collections','/about'].map(path=>({url:`${origin}${path}`})),...(await products()).filter(p=>!p.preview).map(p=>({url:`${origin}/products/${p.slug}`,lastModified:p.releaseAt}))];
}
