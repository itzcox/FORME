import Link from "next/link";
import {AccountSignOut} from '@/components/account-sign-out';
import { notFound } from "next/navigation";
import {AccountAuth} from "@/components/account-auth";
import { Catalog } from "@/components/catalog";
import { Checkout } from "@/components/checkout";
import { products } from "@/lib/products";
import { identity } from "@/lib/security";
import { database } from "@/lib/db";
import { money } from "@/lib/format";
import { catalogSections, sectionFor } from "@/lib/taxonomy";
const labels: Record<string, string> = {
  "new-arrivals": "New arrivals",
  women: "Women",
  men: "Men",
  shoes: "Footwear",
  bags: "Bags",
  accessories: "Accessories",
  collections: "The collection",
  sale: "Sale",
  search: "Search",
  wishlist: "Your wishlist",
};
const info: Record<string, { title: string; body: string }> = {
  about: {
    title: "Less noise. More style.",
    body: "FORME. is a new perspective on everyday style. A considered selection of pieces designed to work together, with modern essentials and distinctive silhouettes for every expression of style.",
  },
  contact: {
    title: "Client care.",
    body: "Our customer support service is being prepared for launch. Verified contact information will be published here before orders open.",
  },
  "shipping-returns": {
    title: "Shipping & returns.",
    body: "FORME. is preparing to serve customers in the United States. Shipping rates, dispatch windows, return eligibility and refund timelines must be confirmed by the business before orders open. No shipping or return promises are currently offered.",
  },
  privacy: {
    title: "Your privacy.",
    body: "This preview stores your bag and wishlist in this browser. It does not accept payments. Production privacy terms, service providers, retention periods and contact details must be reviewed and published before the store opens.",
  },
  terms: {
    title: "Terms of service.",
    body: "This is a design and development preview. Illustrative products and prices do not constitute an offer for sale. Verified business terms and policies will be published before purchases are enabled.",
  },
  journal: {
    title: "A new perspective.",
    body: "Style is in the details. Explore the collection and find the pieces you reach for. Editorial stories will be published here when commissioned by FORME.",
  },
};
export default async function Route({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const path = (await params).path || [],
    root = path[0],
    query = await searchParams;
  if (!root) notFound();
  if (root !== "account" && !labels[root] && path.length > 1) notFound();
  if (
    root === "account" &&
    (path.length > 2 || (path[1] && !["settings", "orders"].includes(path[1])))
  )
    notFound();
  if (labels[root]) {
    const all = await products();
    const section = catalogSections.find((s) => s.slug === root);
    if (path.length > (section ? (path[1] === "clothing" ? 3 : 2) : 1))
      notFound();
    const requestedCategory = path[1] === "clothing" ? path[2] : path[1];
    const category = section?.categories.find(
      (c) => c.slug === requestedCategory,
    );
    if (section && requestedCategory && !category) notFound();
    let items = section ? all.filter((p) => sectionFor(p) === root) : all;
    if (category)
      items = items.filter(
        (p) =>
          p.categorySlug === category.slug || p.category === category.label,
      );
    if (root === "sale") items = all.filter(p=>p.compareAtPrice&&p.compareAtPrice>p.price);
    if (root === "new-arrivals" && process.env.NODE_ENV==='production') items=all.filter(p=>p.releaseAt&&Date.parse(p.releaseAt)>=Date.now()-90*86400000);
    if (root === "collections" && process.env.NODE_ENV==='production') items=all.filter(p=>p.collectionId);
    const categories =
      section?.categories.map((c) => ({
        ...c,
        count: all.filter(
          (p) =>
            sectionFor(p) === root &&
            (p.categorySlug === c.slug || p.category === c.label),
        ).length,
      })) || [];
    return (
      <Catalog
        key={`${path.join("/")}?${query.q || ""}`}
        items={items}
        title={category ? category.label : labels[root]}
        query={query.q || ""}
        wishlist={root === "wishlist"}
        categories={categories}
        parent={
          category ? { label: labels[root], href: `/${root}` } : undefined
        }
        activeCategory={category?.slug}
      />
    );
  }
  if (root === "cart" || root === "checkout")
    return <Checkout cart={root === "cart"} />;
  if (info[root]) {
    const published=process.env.DATABASE_URL?await database().contentPage.findUnique({where:{slug:root}}):null;
    return (
      <article className="prose">
        <h1>{published?.published?published.title:info[root].title}</h1>
        <p style={{whiteSpace:'pre-wrap'}}>{published?.published?published.body:process.env.NODE_ENV==='production'?'No published information is available yet.':info[root].body}</p>
        {root==='privacy'&&<p>Optional browsing analytics requires your permission. It records an anonymous session ID, public page paths, shopping events, device category and country when provided by the hosting service. It never records passwords, payment-card details, form contents or keystrokes. Records expire after seven days. Use Privacy choices to decline or withdraw consent. Browser Do Not Track and Global Privacy Control signals are respected.</p>}
        <Link className="link" href="/collections">
          Explore the collection
        </Link>
      </article>
    );
  }
  if (root === "unsubscribe")
    return (
      <article className="prose">
        <h1>Email preferences.</h1>
        <form action="/api/newsletter/unsubscribe" method="post">
          <input name="token" type="hidden" value={query.token || ""} />
          <button className="button">Unsubscribe from FORME. emails</button>
        </form>
      </article>
    );
  if (root === "account") {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
      return (
        <article className="prose">
          <h1>Your FORME.</h1>
          <p>
            Account services will open when secure sign-in is configured. Your
            bag and wishlist are available on this device.
          </p>
          <Link href="/wishlist" className="button">
            View your wishlist
          </Link>
        </article>
      );
    const user = await identity();
    if (!user)
      return (
        <div className="page auth-page">
          {query.auth_error && <p role="alert">Your confirmation link could not be verified. Request a new link and open it in this browser.</p>}
          <AccountAuth />
        </div>
      );
    if (path[1] === "settings" || path[1] === "reset" || path.length === 1)
      return (
        <div className="page">
          <h1 className="page-title">Your FORME.</h1>
          <nav aria-label="Account navigation" className="account-navigation">
            <Link href="/account" className="link">Profile & security</Link>
            <Link href="/account/orders" className="link">Your orders</Link>
            <Link href="/wishlist" className="link">Wishlist</Link>
            <Link href="/admin" className="link">Admin control center</Link>
            <AccountSignOut />
          </nav>
          <div className="account-profile"><AccountAuth signedIn email={user.email} reset={path[1] === "reset"} /></div>
        </div>
      );
    if (path[1] === "orders") {
      const orders = process.env.DATABASE_URL
        ? await database().order.findMany({
            where: { userId: user.userId },
            orderBy: { createdAt: "desc" },
          })
        : [];
      return (
        <div className="page">
          <h1 className="page-title">Your orders.</h1>
          {orders.length ? (
            orders.map((o) => (
              <p key={o.id}>
                <Link className="link" href={o.provider==='paypal-me'?`/orders/${o.id}`:`/track-order?id=${o.id}`}>
                  {o.id} · {o.paymentStatus} · {money(o.total || o.subtotal)}
                </Link>
              </p>
            ))
          ) : (
            <p>No orders yet.</p>
          )}
        </div>
      );
    }
    return (
      <article className="prose">
        <h1>Address book.</h1>
        <p>
          Shipping addresses are collected securely during checkout. Saved
          address management has not been enabled.
        </p>
      </article>
    );
  }
  if (root === "track-order" || root === "order-confirmation") {
    const user = await identity();
    const order =
      user && process.env.DATABASE_URL
        ? await database().order.findFirst({
            where: {
              userId: user.userId,
              ...(query.id
                ? { id: query.id }
                : query.session_id
                  ? { sessionId: query.session_id }
                  : { id: "none" }),
            },
            include: { events: { orderBy: { createdAt: "asc" } }, items: true },
          })
        : null;
    return (
      <article className="prose">
        <h1>
          {root === "track-order" ? "Your order, in view." : "Order status."}
        </h1>
        {order ? (
          <>
            <p>Order {order.id}</p>
            <p>Payment: {order.paymentStatus.toLowerCase()}</p>
            <p>{money(order.total ?? order.subtotal)}</p>
            <ol className="tracking">
              {order.events.map((e) => (
                <li key={e.id}>
                  {e.status.replaceAll("_", " ")} ·{" "}
                  {e.createdAt.toLocaleDateString("en-US", {
                    timeZone: "America/Los_Angeles",
                  })}
                  {e.reference && ` · ${e.reference}`}
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <p>
              Sign in to view an order linked to your account. A payment is
              confirmed only after verification. Guest order lookup has not been
              enabled yet.
            </p>
            <Link className="button" href="/account">
              Open your account
            </Link>
          </>
        )}
      </article>
    );
  }
  notFound();
}
