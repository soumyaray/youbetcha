import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { secrets } from "bun";
import { KeychainConfig } from "../../../src/infrastructure/auth/keychain-config.ts";

const SERVICE = "youbetcha-test-config";

async function cleanup() {
  await secrets.delete({ service: SERVICE, name: "client-id" });
  await secrets.delete({ service: SERVICE, name: "client-secret" });
}

describe("KeychainConfig", () => {
  beforeEach(cleanup);
  afterEach(cleanup);

  it("returns null when no config is stored", async () => {
    const config = new KeychainConfig(SERVICE);
    expect(await config.load()).toBeNull();
  });

  it("stores and retrieves client credentials", async () => {
    const config = new KeychainConfig(SERVICE);
    await config.save({
      clientId: "test-client-id",
      clientSecret: "test-client-secret",
    });

    const loaded = await config.load();
    expect(loaded?.clientId).toBe("test-client-id");
    expect(loaded?.clientSecret).toBe("test-client-secret");
  });

  it("clears stored credentials", async () => {
    const config = new KeychainConfig(SERVICE);
    await config.save({
      clientId: "test-client-id",
      clientSecret: "test-client-secret",
    });
    await config.clear();

    expect(await config.load()).toBeNull();
  });
});
