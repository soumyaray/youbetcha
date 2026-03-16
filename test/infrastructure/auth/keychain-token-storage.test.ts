import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { secrets } from "bun";
import { KeychainTokenStorage } from "../../../src/infrastructure/auth/keychain-token-storage.ts";
import type { OAuthTokens } from "../../../src/infrastructure/auth/token-storage.ts";

const SERVICE = "youbetcha-test";

const sampleTokens: OAuthTokens = {
  accessToken: "ya29.test-access",
  refreshToken: "1//test-refresh",
  expiresAt: new Date("2026-04-01T00:00:00Z"),
};

async function cleanup() {
  await secrets.delete({ service: SERVICE, name: "access-token" });
  await secrets.delete({ service: SERVICE, name: "refresh-token" });
  await secrets.delete({ service: SERVICE, name: "expires-at" });
}

describe("KeychainTokenStorage", () => {
  beforeEach(cleanup);
  afterEach(cleanup);

  it("returns null when no tokens are stored", async () => {
    const storage = new KeychainTokenStorage(SERVICE);
    expect(await storage.load()).toBeNull();
  });

  it("stores and retrieves tokens from keychain", async () => {
    const storage = new KeychainTokenStorage(SERVICE);
    await storage.save(sampleTokens);
    const loaded = await storage.load();

    expect(loaded?.accessToken).toBe("ya29.test-access");
    expect(loaded?.refreshToken).toBe("1//test-refresh");
    expect(loaded?.expiresAt).toEqual(new Date("2026-04-01T00:00:00Z"));
  });

  it("clears stored tokens", async () => {
    const storage = new KeychainTokenStorage(SERVICE);
    await storage.save(sampleTokens);
    await storage.clear();

    expect(await storage.load()).toBeNull();
  });
});
