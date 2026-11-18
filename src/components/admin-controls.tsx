"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { transitions, requiresEvidence } from "@/lib/commerce";
export function ProductTaxCode({id, code}:{id:string;code:string|null}) {
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false); const router=useRouter();
  return <details><summary>Tax classification</summary><form onSubmit={async e=>{
    e.preventDefault();setBusy(true);setMessage('');
    try {const value=String(new FormData(e.currentTarget).get('taxCode')||'');const r=await fetch('/api/admin/products',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,data:{taxCode:value||null}})});const result=await r.json();if(!r.ok)throw new Error(result.error);setMessage('Saved.');router.refresh();}
    catch(error){setMessage(error instanceof Error?error.message:'Unable to save.');}finally{setBusy(false);}
  }}><label className="field">Verified Stripe Tax code<input className="input" name="taxCode" defaultValue={code||''} pattern="txcd_[0-9]{8}" placeholder="txcd_…"/></label><button className="link" disabled={busy}>Save tax code</button><p role="status">{message}</p></form></details>;
}
export function AdminForm({
  kind,
  productId,
}: {
  kind: "product" | "inventory";
  productId?: string;
}) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage("");
        const form = new FormData(e.currentTarget);
        const data = Object.fromEntries(form);
        const body =
          kind === "product"
            ? {
                ...data,
                price: Math.round(Number(data.price) * 100),
                published: false,
                taxCode: String(data.taxCode || '') || null,
                images: String(data.images)
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean),
              }
            : {
                ...data,
                productId: productId || data.productId,
                stock: Number(data.stock),
              };
        try {
          const r = await fetch(
            `/api/admin/${kind === "product" ? "products" : "inventory"}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            },
          );
          const result = await r.json();
          setMessage(r.ok ? "Saved." : result.error);
          if (r.ok) router.refresh();
        } catch {
          setMessage("Unable to connect. Please retry.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 style={{ fontSize: 32, margin: "32px 0 24px" }}>
        {kind === "product" ? "Add a product" : "Set variant inventory"}
      </h2>
      {kind === "product" ? (
        <>
          <label className="field">
            Product name
            <input name="name" required />
          </label>
          <label className="field">
            URL slug
            <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" />
          </label>
          <label className="field">
            Description
            <textarea name="description" required minLength={10} />
          </label>
          <label className="field">
            Department
            <select name="department" className="input">
              <option>Women</option>
              <option>Men</option>
              <option>Accessories</option>
            </select>
          </label>
          <label className="field">
            Category
            <input name="category" required />
          </label>
          <label className="field">
            Material
            <input name="material" required />
          </label>
          <label className="field">
            Price in USD
            <input name="price" type="number" step="0.01" min="0.01" required />
          </label>
          <label className="field">
            HTTPS image URLs, one per line
            <textarea name="images" required />
          </label>
          <label className="field">Verified Stripe Tax code (optional until checkout)<input name="taxCode" placeholder="txcd_…" pattern="txcd_[0-9]{8}"/></label>
          <p className="small muted">
            New products are saved as drafts. Add verified variant stock before
            publishing.
          </p>
        </>
      ) : (
        <>
          {!productId && (
            <label className="field">
              Product ID
              <input name="productId" required />
            </label>
          )}
          <label className="field">
            SKU
            <input name="sku" required />
          </label>
          <label className="field">
            Size
            <input name="size" required />
          </label>
          <label className="field">
            Color
            <input name="color" required />
          </label>
          <label className="field">
            Available stock
            <input name="stock" type="number" min="0" max="1000000" required />
          </label>
        </>
      )}
      <button className="button" disabled={busy}>
        {busy ? "Saving…" : "Save changes"}
      </button>
      <p role="status" className="small" style={{ marginTop: 16 }}>
        {message}
      </p>
    </form>
  );
}
export function PublishButton({
  id,
  published,
}: {
  id: string;
  published: boolean;
}) {
  const [message, setMessage] = useState("");
  const router = useRouter();
  return (
    <>
      <button
        className="link"
        onClick={async () => {
          try {
            const r = await fetch("/api/admin/products", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id, data: { published: !published } }),
            });
            setMessage(r.ok ? "Saved" : "Unable to update");
            if (r.ok) router.refresh();
          } catch {
            setMessage("Unable to connect");
          }
        }}
      >
        {published ? "Archive" : "Publish"}
      </button>
      <span role="status">{message}</span>
    </>
  );
}
export function OrderControls({ id, status }: { id: string; status: string }) {
  const [next, setNext] = useState(transitions[status]?.[0] || ""),
    [reference, setReference] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  if (!next) return null;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const r = await fetch(`/api/admin/orders/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: next, reference }),
          });
          const result = await r.json();
          setMessage(r.ok ? "Milestone recorded" : result.error);
          if (r.ok) router.refresh();
        } catch {
          setMessage("Unable to connect");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="field">
        Verified next milestone
        <select
          className="input"
          value={next}
          onChange={(e) => setNext(e.target.value)}
        >
          {(transitions[status] || []).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="field">
        Shipping reference or evidence
        <input
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          required={requiresEvidence(next)}
        />
      </label>
      <button className="button" disabled={busy}>
        Record verified milestone
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
