import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ identity: vi.fn(), origin: vi.fn(), user: vi.fn(), limit: vi.fn(), challenge: vi.fn() }));
vi.mock("./security", () => ({ identity: mocks.identity, sameOrigin: mocks.origin }));
vi.mock("./requests", async original => ({ ...await original<typeof import("./requests")>(), rateLimit: mocks.limit }));
vi.mock("@clerk/nextjs/server", () => ({ clerkClient: async () => ({ users: { getUser: mocks.user } }), reverificationErrorResponse: mocks.challenge }));
import { POST } from "@/app/api/admin/verify/route";
beforeEach(() => {
  vi.resetAllMocks(); mocks.origin.mockResolvedValue(true);
  mocks.identity.mockResolvedValue({ userId: "admin", sessionClaims: { fva: [0, 0] } });
  mocks.user.mockResolvedValue({ publicMetadata: { role: "admin" }, twoFactorEnabled: true });
  mocks.challenge.mockReturnValue(Response.json({ needsVerification: true }, { status: 403 }));
});
const request = () => new Request("http://127.0.0.1:3000/api/admin/verify", { method: "POST" });
describe("administrator verification renewal", () => {
  it("rejects signed-out users and foreign origins", async () => {
    mocks.origin.mockResolvedValue(false); expect((await POST(request())).status).toBe(403);
    mocks.origin.mockResolvedValue(true); mocks.identity.mockResolvedValue(null); expect((await POST(request())).status).toBe(401);
    expect(mocks.user).not.toHaveBeenCalled();
  });
  it("does not challenge or promote a non-administrator", async () => {
    mocks.user.mockResolvedValue({ publicMetadata: {}, twoFactorEnabled: true });
    expect((await POST(request())).status).toBe(403); expect(mocks.challenge).not.toHaveBeenCalled();
  });
  it("requires MFA enrollment rather than accepting a downgraded factor", async () => {
    mocks.user.mockResolvedValue({ publicMetadata: { role: "admin" }, twoFactorEnabled: false });
    expect((await POST(request())).status).toBe(403); expect(mocks.challenge).not.toHaveBeenCalled();
  });
  it("challenges stale or missing factors using the official Clerk response", async () => {
    for (const fva of [[25, 25], [0, -1], [undefined, 0], [0, NaN]]) {
      mocks.identity.mockResolvedValue({ userId: "admin", sessionClaims: { fva } });
      expect((await POST(request())).status).toBe(403);
      expect(mocks.challenge).toHaveBeenLastCalledWith({ level: "multi_factor", afterMinutes: 5 });
    }
  });
  it("accepts only the administrator with recent first and second factors", async () => {
    expect((await POST(request())).status).toBe(200); expect(mocks.challenge).not.toHaveBeenCalled();
  });
});
