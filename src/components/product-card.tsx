import Link from "next/link";
import { WishButton } from "./store";
import type { Product } from "@/lib/catalog";
import { money } from "@/lib/format";
import { ProductImage } from "./product-image";
const swatchColors: Record<string, string> = {
  Ink: "#1c1d1b",
  Stone: "#c6bfb2",
  Black: "#1c1d1b",
  Olive: "#68704a",
  "Deep khaki": "#575b42",
  Wine: "#642d3b",
  Silver: "#bfc1c3",
  Ochre: "#a27a28",
  Berry: "#7b314d",
  "Blue stripe": "#47688a",
};
export function ProductCard({ product: p }: { product: Product }) {
  return (
    <article className="product-card">
      <div className="product-photo">
        <Link href={`/products/${p.slug}`} prefetch={false}>
          <ProductImage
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
        <Link className="quick-add" href={`/products/${p.slug}`} prefetch={false}>
          Choose options
        </Link>
      </div>
      <div className="product-meta">
        <Link href={`/products/${p.slug}`} prefetch={false}>{p.name}</Link>
        <span>{money(p.price, p.currency)}</span>
      </div>
      <div
        className="swatches"
        role="group"
        aria-label={`Available colors: ${p.colors.join(", ")}`}
      >
        {p.colors.map((c) => (
          <span
            key={c}
            title={c}
            style={{
              background:
                swatchColors[c] ||
                c
                  .match(
                    /^(white|black|blue|red|green|brown|pink|purple|silver|gold|grey|gray|navy|beige|tan|ivory|khaki)\b/i,
                  )?.[0]
                  .toLowerCase() ||
                "var(--stone)",
            }}
          />
        ))}
      </div>
    </article>
  );
}
