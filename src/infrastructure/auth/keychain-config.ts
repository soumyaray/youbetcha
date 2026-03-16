import { secrets } from "bun";

export interface ClientCredentials {
  clientId: string;
  clientSecret: string;
}

export class KeychainConfig {
  constructor(private readonly service: string) {}

  async load(): Promise<ClientCredentials | null> {
    const [clientId, clientSecret] = await Promise.all([
      secrets.get({ service: this.service, name: "client-id" }),
      secrets.get({ service: this.service, name: "client-secret" }),
    ]);

    if (!clientId || !clientSecret) return null;

    return { clientId, clientSecret };
  }

  async save(credentials: ClientCredentials): Promise<void> {
    await Promise.all([
      secrets.set({
        service: this.service,
        name: "client-id",
        value: credentials.clientId,
      }),
      secrets.set({
        service: this.service,
        name: "client-secret",
        value: credentials.clientSecret,
      }),
    ]);
  }

  async clear(): Promise<void> {
    await Promise.all([
      secrets.delete({ service: this.service, name: "client-id" }),
      secrets.delete({ service: this.service, name: "client-secret" }),
    ]);
  }
}
