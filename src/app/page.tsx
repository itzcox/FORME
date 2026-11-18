import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { products } from "@/lib/products";
import { campaign, editorial } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";
import { Newsletter } from "@/components/newsletter";
import { sectionFor } from "@/lib/taxonomy";
import { ProductImage } from "@/components/product-image";
import Image from 'next/image';
export const metadata={alternates:{canonical:'/'}};
export const dynamic='force-dynamic';
export default async function Home() {
  const catalog = await products();
  return (
    <>
      <section className="hero" data-enter>
        <div className="hero-copy">
          <h1>
            Style is in
            <br />
            the details.
          </h1>
          <p>
            Modern essentials. Distinctive silhouettes.
            <br />
            Pieces for every expression of style.
          </p>
          <Link href="/collections" className="button">
            Explore the collection <ArrowUpRight size={19} />
          </Link>
          <span className="hero-foot">A new perspective on everyday style</span>
        </div>
        <div className="hero-photo">
          <Image
            src={campaign}
            alt="Contemporary fashion in natural light"
            fetchPriority="high"
            sizes="(max-width: 768px) 100vw, 55vw"
            width="1400"
            height="1600"
          />
          <span className="photo-mark" aria-hidden="true">
            FORME.
          </span>
        </div>
      </section>
      <section className="section categories">
        <div className="section-head">
          <h2>Your style, your way.</h2>
          <span>Find your next everyday piece</span>
        </div>
        <div className="category-grid">
          {[
            [
              "Women",
              "women",
              catalog.find((p) => sectionFor(p) === "women")?.images[0],
            ],
            [
              "Men",
              "men",
              catalog.find((p) => sectionFor(p) === "men")?.images[0],
            ],
            [
              "Footwear",
              "shoes",
              catalog.find((p) => sectionFor(p) === "shoes")?.images[0],
            ],
            [
              "Accessories",
              "accessories",
              catalog.find((p) => sectionFor(p) === "accessories")?.images[0],
            ],
          ].map(([title, slug, img]) => (
            <Link className="category" href={`/${slug}`} key={slug}>
              <div className="category-image">
                {img && (
                  <ProductImage
                    src={img}
                    alt={`${title} collection`}
                    loading="lazy"
                    width="500"
                    height="650"
                  />
                )}
              </div>
              <div>
                {title}
                <ArrowUpRight size={21} />
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="section">
        <div className="section-head">
          <h2>New arrivals.</h2>
          <Link className="link" href="/new-arrivals">
            Shop new arrivals <ArrowRight size={17} />
          </Link>
        </div>
        <div className="product-grid">
          {!catalog.length&&<p>No products are available yet.</p>}
          {catalog.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
      <section className="collection-feature">
        <Image
          src={editorial}
          alt="An editorial study of silhouette and everyday dressing"
          loading="lazy"
          sizes="(max-width: 768px) 100vw, 50vw"
          width="1100"
          height="1300"
        />
        <div>
          <h2>
            The art of
            <br />
            everyday dressing.
          </h2>
          <p>
            Pieces that work together.
            <br />
            Style that feels like you.
          </p>
          <Link href="/collections" className="button secondary">
            Explore the edit <ArrowUpRight size={19} />
          </Link>
        </div>
      </section>
      <section className="section">
        <div className="section-head">
          <h2>The considered edit.</h2>
          <Link href="/collections" className="link">
            Discover the selection <ArrowRight size={17} />
          </Link>
        </div>
        <div className="product-grid">
          {catalog.slice(4, 8).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
      <section className="brand-story">
        <h2>
          Less noise.
          <br />
          More style.
        </h2>
        <div>
          <p>
            A considered selection of pieces
            <br />
            designed to work together.
          </p>
          <Link className="link" href="/about">
            Our perspective <ArrowUpRight size={20} />
          </Link>
        </div>
      </section>
      <Newsletter />
    </>
  );
}
