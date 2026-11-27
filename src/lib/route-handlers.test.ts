import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  administrator: vi.fn(),
  identity: vi.fn(),
  sameOrigin: vi.fn(),
  createSession: vi.fn(),
  constructEvent: vi.fn(),
  database: vi.fn(),
  tx: {
    $queryRaw: vi.fn(),
    shippingMethod: { findFirst: vi.fn() },
    paymentRecord: { upsert: vi.fn() },
    storeSetting: { findUnique: vi.fn() },
    outbox: { upsert: vi.fn() },
    reminder: { createMany: vi.fn() },
    productVariant: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
    order: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
    trackingEvent: { create: vi.fn() },
    auditLog: { create: vi.fn() },
    webhookEvent: { findUnique: vi.fn(), create: vi.fn() },
    newsletterSubscription: { upsert: vi.fn(), updateMany: vi.fn() },
  },
}));
vi.mock("@/lib/security", () => ({
  administrator: mocks.administrator,
  identity: mocks.identity,
  sameOrigin: mocks.sameOrigin,
}));
vi.mock("@/lib/db", () => ({ database: mocks.database }));
vi.mock("stripe", () => ({
  default: class {
    checkout = { sessions: { create: mocks.createSession } };
    webhooks = { constructEvent: mocks.constructEvent };
  },
}));
import { POST as checkout } from "@/app/api/checkout/route";
import { POST as webhook } from "@/app/api/webhooks/stripe/route";
import { PATCH as milestone } from "@/app/api/admin/orders/[id]/route";
import { POST as newsletter } from "@/app/api/newsletter/route";
import { POST as unsubscribe } from "@/app/api/newsletter/unsubscribe/route";
const request = (body: unknown) =>
  new Request("http://127.0.0.1:3000/api/test", {
    method: "POST",
    headers: { "Content-Type": "application/json", "idempotency-key":"d61b62dc-4036-4ac9-932d-24b2d23d4518", "x-checkout-token":"5e5cc647-174a-4e23-8724-ef66d7f8135e" },
    body: JSON.stringify(body),
  });
const checkoutRequest = (body: Record<string,unknown>) => request({shippingMethodId:"shipping-test",...body});
const line = { productId: "p1", size: "M", color: "Ink", quantity: 2 };
const order = {
  id: "o1",
  createdAt: new Date(),
  paymentStatus: "PENDING",
  currency: "usd",
  subtotal: 10000,
  reservationStatus: "HELD",
  discountAmount: 0,
  shippingAmount: 0,
  sessionId: "cs_test_audit",
  items: [
    {
      variantId: "v1",
      sku: "SKU",
      name: "Test piece",
      size: "M",
      color: "Ink",
      price: 5000,
      quantity: 2,
    },
  ],
  events: [] as { status: string }[],
};
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("COMMERCE_ENABLED", "true");
  vi.stubEnv("DATABASE_URL", "postgresql://test.invalid/audit");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_unit_only");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_unit_only");
  mocks.sameOrigin.mockResolvedValue(true);
  mocks.identity.mockResolvedValue(null);
  mocks.administrator.mockResolvedValue(null);
  mocks.database.mockReturnValue({
    ...mocks.tx,
    $transaction: async (fn: (tx: typeof mocks.tx) => unknown) => fn(mocks.tx),
  });
  mocks.tx.order.findUnique.mockImplementation(async ({where})=>where.requestKey?null:{...order});
  mocks.tx.order.findUniqueOrThrow.mockResolvedValue({...order});
  mocks.tx.$queryRaw.mockResolvedValue([{count:1}]);
  mocks.tx.shippingMethod.findFirst.mockResolvedValue({id:'shipping-test',active:true,country:'US',name:'Test delivery',amount:0,minDays:2,maxDays:5});
  mocks.tx.order.updateMany.mockResolvedValue({ count: 1 });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
