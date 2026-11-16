"use client";
import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { sectionFor, sectionLabels } from "@/lib/taxonomy";
import { useStore, WishButton } from "./store";
import type { Product } from "@/lib/catalog";
import { money } from "@/lib/format";
import { ProductImage } from "./product-image";
export function ProductDetail({ product: p }: { product: Product }) {
  const [size, setSize] = useState(""),
    [color, setColor] = useState(p.colors[0]),
    [photo, setPhoto] = useState(0),
    [error, setError] = useState("");
  const { add, ready } = useStore();
  return (
    <div className="page">
      <div className="breadcrumbs">
        <Link href="/">Home</Link> /{" "}
        <Link href={`/${sectionFor(p)}`}>
          {sectionLabels[sectionFor(p)] || p.department}
        </Link>{" "}
        / {p.name}
      </div>
      <div className="detail">
        <div className="gallery">
          <a
            href={p.images[photo]}
            target="_blank"
            rel="noreferrer"
            aria-label="Open full size product image"
          >
            <ProductImage
              key={p.images[photo]}
              src={p.images[photo]}
              alt={`${p.name}, view ${photo + 1}`}
              width="900"
              height="1200"
            />
          </a>
          {p.images.length > 1 && (
            <div className="gallery-thumbs">
              {p.images.map((src, i) => (
                <button
                  key={src}
                  aria-label={`View image ${i + 1}`}
                  aria-pressed={i === photo}
                  onClick={() => setPhoto(i)}
                >
                  <img src={src} alt="" width="80" height="100" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="product-info">
          <h1>{p.name}</h1>
          <p className="detail-price">{money(p.price, p.currency)}</p>
          {p.source && (
            <p className="small muted">ASOS reference price · Preview only</p>
          )}
          <p className="muted">{p.description}</p>
          <p className="option-label">Color — {color}</p>
          <div className="option-row" role="group" aria-label="Color">
            {p.colors.map((c, i) => (
              <button
                aria-pressed={color === c}
                key={c}
                onClick={() => {
                  setColor(c);
                  setPhoto(Math.min(i, p.images.length - 1));
                }}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="between option-label">
            <span>Select a size</span>
            <a href="#size-guide" className="underline">
              Size guide
            </a>
          </div>
          <div className="option-row" role="group" aria-label="Size">
            {p.sizes.map((s) => (
              <button
                aria-pressed={size === s}
                key={s}
                onClick={() => {
                  setSize(s);
                  setError("");
                }}
              >
                {s}
              </button>
            ))}
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button add-button"
            disabled={!ready}
            onClick={() => {
              if (!size) {
                setError("Choose a size before adding this piece.");
                return;
              }
              add(p, size, color);
            }}
          >
            Add to bag <Plus size={18} />
          </button>
          <div className="small muted" style={{ marginTop: 16 }}>
            {p.preview
              ? "Preview piece · not available for purchase"
              : "Availability is confirmed at checkout"}
          </div>
          {p.source && (
            <p className="small muted" style={{ marginTop: 12 }}>
              Reference product: {p.source.brand}. New display name by FORME.{" "}
              <a
                className="link"
                href={p.source.url}
                target="_blank"
                rel="noreferrer"
              >
                View original at ASOS
              </a>
              <br />
              Size options are for preview; availability has not been imported.
              {p.source.availability && (
                <>
                  <br />
                  {p.source.availability}.
                </>
              )}
            </p>
          )}
          <div style={{ position: "relative", height: 48, marginTop: 12 }}>
            <WishButton id={p.id} />
          </div>
          <details open>
            <summary>Fabric & care</summary>
            <p>
              {p.material}. Full composition and garment-specific care
              instructions will be provided with the verified catalog.
            </p>
          </details>
          <details id="size-guide">
            <summary>Fit & size guide</summary>
            <p>
              Select your usual size to explore this preview. Verified garment
              measurements are required before launch.
            </p>
          </details>
          <details>
            <summary>Shipping & returns</summary>
            <p>
              <Link className="link" href="/shipping-returns">
                View shipping and returns information
              </Link>
            </p>
          </details>
        </div>
      </div>
    </div>
  );
}
