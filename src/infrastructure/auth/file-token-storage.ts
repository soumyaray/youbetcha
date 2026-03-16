import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { existsSync, unlinkSync } from "node:fs";
import type { OAuthTokens, TokenStorage } from "./token-storage.ts";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

function deriveKey(secret: string): Buffer {
  return Buffer.from(secret.padEnd(32, "\0").slice(0, 32));
}

export class FileTokenStorage implements TokenStorage {
  constructor(
    private readonly path: string,
    private readonly secret: string,
  ) {}

  async load(): Promise<OAuthTokens | null> {
    if (!existsSync(this.path)) return null;

    try {
      const raw = await Bun.file(this.path).arrayBuffer();
      const buf = Buffer.from(raw);
      const iv = buf.subarray(0, IV_LENGTH);
      const tag = buf.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
      const encrypted = buf.subarray(IV_LENGTH + TAG_LENGTH);

      const decipher = createDecipheriv(ALGORITHM, deriveKey(this.secret), iv);
      decipher.setAuthTag(tag);
      const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final(),
      ]);

      const data = JSON.parse(decrypted.toString("utf-8"));
      return {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        expiresAt: new Date(data.expiresAt),
      };
    } catch {
      return null;
    }
  }

  async save(tokens: OAuthTokens): Promise<void> {
    const plaintext = JSON.stringify({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.expiresAt.toISOString(),
    });

    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, deriveKey(this.secret), iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, "utf-8"),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();

    const output = Buffer.concat([iv, tag, encrypted]);
    await Bun.write(this.path, output);
  }

  async clear(): Promise<void> {
    if (existsSync(this.path)) unlinkSync(this.path);
  }
}
