"use client";
import Link from "next/link";
import { Search, UserRound, Heart, ShoppingBag, Menu, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { useStore } from "./store";
export const navigation = [
  ["New In", "new-arrivals"],
  ["Women", "women"],
  ["Men", "men"],
  ["Shoes", "shoes"],
  ["Bags", "bags"],
  ["Accessories", "accessories"],
  ["Collections", "collections"],
  ["Sale", "sale"],
  ["Journal", "journal"],
];
export function Header() {
  const { bag, setOpen } = useStore();
  const [menu, setMenu] = useState(false);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="announcement">FORME. — Wear What Moves You.</div>
      <header className="header">
        <div className="masthead">
          <div className="header-left">
            <Dialog.Root open={menu} onOpenChange={setMenu}>
              <Dialog.Trigger
                className="icon-button mobile-menu"
                aria-label="Open menu"
              >
                <Menu size={21} />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="overlay" />
                <Dialog.Content className="menu-drawer">
                  <div className="drawer-head">
                    <Dialog.Title>FORME.</Dialog.Title>
                    <Dialog.Close
                      className="icon-button"
                      aria-label="Close menu"
                    >
                      <X />
                    </Dialog.Close>
                  </div>
                  <Dialog.Description className="sr-only">
                    Shop FORME collections
                  </Dialog.Description>
                  <nav>
                    {navigation.map(([label, href]) => (
                      <Link
                        href={`/${href}`}
                        key={href}
                        onClick={() => setMenu(false)}
                      >
                        {label}
                        <Arrow />
                      </Link>
                    ))}
                  </nav>
                  <nav aria-label="Your account">
                    <Link href="/wishlist" onClick={() => setMenu(false)}>
                      Wishlist <Arrow />
                    </Link>
                    <Link href="/account" onClick={() => setMenu(false)}>
                      Account <Arrow />
                    </Link>
                  </nav>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <Link href="/search" className="icon-button" aria-label="Search">
              <Search size={20} />
              <span className="desktop-label">Search</span>
            </Link>
          </div>
          <Link className="wordmark" href="/" aria-label="FORME home">
            FORME.
          </Link>
          <div className="utilities">
            <Link
              className="icon-button account-link"
              href="/account"
              aria-label="Account"
            >
              <UserRound size={20} />
            </Link>
            <Link
              className="icon-button wish-link"
              href="/wishlist"
              aria-label="Wishlist"
            >
              <Heart size={20} />
            </Link>
            <button
              className="icon-button bag-button"
              aria-label="Open shopping bag"
              onClick={() => setOpen(true)}
            >
              <ShoppingBag size={20} />
              <span>{bag.reduce((t, x) => t + x.quantity, 0)}</span>
            </button>
          </div>
        </div>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map(([label, path]) => (
            <Link href={`/${path}`} key={path}>
              {label}
            </Link>
          ))}
        </nav>
      </header>
    </>
  );
}
function Arrow() {
  return <span aria-hidden="true">↗</span>;
}