describe("checkout handler with mocked services (not database or payment integration tests)", () => {
  it("rejects foreign origins before calling services", async () => {
    mocks.sameOrigin.mockResolvedValue(false);
    expect((await checkout(checkoutRequest({ items: [line] }))).status).toBe(403);
    expect(mocks.database).not.toHaveBeenCalled();
  });
  it("fails closed when commerce is disabled", async () => {
    vi.stubEnv("COMMERCE_ENABLED", "false");
    expect((await checkout(checkoutRequest({ items: [line] }))).status).toBe(503);
    expect(mocks.createSession).not.toHaveBeenCalled();
  });
  it("rejects customer supplied prices", async () => {
    expect((await checkout(checkoutRequest({ items: [line], price: 1 }))).status).toBe(
      400,
    );
  });
  it("rejects duplicate quantities over the limit", async () => {
    expect(
      (
        await checkout(
          checkoutRequest({ items: [{ ...line, quantity: 8 }, line, line] }),
        )
      ).status,
    ).toBe(409);
    expect(mocks.createSession).not.toHaveBeenCalled();
  });
  it("uses the database price and stock predicate for a valid selection", async () => {
    mocks.tx.productVariant.findUnique.mockResolvedValue({
      id: "v1",
      sku: "SKU",
      size: "M",
      color: "Ink",
      product: { published: true, mediaVerified:true, price: 15000, name: "Test piece" },
    });
    mocks.tx.productVariant.updateMany.mockResolvedValue({ count: 1 });
    mocks.tx.order.create.mockResolvedValue({...order,sessionId:null});
    mocks.createSession.mockResolvedValue({
      id: "cs_test_audit",
      url: "https://checkout.stripe.com/test",
    });
    expect((await checkout(checkoutRequest({ items: [line] }))).status).toBe(200);
    expect(mocks.tx.productVariant.updateMany).toHaveBeenCalledWith({
      where: { id: "v1", stock: { gte: 2 } },
      data: { stock: { decrement: 2 } },
    });
    expect(
      mocks.createSession.mock.calls[0][0].line_items[0].price_data.unit_amount,
    ).toBe(15000);
    expect(mocks.createSession.mock.calls[0][1].idempotencyKey).toBe(
      "checkout-o1",
    );
  });
  it("does not charge a GBP catalog price as USD", async () => {
    mocks.tx.productVariant.findUnique.mockResolvedValue({id:'v1',sku:'SKU',size:'M',color:'Ink',product:{published:true,mediaVerified:true,price:15000,currency:'GBP',name:'Test piece'}});
    expect((await checkout(checkoutRequest({items:[line]}))).status).toBe(409);
    expect(mocks.tx.productVariant.updateMany).not.toHaveBeenCalled();
    expect(mocks.createSession).not.toHaveBeenCalled();
  });
  it("does not start payment when stock is insufficient", async () => {
    mocks.tx.productVariant.findUnique.mockResolvedValue({
      id: "v1",
      product: { published: true, mediaVerified:true, price: 15000 },
    });
    mocks.tx.productVariant.updateMany.mockResolvedValue({ count: 0 });
    expect((await checkout(checkoutRequest({ items: [line] }))).status).toBe(409);
    expect(mocks.createSession).not.toHaveBeenCalled();
  });
});
describe("manual fulfilment handler with mocked persistence", () => {
  const call = (status: string, reference?: string) =>
    milestone(request({ status, reference }), {
      params: Promise.resolve({ id: "o1" }),
    });
  it("rejects anonymous users", async () => {
    expect((await call("PROCESSING")).status).toBe(403);
  });
  it("rejects unpaid orders", async () => {
    mocks.administrator.mockResolvedValue({ userId: "staff" });
    expect((await call("PROCESSING")).status).toBe(409);
  });
  it("rejects skipped milestones and empty delivery evidence", async () => {
    mocks.administrator.mockResolvedValue({ userId: "staff" });
    mocks.tx.order.findUnique.mockResolvedValue({
      ...order,
      paymentStatus: "PAID",
      events: [{ status: "SHIPPED" }],
    });
    expect((await call("DELIVERED", "proof")).status).toBe(409);
    expect((await call("OUT_FOR_DELIVERY", "   ")).status).toBe(409);
    expect(mocks.tx.trackingEvent.create).not.toHaveBeenCalled();
  });
  it("records shipment evidence, actor and in-transit status together", async () => {
    mocks.administrator.mockResolvedValue({ userId: "staff" });
    mocks.tx.order.findUnique.mockResolvedValue({
      ...order,
      paymentStatus: "PAID",
      events: [{ status: "PACKED" }],
    });
    expect((await call("SHIPPED", " TRACK-123 ")).status).toBe(200);
    expect(mocks.tx.trackingEvent.create).toHaveBeenCalledWith({
      data: {
        orderId: "o1",
        status: "SHIPPED",
        reference: "TRACK-123",
        actorId: "staff",
      },
    });
    expect(mocks.tx.order.update).toHaveBeenCalledWith({
      where: { id: "o1" },
      data: { fulfilmentStatus: "SHIPPED", deliveryStatus: "IN_TRANSIT" },
    });
    expect(mocks.tx.auditLog.create).toHaveBeenCalledOnce();
  });
  it("requires proof of delivery before recording delivery", async () => {
    mocks.administrator.mockResolvedValue({ userId: "staff" });
    mocks.tx.order.findUnique.mockResolvedValue({
      ...order,
      paymentStatus: "PAID",
      events: [{ status: "OUT_FOR_DELIVERY" }],
    });
    expect((await call("DELIVERED")).status).toBe(409);
    expect(
      (await call("DELIVERED", "Signed recipient confirmation")).status,
    ).toBe(200);
  });
});
describe("Stripe webhook handler with mocked signature verifier and persistence", () => {
  const event = (type = "checkout.session.completed", data = {}) =>
    mocks.constructEvent.mockReturnValue({
      id: "evt_test",
      type,
      data: {
        object: {
          id: "cs_test_audit",
          metadata: { orderId: "o1" },
          client_reference_id: "o1",
          payment_status: "paid",
          currency: "usd",
          amount_subtotal: 10000,
          amount_total: 10800,
          total_details:{amount_discount:0,amount_shipping:0,amount_tax:800},
          customer_details:{email:"test@example.invalid",address:{line1:"TEST ADDRESS"}},
          collected_information:{shipping_details:{name:"TEST CUSTOMER",address:{line1:"TEST ADDRESS"}}},
          ...data,
        },
      },
    });
  it("rejects invalid signatures", async () => {
    mocks.constructEvent.mockImplementation(() => {
      throw new Error("invalid");
    });
    expect((await webhook(request({}))).status).toBe(400);
    expect(mocks.database).not.toHaveBeenCalled();
  });
  it("ignores a duplicate event without mutating stock or payment", async () => {
    event();
    mocks.tx.webhookEvent.findUnique.mockResolvedValue({ id: "evt_test" });
    expect((await webhook(request({}))).status).toBe(200);
    expect(mocks.tx.order.update).not.toHaveBeenCalled();
  });
  it("rejects mismatched amounts and checkout session references", async () => {
    event(undefined, { amount_subtotal: 1 });
    expect((await webhook(request({}))).status).toBe(500);
    expect(mocks.tx.order.update).not.toHaveBeenCalled();
    event(undefined, { id: "cs_wrong" });
    expect((await webhook(request({}))).status).toBe(500);
  });
  it("records payment but creates no delivery event", async () => {
    event();
    expect((await webhook(request({}))).status).toBe(200);
    const data = mocks.tx.order.update.mock.calls[0][0].data;
    expect(data.paymentStatus).toBe("PAID");
    expect(data.events.create.status).toBe("PAYMENT_CONFIRMED");
    expect(data.deliveryStatus).toBeUndefined();
  });
  it("restores a pending reservation on expiration", async () => {
    event("checkout.session.expired");
    expect((await webhook(request({}))).status).toBe(200);
    expect(mocks.tx.productVariant.update).toHaveBeenCalledWith({
      where: { id: "v1" },
      data: { stock: { increment: 2 } },
    });
  });
});
describe("newsletter service errors", () => {
  it("returns a usable error when storage is unavailable", async () => {
    mocks.tx.newsletterSubscription.upsert.mockRejectedValue(
      new Error("offline"),
    );
    const r = await newsletter(
      request({ email: "audit@example.com", consent: true }),
    );
    expect(r.status).toBe(503);
    expect((await r.json()).message).toContain("try again");
  });
  it("handles malformed unsubscribe requests", async () => {
    expect((await unsubscribe(request({}))).status).toBe(400);
  });
  it("handles unsubscribe storage failure", async () => {
    mocks.tx.newsletterSubscription.updateMany.mockRejectedValue(
      new Error("offline"),
    );
    const body = new URLSearchParams({
      token: "12345678-1234-1234-1234-123456789abc",
    });
    expect(
      (
        await unsubscribe(
          new Request("http://localhost/api/test", { method: "POST", body }),
        )
      ).status,
    ).toBe(503);
  });
});
