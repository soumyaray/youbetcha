import { describe, expect, it, mock } from "bun:test";
import { InMemoryTokenStorage } from "../../../src/infrastructure/auth/in-memory-token-storage.ts";
import { OAuthClient } from "../../../src/infrastructure/auth/oauth-client.ts";

describe("OAuthClient", () => {
  const clientId = "test-client-id";
  const clientSecret = "test-client-secret";
  const redirectUri = "http://localhost:3000/callback";

  it("generates an authorization URL with required scopes", () => {
    const storage = new InMemoryTokenStorage();
    const client = new OAuthClient({
      clientId,
      clientSecret,
      redirectUri,
      storage,
    });

    const url = client.generateAuthUrl();

    expect(url).toContain("accounts.google.com");
    expect(url).toContain("client_id=test-client-id");
    expect(url).toContain("youtube.upload");
    expect(url).toContain("youtube.force-ssl");
  });

  it("exchanges auth code for tokens and saves them", async () => {
    const storage = new InMemoryTokenStorage();
    const fakeGetToken = mock(() =>
      Promise.resolve({
        tokens: {
          access_token: "access-123",
          refresh_token: "refresh-456",
          expiry_date: Date.now() + 3600_000,
        },
      }),
    );
    const client = new OAuthClient({
      clientId,
      clientSecret,
      redirectUri,
      storage,
    });
    // Replace the internal OAuth2 getToken method
    client._setGetTokenFn(fakeGetToken);

    await client.exchangeCode("auth-code-xyz");

    const saved = await storage.load();
    expect(saved).not.toBeNull();
    expect(saved?.accessToken).toBe("access-123");
    expect(saved?.refreshToken).toBe("refresh-456");
  });

  it("loads saved tokens and sets credentials", async () => {
    const storage = new InMemoryTokenStorage();
    const expiry = new Date(Date.now() + 3600_000);
    await storage.save({
      accessToken: "saved-access",
      refreshToken: "saved-refresh",
      expiresAt: expiry,
    });

    const client = new OAuthClient({
      clientId,
      clientSecret,
      redirectUri,
      storage,
    });
    const authenticated = await client.authenticate();

    expect(authenticated).toBe(true);
  });

  it("returns false when no saved tokens exist", async () => {
    const storage = new InMemoryTokenStorage();
    const client = new OAuthClient({
      clientId,
      clientSecret,
      redirectUri,
      storage,
    });

    const authenticated = await client.authenticate();

    expect(authenticated).toBe(false);
  });

  it("clears tokens on logout", async () => {
    const storage = new InMemoryTokenStorage();
    await storage.save({
      accessToken: "a",
      refreshToken: "r",
      expiresAt: new Date(),
    });

    const client = new OAuthClient({
      clientId,
      clientSecret,
      redirectUri,
      storage,
    });
    await client.logout();

    const saved = await storage.load();
    expect(saved).toBeNull();
  });
});
