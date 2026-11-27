export function developmentCatalogAllowed() {
  return process.env.NODE_ENV !== "production" && process.env.COMMERCE_ENABLED !== "true";
}
export function controlledProductImage(src: string) {
  if(src==='/media/catalog/photo-unavailable.svg')return true;
  if (/^\/media\/[a-zA-Z0-9/_-]+\.(?:jpe?g|png|webp|avif)$/.test(src)) return true;
  try { const url = new URL(src); return url.protocol === "https:" && Boolean(process.env.PRODUCT_MEDIA_HOST) && url.hostname === process.env.PRODUCT_MEDIA_HOST && !url.username && !url.password; } catch { return false; }
}
export function siteOrigin() {
  const value = process.env.APP_URL || "http://127.0.0.1:3000";
  return new URL(value).origin;
}
export function siteIndexable() {
  const url = new URL(siteOrigin());
  return process.env.SITE_INDEXABLE === "true" && url.protocol === "https:" && !["localhost", "127.0.0.1"].includes(url.hostname);
}
