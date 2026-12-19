// Otegami sharing/sending consent is owned by the canonical kotoba-client-runtime broker.
// The app only declares the operation and the browser-action handler; no app-owned approval UI.
import {
  createClientConsentHost,
  createClientOperationBroker,
  type ClientOperationBroker,
} from "../vendor/awai-ui/kotoba-client-runtime.js";

export const SEND_SELECTOR = Object.freeze({
  capability: "awai.otegami.send",
  service: "user-selected-recipient",
  operation: "send-mail",
});

export function sendOperation() {
  return Object.freeze({
    ...SEND_SELECTOR,
    consent: "each-operation",
    "data-categories": Object.freeze(["mail-recipient", "mail-body"]),
    endpoint: Object.freeze({ "browser-action": "send", recipient: "user-selected-recipient" }),
    disclosure: Object.freeze({
      recipient: "利用者がこの端末で選ぶ相手",
      country: "JP",
      data: Object.freeze(["宛先メールアドレス", "メールの本文"]),
      "special-care": false,
      purpose: "選んだ相手へメールを送る",
      frequency: "one-time",
    }),
  });
}

export function createSendBroker(onApprove: (payload: { recipientAddress: string; bodyPreview: string }) => Promise<unknown>): ClientOperationBroker {
  const operation = sendOperation();
  const descriptor = Object.freeze({
    schema: "kotoba.app.client-runtime.v1",
    target: "browser",
    profile: "restricted-wasm-v1",
    entry: "index.html",
    "local-state": { adapter: "memory", schema: "awai.otegami.consent.v1", version: 1 },
    workers: [],
    operations: [operation],
  });
  return createClientOperationBroker({
    runtime: descriptor,
    requestedCapabilities: [SEND_SELECTOR.capability],
    approvedOperations: descriptor.operations,
    hostSupportedOperations: [[SEND_SELECTOR.capability, SEND_SELECTOR.service, SEND_SELECTOR.operation]],
    consentHost: createClientConsentHost(),
    browserAdapters: {
      [SEND_SELECTOR.service]: {
        [SEND_SELECTOR.operation]: async ({ payload }: { payload: { recipientAddress: string; bodyPreview: string } }) => onApprove(payload),
      },
    },
  });
}

export async function sendThroughCanonicalConsent(
  recipientAddress: string,
  bodyPreview: string,
  onApprove: (payload: { recipientAddress: string; bodyPreview: string }) => Promise<unknown>,
) {
  const broker = createSendBroker(onApprove);
  return broker.invoke(SEND_SELECTOR, { recipientAddress, bodyPreview });
}

