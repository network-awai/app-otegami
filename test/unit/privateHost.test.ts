import { expect, it } from "vitest";
import { isPrivateOrLoopbackHost } from "../../src/mail/privateHost.ts";
import { probeRelayHealth, validateRelayBaseUrl } from "../../src/mail/relayClient.ts";
import hosts from "../fixtures/private-hosts.json";

it.each([...hosts.private, ...hosts.translated])("never goes to %s", (host) => {
  expect(isPrivateOrLoopbackHost(host)).toBe(true);
  expect(validateRelayBaseUrl(`https://${host}`).ok).toBe(false);
});

it.each(hosts.public)("still goes to %s", (host) => {
  expect(isPrivateOrLoopbackHost(host)).toBe(false);
  expect(validateRelayBaseUrl(`https://${host}`).ok).toBe(true);
});

it("follows no redirect away from the checked relay", async () => {
  let redirect: RequestRedirect | undefined;
  await probeRelayHealth("https://relay.itonami.cloud", {
    fetchImpl: async (_url, init) => {
      redirect = init?.redirect;
      return new Response("{}");
    },
  });
  expect(redirect).toBe("error");
});
