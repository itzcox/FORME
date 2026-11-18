import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { parse } from "dotenv";
Object.assign(process.env, parse(readFileSync(".local/test.env")));
if (!process.env.DATABASE_URL?.includes("@127.0.0.1:55432/forme_test")) throw new Error("This script requires the isolated test database.");
const { database } = await import("../src/lib/db");
const { hash } = await import("../src/lib/reservations");
const { savePaypalSettings, createPaypalQuote, createPaypalOrder, confirmPaypalPayment, requestPaypalCancellation } = await import("../src/lib/paypal-me");
const { invoicePdf, deliverInvoice } = await import("../src/lib/invoices");
const {setInventory}=await import('../src/lib/inventory');
const db = database(), run = `paypal-test-${randomUUID()}`;
const results: { name: string; passed: boolean; error?: string }[] = [];
async function check(name: string, work: () => Promise<void>) { try { await work(); results.push({ name, passed: true }); console.log(`PASS ${name}`); } catch (e) { results.push({ name, passed: false, error: e instanceof Error ? e.message : "Unknown" }); console.error(`FAIL ${name}: ${e instanceof Error ? e.message : "Unknown"}`); } }
const original = await db.storeSetting.findMany({ where: { key: { in: ["paypal-me", "business"] } } });
const settings = { url: "https://paypal.me/FixtureOnly", currency: "USD" as const, enabled: true, commercialEligible: true, eligibilityEvidence: "ISOLATED TEST FIXTURE, not a verified real merchant", taxMode: "not_required" as const, taxEvidence: "ISOLATED TEST FIXTURE, not a real tax determination", noTaxStates: ["OR"] };
const owner = hash(run), product = await db.product.create({ data: { slug: run, name: "TEST FIXTURE bag", description: "Isolated test inventory", category: "Handbags", department: "Women", material: "Test", price: 12550, images: ["/media/user-bags/bag-01.jpg"], published: true, mediaVerified: true, variants: { create: { sku: run, color: "Pink", size: "One size", stock: 100 } } }, include: { variants: true } });
const shipping = await db.shippingMethod.create({ data: { name: run, amount: 525, country: "US", minDays: 2, maxDays: 5, active: true } });
const input = { items: [{ productId: product.id, color: "Pink", size: "One size", quantity: 1 }], shippingMethodId: shipping.id, customer: { name: "TEST CUSTOMER Élodie", email: "invoice@example.invalid", address: { line1: "TEST ADDRESS", line2: "", city: "Portland", state: "OR", postal_code: "97201", country: "US" as const } } };
let order: Awaited<ReturnType<typeof createPaypalOrder>>;
try {
  await db.storeSetting.upsert({ where: { key: "business" }, create: { key: "business", value: { legalName: "FORME TEST FIXTURE", name: "FORME", address: "TEST ADDRESS", country: "US", supportEmail: "support@example.invalid", verified: true } }, update: { value: { legalName: "FORME TEST FIXTURE", address: "TEST ADDRESS", country: "US", supportEmail: "support@example.invalid", verified: true } } });
  await check("settings persist with an attributable audit record", async () => {
    await savePaypalSettings(settings, run); await db.$disconnect();
    assert.equal((await db.storeSetting.findUniqueOrThrow({ where: { key: "paypal-me" } })).value && (await db.auditLog.count({ where: { actorId: run, action: "PAYPAL_ME_SETTINGS_CHANGED" } })), 1);
  });
  await check("server calculates cents, quantities and shipping without trusting totals", async () => {
    const quote = await createPaypalQuote({ ...input, items: [{ ...input.items[0], quantity: 2 }] }, owner);
    assert.equal(quote.subtotal, 25100); assert.equal(quote.shippingAmount, 525); assert.equal(quote.taxAmount, 0); assert.equal(quote.total, 25625);
    await assert.rejects(() => createPaypalQuote({ ...input, total: 1 } as any, owner));
    await assert.rejects(() => createPaypalQuote({ ...input, items: [] }, owner));
    await assert.rejects(() => createPaypalQuote({ ...input, customer: { ...input.customer, address: { ...input.customer.address, state: "CA" } } }, owner));
  });
  await check("same quote with concurrent request keys creates one pending order and stock hold", async () => {
    const quote = await createPaypalQuote(input, owner), stock = (await db.productVariant.findUniqueOrThrow({ where: { id: product.variants[0].id } })).stock;
    const orders = await Promise.all(Array.from({ length: 4 }, () => createPaypalOrder({ quoteId: quote.quoteId, requestKey: randomUUID(), ownerHash: owner })));
    assert.equal(new Set(orders.map(o => o.id)).size, 1); order = orders[0];
    assert.equal(order.paymentStatus, "PAYMENT_PENDING"); assert.equal(order.checkoutUrl, "https://paypal.me/FixtureOnly/130.75USD");
    assert.equal((await db.productVariant.findUniqueOrThrow({ where: { id: product.variants[0].id } })).stock, stock - 1);
    assert.equal(order.deliveryStatus, "AWAITING_DISPATCH"); assert.equal(order.fulfilmentStatus, "UNFULFILLED");
  });
  await check("quote ownership and idempotency key binding reject other selections", async () => {
    const quote = await createPaypalQuote(input, owner);
    await assert.rejects(() => createPaypalOrder({ quoteId: quote.quoteId, requestKey: randomUUID(), ownerHash: hash("other") }));
    await assert.rejects(() => createPaypalOrder({ quoteId: quote.quoteId, requestKey: order.requestKey!, ownerHash: owner }));
  });
  await check("admin stock resets cannot overwrite a PayPal pending reservation",async()=>{
    const before=(await db.productVariant.findUniqueOrThrow({where:{id:product.variants[0].id}})).stock;
    await assert.rejects(()=>setInventory({productId:product.id,size:'One size',color:'Pink',sku:product.variants[0].sku,stock:500},run,db));
    assert.equal((await db.productVariant.findUniqueOrThrow({where:{id:product.variants[0].id}})).stock,before);
  });
  await check("independent simultaneous orders cannot oversell the final unit", async () => {
    const quotes = await Promise.all([createPaypalQuote(input, owner), createPaypalQuote(input, owner), createPaypalQuote(input, owner)]);
    const stock = (await db.productVariant.findUniqueOrThrow({where:{id:product.variants[0].id}})).stock;
    await db.productVariant.update({where:{id:product.variants[0].id},data:{stock:1}});
    const attempts = await Promise.allSettled(quotes.map(quote => createPaypalOrder({quoteId:quote.quoteId,requestKey:randomUUID(),ownerHash:owner})));
    assert.equal(attempts.filter(result=>result.status==='fulfilled').length,1);
    assert.equal((await db.productVariant.findUniqueOrThrow({where:{id:product.variants[0].id}})).stock,0);
    await db.productVariant.update({where:{id:product.variants[0].id},data:{stock:stock-1}});
  });
  await check("stale prices and expired quotes cannot create payable orders", async () => {
    const quote = await createPaypalQuote(input, owner);
    await db.product.update({ where: { id: product.id }, data: { price: 15000 } });
    await assert.rejects(() => createPaypalOrder({ quoteId: quote.quoteId, requestKey: randomUUID(), ownerHash: owner }));
    await db.product.update({ where: { id: product.id }, data: { price: 12550 } });
    await db.checkoutQuote.update({ where: { id: quote.quoteId }, data: { expiresAt: new Date(0) } });
    await assert.rejects(() => createPaypalOrder({ quoteId: quote.quoteId, requestKey: randomUUID(), ownerHash: owner }));
  });
  await check("merchant changes affect new orders and preserve original payable links", async () => {
    const oldQuote = await createPaypalQuote(input, owner);
    await savePaypalSettings({ ...settings, url: "https://paypal.me/OtherFixture" }, run);
    await assert.rejects(() => createPaypalOrder({ quoteId: oldQuote.quoteId, requestKey: randomUUID(), ownerHash: owner }));
    const saved = await createPaypalOrder({ quoteId: (await db.checkoutQuote.findFirstOrThrow({ where: { orderId: order.id } })).id, requestKey: order.requestKey!, ownerHash: owner });
    assert.equal(saved.checkoutUrl, "https://paypal.me/FixtureOnly/130.75USD");
    const newer = await createPaypalOrder({ quoteId: (await createPaypalQuote(input, owner)).quoteId, requestKey: randomUUID(), ownerHash: owner });
    assert.equal(newer.checkoutUrl, "https://paypal.me/OtherFixture/130.75USD");
    await savePaypalSettings(settings, run);
  });
  await check("cancellation requests do not claim payment or release a still-payable stock hold", async () => {
    const stock = (await db.productVariant.findUniqueOrThrow({ where: { id: product.variants[0].id } })).stock;
    await requestPaypalCancellation(order.id, run); await requestPaypalCancellation(order.id, run);
    const saved = await db.order.findUniqueOrThrow({ where: { id: order.id } });
    assert.equal(saved.paymentStatus, "PAYMENT_PENDING"); assert.equal(saved.reservationStatus, "HELD"); assert.equal(saved.checkoutState, "CANCEL_REQUESTED");
    assert.equal((await db.productVariant.findUniqueOrThrow({ where: { id: product.variants[0].id } })).stock, stock);
    assert.equal(await db.auditLog.count({ where: { entityId: order.id, action: "PAYPAL_PAYMENT_CANCELLATION_REQUESTED" } }), 1);
  });
  await check("unpaid orders cannot generate paid invoices", async () => { await assert.rejects(() => invoicePdf(order.id)); });
  const payment = { reference: randomUUID().replaceAll("-", "").slice(0, 17).toUpperCase(), amount: 13075, currency: "USD" as const, merchantUrl: settings.url, evidence: "TEST FIXTURE verification evidence only, no actual PayPal payment", verified: true as const };
  await check("reconciliation rejects wrong amounts, merchants and missing verification", async () => {
    await assert.rejects(() => confirmPaypalPayment(order.id, { ...payment, amount: 1 }, run));
    await assert.rejects(() => confirmPaypalPayment(order.id, { ...payment, merchantUrl: "https://paypal.me/OtherFixture" }, run));
    await assert.rejects(() => confirmPaypalPayment(order.id, { ...payment, verified: false } as any, run));
    assert.equal((await db.order.findUniqueOrThrow({ where: { id: order.id } })).paymentStatus, "PAYMENT_PENDING");
  });
  await check("duplicate confirmations record one payment, invoice, email job and evidence event", async () => {
    await Promise.all(Array.from({ length: 4 }, () => confirmPaypalPayment(order.id, payment, run)));
    const saved = await db.order.findUniqueOrThrow({ where: { id: order.id }, include: { payments: true, events: true } });
    assert.equal(saved.paymentStatus, "PAID"); assert.equal(saved.reservationStatus, "CONSUMED"); assert.equal(saved.payments.length, 1); assert.equal(saved.events.length, 1);
    assert.equal(saved.deliveryStatus, "AWAITING_DISPATCH"); assert.equal(saved.fulfilmentStatus, "UNFULFILLED");
    assert.equal(await db.outbox.count({ where: { key: `invoice:${order.id}` } }), 1); assert.ok(saved.invoiceData);
  });
  await check("one transaction cannot pay two orders or be replaced on an already-paid order", async () => {
    const other = await createPaypalOrder({ quoteId: (await createPaypalQuote(input, owner)).quoteId, requestKey: randomUUID(), ownerHash: owner });
    await assert.rejects(() => confirmPaypalPayment(other.id, payment, run));
    await assert.rejects(() => confirmPaypalPayment(order.id, { ...payment, reference: "OTHERTRANSACTION001" }, run));
  });
  await check("verified invoice PDF is generated from immutable payment and merchant snapshots", async () => {
    await db.storeSetting.update({ where: { key: "business" }, data: { value: { legalName: "CHANGED AFTER PAYMENT" } } });
    const invoice = await invoicePdf(order.id); assert.equal(Buffer.from(invoice.bytes).subarray(0, 5).toString(), "%PDF-");
    mkdirSync("shots", { recursive: true }); writeFileSync("shots/paypal-me-invoice-test.pdf", invoice.bytes);
    assert.equal((await db.order.findUniqueOrThrow({ where: { id: order.id } })).invoiceData && ((await db.order.findUniqueOrThrow({ where: { id: order.id } })).invoiceData as any).merchant.legalName, "FORME TEST FIXTURE");
  });
  await check("email requires configuration and concurrent workers submit one PDF using idempotency", async () => {
    const previousKey = process.env.RESEND_API_KEY, previousFrom = process.env.EMAIL_FROM;
    delete process.env.RESEND_API_KEY; assert.equal(await deliverInvoice(order.id), "QUEUED_CONFIGURATION_REQUIRED");
    process.env.RESEND_API_KEY = "fixture-no-network"; process.env.EMAIL_FROM = "invoice@example.invalid"; let calls = 0;
    const transport = (async (_url: string, init: RequestInit) => { calls++; const body = JSON.parse(String(init.body)); assert.ok(body.attachments[0].content); assert.equal((init.headers as Record<string, string>)["Idempotency-Key"], `forme-invoice-${order.id}`); return Response.json({ id: "fixture-message-no-email-sent" }); }) as typeof fetch;
    try { await Promise.all([deliverInvoice(order.id, db, transport), deliverInvoice(order.id, db, transport)]); assert.equal(calls, 1); assert.equal((await db.outbox.findUniqueOrThrow({ where: { key: `invoice:${order.id}` } })).status, "SENT"); }
    finally { if (previousKey) process.env.RESEND_API_KEY = previousKey; else delete process.env.RESEND_API_KEY; if (previousFrom) process.env.EMAIL_FROM = previousFrom; else delete process.env.EMAIL_FROM; }
  });
  await check("email failures stay queued and retry with the same provider idempotency key", async () => {
    const oldKey=process.env.RESEND_API_KEY,oldFrom=process.env.EMAIL_FROM;
    process.env.RESEND_API_KEY='fixture-no-network';process.env.EMAIL_FROM='invoice@example.invalid';
    const keys:string[]=[];let calls=0;
    const transport=(async(_url:string,init:RequestInit)=>{keys.push((init.headers as Record<string,string>)['Idempotency-Key']);return calls++===0?new Response('',{status:503}):Response.json({id:'fixture-retry-no-email-sent'});}) as typeof fetch;
    try {
      await db.outbox.update({where:{key:`invoice:${order.id}`},data:{status:'PENDING',dueAt:new Date(0),attempts:0}});
      assert.equal(await deliverInvoice(order.id,db,transport),'QUEUED_RETRY');
      assert.equal((await db.outbox.findUniqueOrThrow({where:{key:`invoice:${order.id}`}})).status,'PENDING');
      await db.outbox.update({where:{key:`invoice:${order.id}`},data:{dueAt:new Date(0)}});
      assert.equal(await deliverInvoice(order.id,db,transport),'SENT');
      assert.deepEqual(keys,[`forme-invoice-${order.id}`,`forme-invoice-${order.id}`]);
    } finally {if(oldKey)process.env.RESEND_API_KEY=oldKey;else delete process.env.RESEND_API_KEY;if(oldFrom)process.env.EMAIL_FROM=oldFrom;else delete process.env.EMAIL_FROM;}
  });
} finally {
  for (const key of ["paypal-me", "business"]) { const row = original.find(r => r.key === key); if (row) await db.storeSetting.upsert({ where: { key }, create: { key, value: row.value! }, update: { value: row.value! } }); else await db.storeSetting.deleteMany({ where: { key } }); }
  const orders = await db.order.findMany({ where: { items: { some: { productId: product.id } } }, select: { id: true } }); const ids = orders.map(o => o.id);
  await db.outbox.deleteMany({ where: { key: { in: ids.map(id => `invoice:${id}`) } } }); await db.reminder.deleteMany({ where: { orderId: { in: ids } } }); await db.paymentRecord.deleteMany({ where: { orderId: { in: ids } } }); await db.trackingEvent.deleteMany({ where: { orderId: { in: ids } } }); await db.orderItem.deleteMany({ where: { orderId: { in: ids } } }); await db.order.deleteMany({ where: { id: { in: ids } } });
  await db.checkoutQuote.deleteMany({ where: { ownerHash: owner } }); await db.productVariant.deleteMany({ where: { productId: product.id } }); await db.product.delete({ where: { id: product.id } }); await db.shippingMethod.delete({ where: { id: shipping.id } });
  await db.$disconnect();
}
mkdirSync("docs/repair", { recursive: true }); writeFileSync("docs/repair/paypal-me-database-tests.json", JSON.stringify({ at: new Date().toISOString(), database: "isolated local PostgreSQL", paypalNetwork: "not exercised", taxProvider: "documented no-tax fixture only", emailProvider: "mock transport only; no email sent", results }, null, 2));
if (results.some(r => !r.passed)) process.exitCode = 1;
