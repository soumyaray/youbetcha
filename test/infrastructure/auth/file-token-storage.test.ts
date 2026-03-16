import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FileTokenStorage } from "../../../src/infrastructure/auth/file-token-storage.ts";
import type { OAuthTokens } from "../../../src/infrastructure/auth/token-storage.ts";

const sampleTokens: OAuthTokens = {
  accessToken: "ya29.test-access",
  refreshToken: "1//test-refresh",
  expiresAt: new Date("2026-04-01T00:00:00Z"),
};

describe("FileTokenStorage", () => {
  const testDir = join(tmpdir(), `youtube-batch-auth-test-${Date.now()}`);
  const tokenPath = join(testDir, "tokens.enc");
  const secret = "test-encryption-key-32-chars-ok!";

  beforeEach(() => {
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  it("returns null when token file does not exist", async () => {
    const storage = new FileTokenStorage(tokenPath, secret);
    expect(await storage.load()).toBeNull();
  });

  it("stores and retrieves tokens from encrypted file", async () => {
    const storage = new FileTokenStorage(tokenPath, secret);
    await storage.save(sampleTokens);
    const loaded = await storage.load();

    expect(loaded?.accessToken).toBe("ya29.test-access");
    expect(loaded?.refreshToken).toBe("1//test-refresh");
    expect(loaded?.expiresAt).toEqual(new Date("2026-04-01T00:00:00Z"));
  });

  it("file contents are not plaintext", async () => {
    const storage = new FileTokenStorage(tokenPath, secret);
    await storage.save(sampleTokens);
    const raw = await Bun.file(tokenPath).text();

    expect(raw).not.toContain("ya29.test-access");
    expect(raw).not.toContain("test-refresh");
  });

  it("clears stored tokens by deleting file", async () => {
    const storage = new FileTokenStorage(tokenPath, secret);
    await storage.save(sampleTokens);
    await storage.clear();

    expect(await storage.load()).toBeNull();
  });

  it("returns null when token file was encrypted with a different secret", async () => {
    const storage1 = new FileTokenStorage(tokenPath, "original-secret-key!!");
    await storage1.save(sampleTokens);

    const storage2 = new FileTokenStorage(tokenPath, "wrong-secret-key!!!!!");
    expect(await storage2.load()).toBeNull();
  });
});
