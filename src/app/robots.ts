import type { MetadataRoute } from 'next';
import {siteIndexable,siteOrigin} from '@/lib/production';
export default function robots():MetadataRoute.Robots {
  return {rules:{userAgent:'*',allow:siteIndexable()?'/':undefined,disallow:siteIndexable()?['/admin','/account','/orders','/checkout','/cart','/api','/search','/wishlist']:['/']},sitemap:siteIndexable()?`${siteOrigin()}/sitemap.xml`:undefined};
}
