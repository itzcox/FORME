"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { ProductCard } from "./product-card";
import { useStore } from "./store";
import type { Product } from "@/lib/catalog";
export function Catalog({
  items,
  title,
  query = "",
  wishlist = false,
  categories = [],
  parent,
  activeCategory,
}: {
  items: Product[];
  title: string;
  query?: string;
  wishlist?: boolean;
  categories?: { slug: string; label: string; href: string; count: number }[];
  parent?: { label: string; href: string };
  activeCategory?: string;
}) {
  const [term, setTerm] = useState(query),
    [category, setCategory] = useState(""),
    [size, setSize] = useState(""),
    [color, setColor] = useState(""),
    [material, setMaterial] = useState(""),
    [price, setPrice] = useState(""),
    [sort, setSort] = useState("new");
  const { saved } = useStore();
  const [hydrated, setHydrated] = useState(false);
  const [limit, setLimit] = useState(44);
  useEffect(() => setHydrated(true), []);
  useEffect(
    () => setLimit(44),
    [term, category, size, color, material, price, sort],
  );
  let shown = items.filter(
    (p) =>
      (!wishlist || saved.includes(p.id)) &&
      (!category || p.category === category) &&
      (!size || p.sizes.includes(size)) &&
      (!color || p.colors.includes(color)) &&
      (!material || p.material === material) &&
      (!price ||
        ((p.currency || "USD") === "USD" && p.price <= Number(price))) &&
      `${p.name} ${p.category} ${p.department}`
        .toLowerCase()
        .includes(term.toLowerCase()),
  );
  if (sort === "price-asc")
    shown = shown.toSorted(
      (a, b) =>
        (a.currency || "USD").localeCompare(b.currency || "USD") ||
        a.price - b.price,
    );
  if (sort === "price-desc")
    shown = shown.toSorted(
      (a, b) =>
        (a.currency || "USD").localeCompare(b.currency || "USD") ||
        b.price - a.price,
    );
  if (sort === "name")
    shown = shown.toSorted((a, b) => a.name.localeCompare(b.name));
  const options = (key: "category" | "material" | "sizes" | "colors") => [
    ...new Set(items.flatMap((p) => p[key])),
  ];
  return (
    <div className="page">
      <div className="breadcrumbs">
        <Link href="/">Home</Link> /{" "}
        {parent && (
          <>
            <Link href={parent.href}>{parent.label}</Link> /{" "}
          </>
        )}{" "}
        {title}
      </div>
      <div className="catalog-head">
        <div>
          <h1 className="page-title">{title}</h1>
          <p>Considered pieces for an everyday wardrobe.</p>
        </div>
        <span className="small" aria-live="polite">
          {shown.length} {shown.length === 1 ? "piece" : "pieces"}
        </span>
      </div>
      {categories.length > 0 && (
        <details className="category-directory">
          <summary>Browse {categories.length} categories</summary>
          <nav aria-label={`${parent?.label || title} categories`}>
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={c.href}
                aria-current={activeCategory === c.slug ? "page" : undefined}
              >
                <span>{c.label}</span>
                <span className="muted">{c.count}</span>
              </Link>
            ))}
          </nav>
        </details>
      )}
      <form className="search-form" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="catalog-search" className="sr-only">
          Search pieces
        </label>
        <input
          id="catalog-search"
          type="search"
          className="input"
          placeholder="Search pieces"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
        <button className="button" type="submit">
          Search
        </button>
      </form>
      <div className="catalog-toolbar">
        <div className="filter-fields">
          {[
            ["Category", category, setCategory, options("category")],
            ["Size", size, setSize, options("sizes")],
            ["Color", color, setColor, options("colors")],
            ["Material", material, setMaterial, options("material")],
          ].map(([label, value, setter, opts]) => (
            <select
              disabled={!hydrated}
              aria-label={`Filter by ${label}`}
              value={value as string}
              onChange={(e) => (setter as (s: string) => void)(e.target.value)}
              key={label as string}
            >
              <option value="">
                All{" "}
                {label === "Category"
                  ? "categories"
                  : String(label).toLowerCase() + "s"}
              </option>
              {(opts as string[]).map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ))}
          <select
            aria-label="Maximum price"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          >
            <option value="">Any price</option>
            <option value="10000">Under $100</option>
            <option value="15000">Under $150</option>
          </select>
        </div>
        <select
          className="sort-select"
          aria-label="Sort products"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="new">Newest first</option>
          <option value="price-asc">Price: low to high · by currency</option>
          <option value="price-desc">Price: high to low · by currency</option>
          <option value="name">Name</option>
        </select>
      </div>
      {shown.length ? (
        <>
          <div className="product-grid">
            {shown.slice(0, limit).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          {shown.length > limit && (
            <div className="load-more">
              <p className="small muted" role="status">
                Showing {Math.min(limit, shown.length)} of {shown.length} pieces
              </p>
              <button
                className="button secondary"
                onClick={() => setLimit((n) => n + 44)}
              >
                Load more pieces
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty">
          <h2>
            {wishlist
              ? "Your wishlist starts here."
              : "No pieces match these filters."}
          </h2>
          <button
            className="link"
            onClick={() => {
              setTerm("");
              setCategory("");
              setSize("");
              setColor("");
              setPrice("");
              setMaterial("");
            }}
          >
            Clear filters
          </button>
          <p>
            <Link className="link" href="/new-arrivals">
              Explore new arrivals
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
