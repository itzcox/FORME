import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ administrator: vi.fn(), sameOrigin: vi.fn(), identity: vi.fn(), rateLimit: vi.fn(), save: vi.fn() }));
vi.mock("./security", () => ({ administrator: mocks.administrator, sameOrigin: mocks.sameOrigin, identity: mocks.identity }));
vi.mock("./requests", async original => ({ ...await original<typeof import("./requests")>(), rateLimit: mocks.rateLimit }));
vi.mock("./paypal-me", async original => ({ ...await original<typeof import("./paypal-me")>(), savePaypalSettings: mocks.save }));
import { PUT } from "@/app/api/admin/paypal-me/route";
import { POST as confirm } from "@/app/api/admin/paypal-me/[id]/confirm/route";
import { POST as checkout } from "@/app/api/paypal-me/route";
beforeEach(() => { vi.resetAllMocks(); mocks.sameOrigin.mockResolvedValue(true); });
const request = () => new Request("http://127.0.0.1:3000/api/admin/paypal-me", { method: "PUT", headers: { "Content-Type": "application/json" }, body: "{}" });
describe("PayPal.Me authorization", () => {
  it("rejects anonymous settings changes and confirmations", async () => {
    expect((await PUT(request())).status).toBe(403);
    expect((await confirm(request(), { params: Promise.resolve({ id: "other-order" }) })).status).toBe(403);
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it("requires recent first and second factors, rejecting malformed claims", async () => {
    for (const fva of [[0, 6], [6, 0], [-1, 0], [undefined, 0], [NaN, 0]]) {
      mocks.administrator.mockResolvedValue({ userId: "admin", sessionClaims: { fva } });
      expect((await PUT(request())).status).toBe(403);
    }
  });
  it("rejects cross-origin writes even for an administrator", async () => {
    mocks.administrator.mockResolvedValue({ userId: "admin", sessionClaims: { fva: [0, 0] } }); mocks.sameOrigin.mockResolvedValue(false);
    expect((await PUT(request())).status).toBe(403);
  });
  it("keeps checkout disabled without explicit server approval", async () => {
    vi.stubEnv("COMMERCE_ENABLED", "false"); vi.stubEnv("PAYPAL_ME_LIVE_APPROVED", "false");
    expect((await checkout(request())).status).toBe(503); vi.unstubAllEnvs();
  });
});
