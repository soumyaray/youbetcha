import { google } from "googleapis";
import type { TokenStorage } from "./token-storage.ts";

const SCOPES = [
  "https://www.googleapis.com/auth/youtube",
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.force-ssl",
];

export interface OAuthClientConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  storage: TokenStorage;
}

export class OAuthClient {
  private readonly oauth2: InstanceType<typeof google.auth.OAuth2>;
  private readonly storage: TokenStorage;

  constructor(config: OAuthClientConfig) {
    this.oauth2 = new google.auth.OAuth2(
      config.clientId,
      config.clientSecret,
      config.redirectUri,
    );
    this.storage = config.storage;
  }

  generateAuthUrl(): string {
    return this.oauth2.generateAuthUrl({
      access_type: "offline",
      scope: SCOPES,
      prompt: "consent",
    });
  }

  async exchangeCode(code: string): Promise<void> {
    const { tokens } = await this.oauth2.getToken(code);
    this.oauth2.setCredentials(tokens);

    await this.storage.save({
      accessToken: tokens.access_token ?? "",
      refreshToken: tokens.refresh_token ?? "",
      expiresAt: new Date(tokens.expiry_date ?? Date.now()),
    });
  }

  async authenticate(): Promise<boolean> {
    const tokens = await this.storage.load();
    if (!tokens) return false;

    this.oauth2.setCredentials({
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      expiry_date: tokens.expiresAt.getTime(),
    });

    return true;
  }

  async logout(): Promise<void> {
    await this.storage.clear();
    this.oauth2.setCredentials({});
  }

  getAuth(): InstanceType<typeof google.auth.OAuth2> {
    return this.oauth2;
  }

  /** @internal Test hook to replace getToken */
  _setGetTokenFn(
    fn: (code: string) => Promise<{ tokens: Record<string, unknown> }>,
  ): void {
    this.oauth2.getToken = fn as unknown as typeof this.oauth2.getToken;
  }
}
