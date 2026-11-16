import Link from "next/link";
import { notFound } from "next/navigation";
import { administrator } from "@/lib/security";
import { database } from "@/lib/db";
import { money } from "@/lib/catalog";
import {
  AdminForm,
  PublishButton,
  OrderControls,
} from "@/components/admin-controls";
const navigation = [
  "overview",
  "products",
  "categories",
  "collections",
  "inventory",
  "orders",
  "payments",
  "customers",
  "discounts",
  "analytics",
  "content",
  "support",
  "settings",
];
export default async function Admin({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const parts = (await params).section || [],
    section = parts[0] || "overview",
    user = await administrator();
  if (
    !navigation.includes(section) ||
    parts.length > (section === "orders" ? 2 : 1)
  )
    notFound();
  let content: React.ReactNode;
  if (!user || !process.env.DATABASE_URL)
    content = (
      <>
        <div className="notice">
          Administration is protected. Configure secure sign-in and an
          administrator role to access business records.
        </div>
        <p>
          No customer, payment or revenue data is displayed in this preview.
        </p>
        <Link href="/account" className="link">
          Administrator sign-in
        </Link>
      </>
    );
  else {
    const db = database();
    if (section === "products" || section === "inventory") {
      const products = await db.product.findMany({
        include: { variants: true },
        orderBy: { createdAt: "desc" },
      });
      content = (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product / ID</th>
                  <th>Price</th>
                  <th>Variants</th>
                  <th>Visibility</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {p.name}
                      <br />
                      <small>{p.id}</small>
                    </td>
                    <td>{money(p.price)}</td>
                    <td>
                      {p.variants.map((v) => (
                        <div key={v.id}>
                          {v.sku} · {v.size}/{v.color} · {v.stock} available
                        </div>
                      ))}
                    </td>
                    <td>
                      <PublishButton id={p.id} published={p.published} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminForm kind={section === "products" ? "product" : "inventory"} />
        </>
      );
    } else if (section === "orders" && parts[1]) {
      const order = await db.order.findUnique({
        where: { id: parts[1] },
        include: { items: true, events: { orderBy: { createdAt: "asc" } } },
      });
      const last = order?.events.at(-1)?.status;
      content = order ? (
        <>
          <p className="notice">
            {order.id} · Payment: {order.paymentStatus} ·{" "}
            {money(order.total ?? order.subtotal)}
          </p>
          <p>{order.email}</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Piece</th>
                  <th>Variant</th>
                  <th>Quantity</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((x) => (
                  <tr key={x.id}>
                    <td>{x.name}</td>
                    <td>
                      {x.size} / {x.color}
                    </td>
                    <td>{x.quantity}</td>
                    <td>{money(x.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ol className="tracking">
            {order.events.map((e) => (
              <li key={e.id}>
                {e.status} · {e.createdAt.toISOString()} · {e.actorId}
                {e.reference && ` · ${e.reference}`}
              </li>
            ))}
          </ol>
          {order.paymentStatus === "PAID" && (
            <OrderControls
              key={last}
              id={order.id}
              status={
                last && last !== "PAYMENT_CONFIRMED" ? last : "UNFULFILLED"
              }
            />
          )}
        </>
      ) : (
        <p>Order not found.</p>
      );
    } else if (
      ["overview", "orders", "payments", "analytics", "customers"].includes(
        section,
      )
    ) {
      const orders = await db.order.findMany({
        include: { items: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      const paid = orders.filter((o) => o.paymentStatus === "PAID"),
        revenue = paid.reduce((sum, o) => sum + (o.total ?? o.subtotal), 0);
      content = (
        <>
          <p className="small muted">
            Metrics cover the latest 100 orders. No simulated records.
          </p>
          <div className="stats">
            <div className="stat">
              <p>Paid revenue</p>
              <strong>{money(revenue)}</strong>
            </div>
            <div className="stat">
              <p>Orders</p>
              <strong>{orders.length}</strong>
            </div>
            <div className="stat">
              <p>Average paid order</p>
              <strong>
                {money(paid.length ? Math.round(revenue / paid.length) : 0)}
              </strong>
            </div>
            <div className="stat">
              <p>Products sold</p>
              <strong>
                {paid.reduce(
                  (sum, o) => sum + o.items.reduce((n, x) => n + x.quantity, 0),
                  0,
                )}
              </strong>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Payment</th>
                  <th>Fulfilment</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/admin/orders/${o.id}`} className="link">
                        {o.id}
                      </Link>
                    </td>
                    <td>{o.email || "Pending checkout"}</td>
                    <td>{o.paymentStatus}</td>
                    <td>{o.fulfilmentStatus}</td>
                    <td>{money(o.total ?? o.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      );
    } else if (section === "categories") {
      const categories = await db.product.groupBy({
        by: ["department", "category"],
        _count: true,
      });
      content = (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Department</th>
                <th>Category</th>
                <th>Products</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.department + c.category}>
                  <td>{c.department}</td>
                  <td>{c.category}</td>
                  <td>{c._count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    } else
      content = (
        <div className="notice">
          This module is not implemented yet. See the delivery status for the
          remaining work.
        </div>
      );
  }
  return (
    <div className="admin-shell">
      <nav className="admin-nav" aria-label="Admin navigation">
        {navigation.map((n) => (
          <Link
            href={`/admin/${n}`}
            key={n}
            aria-current={n === section ? "page" : undefined}
          >
            {n[0].toUpperCase() + n.slice(1)}
          </Link>
        ))}
      </nav>
      <section className="admin-content">
        <h1>{section[0].toUpperCase() + section.slice(1)}</h1>
        <p className="muted small" style={{ margin: "12px 0 24px" }}>
          FORME. control center
        </p>
        {content}
      </section>
    </div>
  );
}
