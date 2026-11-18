"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Minus, Plus, ArrowRight, Heart } from "lucide-react";
import type { Product } from "@/lib/catalog";
import { money, bagTotals } from "@/lib/format";
import { readBag } from "@/lib/browser-storage";
import { ProductImage } from "./product-image";
import {trackActivity} from '@/lib/visitor-client';
export type BagItem = {
  product: Product;
  size: string;
  color: string;
  quantity: number;
};
type Store = {
  ready: boolean;
  bag: BagItem[];
  saved: string[];
  add: (p: Product, s: string, c: string) => void;
  change: (i: number, q: number) => void;
  toggle: (id: string) => void;
  open: boolean;
  setOpen: (v: boolean) => void;
};
const Context = createContext<Store | null>(null);
export const useStore = () => useContext(Context)!;
export function StoreProvider({ children }: { children: ReactNode }) {
  const [bag, setBag] = useState<BagItem[]>([]),
    [saved, setSaved] = useState<string[]>([]),
    [open, updateOpen] = useState(false),
    [ready, setReady] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const setOpen = (value: boolean) => {
    if (value) opener.current = document.activeElement as HTMLElement | null;
    updateOpen(value);
  };
  useEffect(() => {
    try {
      const b = JSON.parse(localStorage.getItem("forme-bag") || "[]");
      setBag(readBag(b));
      const s = JSON.parse(localStorage.getItem("forme-saved") || "[]");
      if (Array.isArray(s)) setSaved(s.filter((x) => typeof x === "string"));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem("forme-bag", JSON.stringify(bag));
        localStorage.setItem("forme-saved", JSON.stringify(saved));
      } catch {
        // Storage can be blocked or full; keep this session's bag usable.
      }
    }
  }, [bag, saved, ready]);
  const add = (product: Product, size: string, color: string) => {
    trackActivity('CART_ADDED',product.id);
    setBag((old) => {
      const i = old.findIndex(
        (x) =>
          x.product.id === product.id && x.size === size && x.color === color,
      );
      return i < 0
        ? [...old, { product, size, color, quantity: 1 }]
        : old.map((x, j) =>
            j === i ? { ...x, quantity: Math.min(10, x.quantity + 1) } : x,
          );
    });
    setOpen(true);
  };
  const change = (index: number, q: number) => {
    if(q===0&&bag[index])trackActivity('CART_REMOVED',bag[index].product.id);
    setBag((old) =>
      old
        .map((x, i) =>
          i === index ? { ...x, quantity: Math.min(10, Math.max(0, q)) } : x,
        )
        .filter((x) => x.quantity > 0),
    );
  };
  const toggle = (id: string) =>
    setSaved((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
    );
  return (
    <Context.Provider
      value={{ ready, bag, saved, add, change, toggle, open, setOpen }}
    >
      {children}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content
            className="drawer"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (opener.current?.isConnected) opener.current.focus();
            }}
          >
            <div className="drawer-head">
              <Dialog.Title>Your shopping bag</Dialog.Title>
              <Dialog.Close className="icon-button" aria-label="Close bag">
                <X />
              </Dialog.Close>
            </div>
            <Dialog.Description className="muted">
              The pieces you’re making room for.
            </Dialog.Description>
            <Bag />
            <div className="drawer-bottom">
              {bagTotals(bag).map(({ currency, total }) => (
                <p className="between" key={currency}>
                  <span>Subtotal · {currency}</span>
                  <span>{money(total, currency)}</span>
                </p>
              ))}
              <p className="small muted">
                Shipping and taxes calculated at checkout
              </p>
              <Link
                className="button"
                href="/checkout"
                onClick={() => setOpen(false)}
              >
                Continue to checkout <ArrowRight size={18} />
              </Link>
              <Dialog.Close className="text-button">
                Continue shopping
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Context.Provider>
  );
}
export function Bag() {
  const { bag, change } = useStore();
  return bag.length ? (
    <div className="bag-lines">
      {bag.map((x, i) => (
        <article
          className="bag-line"
          key={`${x.product.id}-${x.color}-${x.size}`}
        >
          <ProductImage
            src={x.product.images[0]}
            alt={x.product.name}
            width="88"
            height="116"
          />
          <div>
            <Link href={`/products/${x.product.slug}`}>{x.product.name}</Link>
            <p className="muted small">
              {x.color} / {x.size}
            </p>
            <p>{money(x.product.price, x.product.currency)}</p>
            <div className="quantity">
              <button
                aria-label={`Decrease ${x.product.name} quantity`}
                onClick={() => change(i, x.quantity - 1)}
              >
                <Minus size={14} />
              </button>
              <span aria-live="polite">{x.quantity}</span>
              <button
                aria-label={`Increase ${x.product.name} quantity`}
                disabled={x.quantity >= 10}
                onClick={() => change(i, x.quantity + 1)}
              >
                <Plus size={14} />
              </button>
              <button className="remove" onClick={() => change(i, 0)}>
                Remove
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  ) : (
    <div className="empty">
      <h2>A little room for something new.</h2>
      <Link className="link" href="/new-arrivals">
        Explore new arrivals <ArrowRight size={16} />
      </Link>
    </div>
  );
}
export function WishButton({ id }: { id: string }) {
  const { saved, toggle, ready } = useStore();
  return (
    <button
      className="wish icon-button"
      disabled={!ready}
      aria-label={
        saved.includes(id) ? "Remove from wishlist" : "Save to wishlist"
      }
      aria-pressed={saved.includes(id)}
      onClick={() => toggle(id)}
    >
      <Heart size={19} fill={saved.includes(id) ? "currentColor" : "none"} />
    </button>
  );
}
