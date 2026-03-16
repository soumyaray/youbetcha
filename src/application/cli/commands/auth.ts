import { createServer } from "node:http";
import { URL } from "node:url";
import { Command } from "commander";
import type { KeychainConfig } from "../../../infrastructure/auth/keychain-config.ts";
import type { OAuthClient } from "../../../infrastructure/auth/oauth-client.ts";

const CALLBACK_PORT = 3000;

export function createAuthCommand(
  oauthClient: OAuthClient,
  keychainConfig?: KeychainConfig,
): Command {
  const auth = new Command("auth").description("Manage YouTube authentication");

  auth
    .command("setup")
    .description("Store YouTube API client credentials in the OS keychain")
    .requiredOption("--client-id <id>", "YouTube API client ID")
    .requiredOption("--client-secret <secret>", "YouTube API client secret")
    .action(async (opts: { clientId: string; clientSecret: string }) => {
      if (!keychainConfig) {
        console.error("Keychain config not available.");
        return;
      }
      await keychainConfig.save({
        clientId: opts.clientId,
        clientSecret: opts.clientSecret,
      });
      console.log("Client credentials saved to keychain.");
    });

  auth
    .command("login")
    .description("Authenticate with YouTube via OAuth 2.0")
    .action(async () => {
      const authUrl = oauthClient.generateAuthUrl();

      console.log("Opening browser for authentication...");
      console.log(`If the browser doesn't open, visit:\n${authUrl}\n`);

      // Open browser
      const openCmd =
        process.platform === "darwin"
          ? "open"
          : process.platform === "win32"
            ? "start"
            : "xdg-open";
      Bun.spawn([openCmd, authUrl]);

      // Start local server to receive callback
      const code = await waitForCallback();
      await oauthClient.exchangeCode(code);
      console.log("Authentication successful!");
    });

  auth
    .command("logout")
    .description("Clear saved authentication tokens")
    .action(async () => {
      await oauthClient.logout();
      console.log("Logged out.");
    });

  auth
    .command("status")
    .description("Check authentication status")
    .action(async () => {
      const authenticated = await oauthClient.authenticate();
      if (authenticated) {
        console.log("Authenticated.");
      } else {
        console.log("Not authenticated. Run: youbetcha auth login");
      }
    });

  return auth;
}

function waitForCallback(): Promise<string> {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? "/", `http://localhost:${CALLBACK_PORT}`);
      const code = url.searchParams.get("code");
      const error = url.searchParams.get("error");

      if (error) {
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(
          "<h1>Authentication denied.</h1><p>You can close this tab.</p>",
        );
        server.close();
        reject(new Error(`OAuth error: ${error}`));
        return;
      }

      if (code) {
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(
          "<h1>Authentication successful!</h1><p>You can close this tab.</p>",
        );
        server.close();
        resolve(code);
        return;
      }

      res.writeHead(400, { "Content-Type": "text/plain" });
      res.end("Missing code parameter");
    });

    server.listen(CALLBACK_PORT, () => {
      console.log(`Waiting for OAuth callback on port ${CALLBACK_PORT}...`);
    });
  });
}
