import { secrets } from "bun";
import type { OAuthTokens, TokenStorage } from "./token-storage.ts";

export class KeychainTokenStorage implements TokenStorage {
  constructor(private readonly service: string) {}

  async load(): Promise<OAuthTokens | null> {
    const [accessToken, refreshToken, expiresAt] = await Promise.all([
      secrets.get({ service: this.service, name: "access-token" }),
      secrets.get({ service: this.service, name: "refresh-token" }),
      secrets.get({ service: this.service, name: "expires-at" }),
    ]);

    if (!accessToken || !refreshToken || !expiresAt) return null;

    return {
      accessToken,
      refreshToken,
      expiresAt: new Date(expiresAt),
    };
  }

  async save(tokens: OAuthTokens): Promise<void> {
    await Promise.all([
      secrets.set({
        service: this.service,
        name: "access-token",
        value: tokens.accessToken,
      }),
      secrets.set({
        service: this.service,
        name: "refresh-token",
        value: tokens.refreshToken,
      }),
      secrets.set({
        service: this.service,
        name: "expires-at",
        value: tokens.expiresAt.toISOString(),
      }),
    ]);
  }

  async clear(): Promise<void> {
    await Promise.all([
      secrets.delete({ service: this.service, name: "access-token" }),
      secrets.delete({ service: this.service, name: "refresh-token" }),
      secrets.delete({ service: this.service, name: "expires-at" }),
    ]);
  }
}
