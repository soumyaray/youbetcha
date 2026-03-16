import { describe, expect, it } from "bun:test";
import { InMemoryTokenStorage } from "../../../src/infrastructure/auth/in-memory-token-storage.ts";
import type { OAuthTokens } from "../../../src/infrastructure/auth/token-storage.ts";

const sampleTokens: OAuthTokens = {
  accessToken: "ya29.abc123",
  refreshToken: "1//def456",
  expiresAt: new Date("2026-04-01T00:00:00Z"),
};

describe("TokenStorage (in-memory)", () => {
  it("returns null when no tokens are stored", async () => {
    const storage = new InMemoryTokenStorage();
    expect(await storage.load()).toBeNull();
  });

  it("stores and retrieves tokens", async () => {
    const storage = new InMemoryTokenStorage();
    await storage.save(sampleTokens);
    const loaded = await storage.load();

    expect(loaded?.accessToken).toBe("ya29.abc123");
    expect(loaded?.refreshToken).toBe("1//def456");
    expect(loaded?.expiresAt).toEqual(new Date("2026-04-01T00:00:00Z"));
  });

  it("clears stored tokens", async () => {
    const storage = new InMemoryTokenStorage();
    await storage.save(sampleTokens);
    await storage.clear();

    expect(await storage.load()).toBeNull();
  });
});
