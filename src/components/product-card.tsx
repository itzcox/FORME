import Link from "next/link";
import { WishButton } from "./store";
import { money, type Product } from "@/lib/catalog";
export function ProductCard({ product: p }: { product: Product }) {
  return (
    <article className="product-card">
      <div className="product-photo">
        <Link href={`/products/${p.slug}`}>
          <img
            src={p.images[0]}
            alt={p.name}
            width="600"
            height="800"
            loading="lazy"
          />
          {p.images[1] && (
            <img
              className="secondary-photo"
              src={p.images[1]}
              alt=""
              width="600"
              height="800"
              loading="lazy"
            />
          )}
        </Link>
        <WishButton id={p.id} />
        <Link className="quick-add" href={`/products/${p.slug}`}>
          Choose options
        </Link>
      </div>
      <div className="product-meta">
        <Link href={`/products/${p.slug}`}>{p.name}</Link>
        <span>{money(p.price)}</span>
      </div>
      <div
        className="swatches"
        aria-label={`Available colors: ${p.colors.join(", ")}`}
      >
        {p.colors.map((c) => (
          <span
            key={c}
            title={c}
            style={{
              background:
                c === "Ink"
                  ? "#1c1d1b"
                  : c === "Stone"
                    ? "#c6bfb2"
                    : c.toLowerCase(),
            }}
          />
        ))}
      </div>
    </article>
  );
}
