import { describe, expect, it, mock } from "bun:test";
import { Command } from "commander";
import { createAuthCommand } from "../../../../src/application/cli/commands/auth.ts";
import type { KeychainConfig } from "../../../../src/infrastructure/auth/keychain-config.ts";

describe("auth logout command", () => {
  it("calls logout on the oauth client", async () => {
    const logoutFn = mock(() => Promise.resolve());
    const fakeClient = {
      generateAuthUrl: mock(),
      exchangeCode: mock(),
      authenticate: mock(),
      logout: logoutFn,
      startLoginFlow: mock(),
    };
    const cmd = createAuthCommand(fakeClient as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync(["node", "test", "auth", "logout"]);

    expect(logoutFn).toHaveBeenCalledTimes(1);
  });
});

describe("auth status command", () => {
  it("reports authenticated when tokens exist", async () => {
    const authenticateFn = mock(() => Promise.resolve(true));
    const fakeClient = {
      generateAuthUrl: mock(),
      exchangeCode: mock(),
      authenticate: authenticateFn,
      logout: mock(),
      startLoginFlow: mock(),
    };
    const cmd = createAuthCommand(fakeClient as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync(["node", "test", "auth", "status"]);

    expect(authenticateFn).toHaveBeenCalledTimes(1);
  });

  it("reports not authenticated when no tokens", async () => {
    const authenticateFn = mock(() => Promise.resolve(false));
    const fakeClient = {
      generateAuthUrl: mock(),
      exchangeCode: mock(),
      authenticate: authenticateFn,
      logout: mock(),
      startLoginFlow: mock(),
    };
    const cmd = createAuthCommand(fakeClient as never);

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync(["node", "test", "auth", "status"]);

    expect(authenticateFn).toHaveBeenCalledTimes(1);
  });
});

describe("auth setup command", () => {
  it("saves client credentials to keychain config", async () => {
    const saveFn = mock(() => Promise.resolve());
    const fakeConfig = { save: saveFn, load: mock(), clear: mock() };
    const fakeClient = {
      generateAuthUrl: mock(),
      exchangeCode: mock(),
      authenticate: mock(),
      logout: mock(),
    };
    const cmd = createAuthCommand(
      fakeClient as never,
      fakeConfig as unknown as KeychainConfig,
    );

    const program = new Command();
    program.addCommand(cmd);
    await program.parseAsync([
      "node",
      "test",
      "auth",
      "setup",
      "--client-id",
      "my-id",
      "--client-secret",
      "my-secret",
    ]);

    expect(saveFn).toHaveBeenCalledTimes(1);
    expect(saveFn).toHaveBeenCalledWith({
      clientId: "my-id",
      clientSecret: "my-secret",
    });
  });
});
