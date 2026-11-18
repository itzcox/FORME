import { products } from "@/lib/products";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product-detail";
import { ProductCard } from "@/components/product-card";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params, product=(await products()).find(p=>p.slug===slug);
  return {title:product?.name||'Product',description:product?.description,alternates:{canonical:`/products/${slug}`},robots:product?.preview?{index:false,follow:false}:undefined};
}
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    catalog = await products(),
    product = catalog.find((p) => p.slug === slug);
  if (!product) notFound();
  return (
    <>
      {!product.preview&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'Product',name:product.name,description:product.description,sku:product.id,image:product.images}).replace(/</g,'\\u003c')}}/>}
      <ProductDetail product={product} />
      <section className="section">
        <div className="section-head">
          <h2>Wear it your way.</h2>
        </div>
        <div className="product-grid">
          {catalog
            .filter((p) => p.id !== product.id)
            .slice(0, 4)
            .map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
        </div>
      </section>
    </>
  );
}
