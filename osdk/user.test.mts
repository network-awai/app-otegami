// Every user action and every query type (Function) has a test. Synthetic data only (RFC 2606 domains).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { evaluateConsentScope, isSyntheticEmail, recipientSetDigest } from "./oac-kit.mts";
import { $Objects, createMailUserRuntime, createMailerOsdkRuntime, executeWithGovernance } from "./runtime.mts";
import { USER_MODEL } from "./user-model.mts";

const NOW = "2026-12-16T09:00:00.000Z";
const LATER = "2026-12-16T10:00:00.000Z";
const T1 = "2026-12-15T08:00:00.000Z";
const T2 = "2026-12-15T12:00:00.000Z";
const T3 = "2026-12-16T07:00:00.000Z";
const CID = "bafkreiaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const CID2 = "bafkreibbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
const SHA = "c".repeat(64);
const ME = "alice-inbox@example.com";

type Rt = ReturnType<typeof createMailUserRuntime>;
type Row = Record<string, unknown>;

function ok(rt: Rt, action: string, params: Row) {
  const r = rt.run(action, params);
  assert.equal(r.ok, true, `${action}: ${r.failures.join("; ")}`);
  return r;
}

function rejects(rt: Rt, action: string, params: Row, code: RegExp) {
  const r = rt.run(action, params);
  assert.equal(r.ok, false, `${action} should be rejected`);
  assert.ok(r.failures.some((f) => code.test(f)), `${action}: expected ${code} in ${r.failures.join("; ")}`);
}

const ids = (rows: unknown, pk: string) => (rows as Row[]).map((r) => r[pk]);

async function registerMailbox(legacy: ReturnType<typeof createMailerOsdkRuntime>, bindingId: string, aliasAddress: string) {
  const res = await executeWithGovernance(
    legacy,
    "register-mail-binding",
    {
      bindingId,
      aliasAddress,
      holderDid: `did:web:${bindingId}.example.com`,
      credentialKeyFingerprint: SHA,
      isActive: true,
      egressPermitted: false,
      boundAt: T1,
    },
    "VALIDATE_AND_EXECUTE",
  );
  assert.equal(res.execution?.executed, true, JSON.stringify(res));
}

/** Synthetic mailbox: two threads, three inbound messages, one user label, one system label. */
async function world(): Promise<Rt> {
  const legacy = createMailerOsdkRuntime();
  await registerMailbox(legacy, "mb-1", ME);
  await registerMailbox(legacy, "mb-2", "other-inbox@example.com");
  const rt = createMailUserRuntime(legacy, {
    clock: () => NOW,
    resolveExternal: (t, pk) => (t === "renrakusaki.Person" && pk.startsWith("person-")) || (t === "hozon.File" && pk.startsWith("file-")),
  });
  rt.stores.Label["lbl-inbox"] = { labelId: "lbl-inbox", mailboxId: "mb-1", name: "INBOX", kind: "system", visibility: "show", createdAt: T1, updatedAt: T1 };
  ok(rt, "create-label", { labelId: "lbl-work", mailboxId: "mb-1", name: "Work", kind: "user", visibility: "show" });
  ok(rt, "create-thread", { threadId: "th-1", mailboxId: "mb-1", subject: "Quarterly plan" });
  ok(rt, "create-thread", { threadId: "th-2", mailboxId: "mb-1", subject: "Lunch" });
  ok(rt, "record-inbound-message", {
    messageId: "m-1",
    mailboxId: "mb-1",
    threadId: "th-1",
    senderPersonId: "person-carol",
    senderAddress: "carol@example.org",
    recipientPersonIds: ["person-alice"],
    toAddresses: [ME],
    subject: "Quarterly plan",
    bodyCid: CID,
    labelIds: ["lbl-work"],
    messageAt: T1,
  });
  ok(rt, "record-inbound-message", {
    messageId: "m-2",
    mailboxId: "mb-1",
    threadId: "th-1",
    senderAddress: "carol@example.org",
    toAddresses: [ME],
    subject: "Re: Quarterly plan",
    messageAt: T2,
  });
  ok(rt, "record-inbound-message", {
    messageId: "m-3",
    mailboxId: "mb-1",
    threadId: "th-2",
    senderPersonId: "person-dave",
    senderAddress: "dave@example.net",
    toAddresses: [ME],
    ccAddresses: ["erin@example.net"],
    recipientPersonIds: ["person-alice", "person-erin"],
    subject: "Lunch",
    messageAt: T3,
  });
  ok(rt, "mark-message-read", { messageId: "m-1" });
  ok(rt, "mark-message-read", { messageId: "m-2" });
  return rt;
}

function draft(rt: Rt, draftId: string, extra: Row = {}) {
  ok(rt, "create-draft", { draftId, mailboxId: "mb-1", threadId: "th-1", toAddresses: ["carol@example.org"], toPersonIds: ["person-carol"], subject: "Plan v2", bodyCid: CID2, ...extra });
}

function consent(rt: Rt, consentId: string, scope: string, recipients: string[], expiresAt = LATER) {
  ok(rt, "grant-transmission-consent", { consentId, mailboxId: "mb-1", actionScope: scope, recipientSetSha256: recipientSetDigest(recipients), expiresAt });
}

const ACTION_CASES: Record<string, () => Promise<void>> = {
  "update-mail-binding": async () => {
    const rt = await world();
    ok(rt, "update-mail-binding", { bindingId: "mb-2", isActive: false });
    assert.equal(rt.view.get("MailBinding", "mb-2")?.isActive, false);
    rejects(rt, "create-thread", { threadId: "th-x", mailboxId: "mb-2", subject: "x" }, /MAILBOX_INACTIVE/);
    rejects(rt, "update-mail-binding", { bindingId: "mb-2", aliasAddress: "x@example.com" }, /PARAMETER_NOT_ALLOWED/);
  },
  "delete-mail-binding": async () => {
    const rt = await world();
    rejects(rt, "delete-mail-binding", { bindingId: "mb-1" }, /HAS_DEPENDENTS/);
    ok(rt, "delete-mail-binding", { bindingId: "mb-2" });
    assert.equal(rt.view.get("MailBinding", "mb-2"), undefined);
  },
  "create-label": async () => {
    const rt = await world();
    rejects(rt, "create-label", { labelId: "lbl-2", mailboxId: "mb-1", name: "work", kind: "user", visibility: "show" }, /DUPLICATE_LABEL_NAME/);
    rejects(rt, "create-label", { labelId: "lbl-3", mailboxId: "mb-1", name: "SENT", kind: "system", visibility: "show" }, /SYSTEM_LABEL_RESERVED/);
    rejects(rt, "create-label", { labelId: "lbl-4", mailboxId: "mb-1", name: "Odd", kind: "user", visibility: "sometimes" }, /ENUM_VIOLATION/);
    ok(rt, "create-label", { labelId: "lbl-5", mailboxId: "mb-2", name: "Work", kind: "user", visibility: "hide" });
  },
  "update-label": async () => {
    const rt = await world();
    ok(rt, "update-label", { labelId: "lbl-work", color: "#4285f4" });
    rejects(rt, "update-label", { labelId: "lbl-inbox", name: "Renamed" }, /SYSTEM_LABEL_IMMUTABLE/);
  },
  "delete-label": async () => {
    const rt = await world();
    ok(rt, "create-mail-filter", { filterId: "f-1", mailboxId: "mb-1", criteriaFrom: "carol@example.org", addLabelIds: ["lbl-work"], isEnabled: true });
    ok(rt, "delete-label", { labelId: "lbl-work" });
    assert.deepEqual(rt.view.get("Message", "m-1")?.labelIds, [], "label is removed from messages");
    assert.deepEqual(rt.view.get("MailFilter", "f-1")?.addLabelIds, [], "label is removed from filters");
    rejects(rt, "delete-label", { labelId: "lbl-inbox" }, /SYSTEM_LABEL_IMMUTABLE/);
  },
  "create-thread": async () => {
    const rt = await world();
    assert.equal(rt.view.get("Thread", "th-1")?.folder, "inbox");
    rejects(rt, "create-thread", { threadId: "th-3", mailboxId: "mb-404", subject: "x" }, /DANGLING_REFERENCE/);
    rejects(rt, "create-thread", { threadId: "th-4", mailboxId: "mb-2", subject: "x", labelIds: ["lbl-work"] }, /CROSS_MAILBOX_REFERENCE/);
  },
  "update-thread-labels": async () => {
    const rt = await world();
    ok(rt, "update-thread-labels", { threadId: "th-2", labelIds: ["lbl-work"] });
    rejects(rt, "update-thread-labels", { threadId: "th-2" }, /MISSING_REQUIRED/);
  },
  "archive-thread": async () => {
    const rt = await world();
    ok(rt, "archive-thread", { threadId: "th-1" });
    assert.equal(rt.view.get("Thread", "th-1")?.folder, "archived");
    assert.equal(rt.view.get("Message", "m-2")?.folder, "archived");
    rejects(rt, "archive-thread", { threadId: "th-1" }, /NOT_IN_INBOX/);
  },
  "trash-thread": async () => {
    const rt = await world();
    ok(rt, "trash-thread", { threadId: "th-2" });
    assert.equal(rt.view.get("Message", "m-3")?.folder, "trashed");
    rejects(rt, "trash-thread", { threadId: "th-2" }, /ALREADY_TRASHED/);
  },
  "move-thread-to-inbox": async () => {
    const rt = await world();
    rejects(rt, "move-thread-to-inbox", { threadId: "th-1" }, /ALREADY_IN_INBOX/);
    ok(rt, "trash-thread", { threadId: "th-1" });
    ok(rt, "move-thread-to-inbox", { threadId: "th-1" });
    assert.equal(rt.view.get("Message", "m-1")?.folder, "inbox");
  },
  "mark-thread-read": async () => {
    const rt = await world();
    ok(rt, "mark-thread-read", { threadId: "th-2" });
    assert.equal(rt.view.get("Message", "m-3")?.isRead, true);
  },
  "delete-thread": async () => {
    const rt = await world();
    ok(rt, "add-attachment", { attachmentId: "a-in", messageId: "m-3", fileId: "file-menu", filename: "menu.pdf", mimeType: "application/pdf", sizeBytes: 1024, sha256: SHA });
    rejects(rt, "delete-thread", { threadId: "th-2" }, /NOT_TRASHED/);
    ok(rt, "trash-thread", { threadId: "th-2" });
    const r = ok(rt, "delete-thread", { threadId: "th-2" });
    assert.equal(rt.view.get("Message", "m-3"), undefined);
    assert.equal(rt.view.get("Attachment", "a-in"), undefined);
    assert.ok(r.edits.some((e) => e.type === "deleteObject" && e.objectType === "Message"));
  },
  "record-inbound-message": async () => {
    const rt = await world();
    assert.equal(rt.view.get("Message", "m-3")?.direction, "inbound");
    assert.equal(rt.view.get("Message", "m-3")?.isRead, false);
    assert.equal(rt.view.get("Thread", "th-1")?.lastMessageAt, T2);
    ok(rt, "archive-thread", { threadId: "th-2" });
    ok(rt, "record-inbound-message", { messageId: "m-4", mailboxId: "mb-1", threadId: "th-2", senderAddress: "dave@example.net", toAddresses: [ME], subject: "Lunch?", messageAt: NOW });
    assert.equal(rt.view.get("Thread", "th-2")?.folder, "inbox", "new mail brings the thread back to the inbox");
    rejects(rt, "record-inbound-message", { messageId: "m-5", mailboxId: "mb-1", threadId: "th-1", senderAddress: "not-an-address", toAddresses: [ME], subject: "x", messageAt: NOW }, /FORMAT_VIOLATION/);
    rejects(rt, "record-inbound-message", { messageId: "m-6", mailboxId: "mb-2", threadId: "th-1", senderAddress: "x@example.com", toAddresses: ["other-inbox@example.com"], subject: "x", messageAt: NOW }, /CROSS_MAILBOX_REFERENCE/);
    rejects(rt, "record-inbound-message", { messageId: "m-7", mailboxId: "mb-1", threadId: "th-1", senderPersonId: "nobody", senderAddress: "x@example.com", toAddresses: [ME], subject: "x", messageAt: NOW }, /renrakusaki\.Person/);
    rejects(rt, "record-inbound-message", { messageId: "m-8", mailboxId: "mb-1", threadId: "th-1", senderAddress: "x@example.com", toAddresses: [ME], subject: "x", messageAt: NOW, isRead: true }, /PARAMETER_NOT_ALLOWED/);
  },
  "send-message": async () => {
    const rt = await world();
    draft(rt, "d-1");
    ok(rt, "add-attachment", { attachmentId: "a-1", draftId: "d-1", fileId: "file-plan", filename: "plan.pdf", mimeType: "application/pdf", sizeBytes: 2048, sha256: SHA });
    rejects(rt, "send-message", { messageId: "out-1", draftId: "d-1" }, /CONSENT_REQUIRED/);
    consent(rt, "c-wrong", "send-message", ["mallory@example.com"]);
    rejects(rt, "send-message", { messageId: "out-1", draftId: "d-1", consentId: "c-wrong" }, /CONSENT_RECIPIENT_MISMATCH/);
    consent(rt, "c-scope", "forward-message", ["carol@example.org"]);
    rejects(rt, "send-message", { messageId: "out-1", draftId: "d-1", consentId: "c-scope" }, /CONSENT_SCOPE_MISMATCH/);
    consent(rt, "c-1", "send-message", ["carol@example.org"]);
    ok(rt, "send-message", { messageId: "out-1", draftId: "d-1", consentId: "c-1" });
    const sent = rt.view.get("Message", "out-1")!;
    assert.equal(sent.direction, "outbound");
    assert.equal(sent.deliveryState, "queued");
    assert.equal(sent.senderAddress, ME);
    assert.deepEqual(sent.recipientPersonIds, ["person-carol"]);
    assert.equal(sent.messageAt, NOW);
    assert.equal(rt.view.get("Draft", "d-1")?.state, "sent");
    assert.equal(rt.view.get("TransmissionConsent", "c-1")?.state, "used");
    assert.equal(rt.view.get("Attachment", "a-1")?.messageId, "out-1");
    assert.equal(rt.view.get("Thread", "th-1")?.lastMessageAt, NOW);
    draft(rt, "d-2");
    rejects(rt, "send-message", { messageId: "out-2", draftId: "d-2", consentId: "c-1" }, /CONSENT_NOT_ACTIVE/);
    rejects(rt, "send-message", { messageId: "out-3", draftId: "d-1", consentId: "c-1" }, /DRAFT_NOT_EDITING/);
    draft(rt, "d-3", { toAddresses: [] });
    rejects(rt, "send-message", { messageId: "out-4", draftId: "d-3" }, /NO_RECIPIENTS/);
    rejects(rt, "send-message", { messageId: "out-5", draftId: "d-2", consentId: "c-1", egressPermitted: true }, /GREEN_CROSS_EGRESS_FORBIDDEN/);
  },
  "reply-to-message": async () => {
    const rt = await world();
    ok(rt, "create-draft", { draftId: "d-r", mailboxId: "mb-1", replyToMessageId: "m-3", toAddresses: ["dave@example.net"], subject: "Re: Lunch", bodyCid: CID2 });
    consent(rt, "c-r", "reply-to-message", ["dave@example.net"]);
    ok(rt, "reply-to-message", { messageId: "out-r", draftId: "d-r", consentId: "c-r" });
    assert.equal(rt.view.get("Message", "out-r")?.threadId, "th-2", "reply joins the replied thread");
    assert.equal(rt.view.get("Message", "out-r")?.inReplyToMessageId, "m-3");
    draft(rt, "d-n");
    consent(rt, "c-n", "reply-to-message", ["carol@example.org"]);
    rejects(rt, "reply-to-message", { messageId: "out-n", draftId: "d-n", consentId: "c-n" }, /NOT_A_REPLY/);
  },
  "forward-message": async () => {
    const rt = await world();
    ok(rt, "create-draft", { draftId: "d-f", mailboxId: "mb-1", threadId: "th-1", toAddresses: ["frank@example.com"], ccAddresses: ["grace@example.com"], subject: "Fwd: Quarterly plan" });
    consent(rt, "c-f", "forward-message", ["grace@example.com", "FRANK@example.com"]);
    rejects(rt, "forward-message", { messageId: "out-f0", draftId: "d-f", consentId: "c-f" }, /FORWARD_SOURCE_REQUIRED/);
    ok(rt, "forward-message", { messageId: "out-f", draftId: "d-f", consentId: "c-f", forwardedFromMessageId: "m-1" });
    assert.equal(rt.view.get("Message", "out-f")?.forwardedFromMessageId, "m-1");
  },
  "mark-message-read": async () => {
    const rt = await world();
    ok(rt, "mark-message-read", { messageId: "m-3" });
    assert.equal(rt.view.get("Message", "m-3")?.isRead, true);
    rejects(rt, "mark-message-read", { messageId: "m-404" }, /OBJECT_NOT_FOUND/);
  },
  "mark-message-unread": async () => {
    const rt = await world();
    ok(rt, "mark-message-unread", { messageId: "m-1" });
    assert.equal(rt.view.get("Message", "m-1")?.isRead, false);
  },
  "update-message-labels": async () => {
    const rt = await world();
    ok(rt, "update-message-labels", { messageId: "m-3", labelIds: ["lbl-work"], isStarred: true });
    assert.equal(rt.view.get("Message", "m-3")?.isStarred, true);
    rejects(rt, "update-message-labels", { messageId: "m-3", labelIds: ["lbl-404"] }, /DANGLING_REFERENCE/);
  },
  "archive-message": async () => {
    const rt = await world();
    ok(rt, "archive-message", { messageId: "m-3" });
    assert.equal(rt.view.get("Message", "m-3")?.folder, "archived");
  },
  "trash-message": async () => {
    const rt = await world();
    ok(rt, "trash-message", { messageId: "m-3" });
    assert.equal(rt.view.get("Message", "m-3")?.folder, "trashed");
  },
  "delete-message": async () => {
    const rt = await world();
    rejects(rt, "delete-message", { messageId: "m-3" }, /NOT_TRASHED/);
    ok(rt, "trash-message", { messageId: "m-3" });
    ok(rt, "delete-message", { messageId: "m-3" });
    assert.equal(rt.view.get("Message", "m-3"), undefined);
  },
  "create-draft": async () => {
    const rt = await world();
    draft(rt, "d-1");
    assert.equal(rt.view.get("Draft", "d-1")?.state, "editing");
    rejects(rt, "create-draft", { draftId: "d-2", mailboxId: "mb-2", threadId: "th-1" }, /CROSS_MAILBOX_REFERENCE/);
    rejects(rt, "create-draft", { draftId: "d-3", mailboxId: "mb-1", toAddresses: ["ok@example.com", "bad"] }, /FORMAT_VIOLATION/);
  },
  "update-draft": async () => {
    const rt = await world();
    draft(rt, "d-1");
    ok(rt, "update-draft", { draftId: "d-1", subject: "Plan v3" });
    assert.equal(rt.view.get("Draft", "d-1")?.subject, "Plan v3");
    consent(rt, "c-1", "send-message", ["carol@example.org"]);
    ok(rt, "send-message", { messageId: "out-1", draftId: "d-1", consentId: "c-1" });
    rejects(rt, "update-draft", { draftId: "d-1", subject: "late edit" }, /DRAFT_NOT_EDITING/);
  },
  "delete-draft": async () => {
    const rt = await world();
    draft(rt, "d-1");
    ok(rt, "add-attachment", { attachmentId: "a-1", draftId: "d-1", fileId: "file-plan", filename: "plan.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: SHA });
    ok(rt, "delete-draft", { draftId: "d-1" });
    assert.equal(rt.view.get("Attachment", "a-1"), undefined, "draft attachments go with the draft");
    draft(rt, "d-2");
    consent(rt, "c-2", "send-message", ["carol@example.org"]);
    ok(rt, "send-message", { messageId: "out-2", draftId: "d-2", consentId: "c-2" });
    rejects(rt, "delete-draft", { draftId: "d-2" }, /DRAFT_ALREADY_SENT/);
  },
  "add-attachment": async () => {
    const rt = await world();
    draft(rt, "d-1");
    const base = { draftId: "d-1", fileId: "file-plan", filename: "plan.pdf", mimeType: "application/pdf", sizeBytes: 2048, sha256: SHA };
    ok(rt, "add-attachment", { attachmentId: "a-1", ...base });
    rejects(rt, "add-attachment", { attachmentId: "a-2", ...base, sizeBytes: 26 * 1024 * 1024 }, /ATTACHMENT_SIZE/);
    rejects(rt, "add-attachment", { attachmentId: "a-3", ...base, filename: "../etc/passwd" }, /ATTACHMENT_FILENAME/);
    rejects(rt, "add-attachment", { attachmentId: "a-4", ...base, messageId: "m-1" }, /ATTACHMENT_TARGET/);
    rejects(rt, "add-attachment", { attachmentId: "a-5", ...base, fileId: "not-a-hozon-file" }, /hozon\.File/);
  },
  "rename-attachment": async () => {
    const rt = await world();
    draft(rt, "d-1");
    ok(rt, "add-attachment", { attachmentId: "a-1", draftId: "d-1", fileId: "file-plan", filename: "plan.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: SHA });
    ok(rt, "rename-attachment", { attachmentId: "a-1", filename: "plan-v2.pdf" });
    assert.equal(rt.view.get("Attachment", "a-1")?.filename, "plan-v2.pdf");
    ok(rt, "add-attachment", { attachmentId: "a-in", messageId: "m-3", fileId: "file-menu", filename: "menu.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: SHA });
    rejects(rt, "rename-attachment", { attachmentId: "a-in", filename: "x.pdf" }, /ATTACHMENT_LOCKED/);
  },
  "remove-attachment": async () => {
    const rt = await world();
    draft(rt, "d-1");
    ok(rt, "add-attachment", { attachmentId: "a-1", draftId: "d-1", fileId: "file-plan", filename: "plan.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: SHA });
    ok(rt, "remove-attachment", { attachmentId: "a-1" });
    ok(rt, "add-attachment", { attachmentId: "a-in", messageId: "m-3", fileId: "file-menu", filename: "menu.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: SHA });
    rejects(rt, "remove-attachment", { attachmentId: "a-in" }, /ATTACHMENT_LOCKED/);
  },
  "create-signature": async () => {
    const rt = await world();
    ok(rt, "create-signature", { signatureId: "s-1", mailboxId: "mb-1", name: "Work", contentCid: CID, isDefault: true });
    ok(rt, "create-signature", { signatureId: "s-2", mailboxId: "mb-1", name: "Short", contentCid: CID2, isDefault: true });
    assert.equal(rt.view.get("Signature", "s-1")?.isDefault, false, "only one default per mailbox");
    rejects(rt, "create-signature", { signatureId: "s-3", mailboxId: "mb-1", name: "Bad", contentCid: "inline text", isDefault: false }, /FORMAT_VIOLATION/);
  },
  "update-signature": async () => {
    const rt = await world();
    ok(rt, "create-signature", { signatureId: "s-1", mailboxId: "mb-1", name: "Work", contentCid: CID, isDefault: true });
    ok(rt, "create-signature", { signatureId: "s-2", mailboxId: "mb-1", name: "Short", contentCid: CID2, isDefault: false });
    ok(rt, "update-signature", { signatureId: "s-2", isDefault: true });
    assert.equal(rt.view.get("Signature", "s-1")?.isDefault, false);
  },
  "delete-signature": async () => {
    const rt = await world();
    ok(rt, "create-signature", { signatureId: "s-1", mailboxId: "mb-1", name: "Work", contentCid: CID, isDefault: true });
    draft(rt, "d-1", { signatureId: "s-1" });
    ok(rt, "delete-signature", { signatureId: "s-1" });
    assert.equal(rt.view.get("Draft", "d-1")?.signatureId, undefined);
  },
  "create-mail-filter": async () => {
    const rt = await world();
    ok(rt, "create-mail-filter", { filterId: "f-1", mailboxId: "mb-1", criteriaFrom: "carol@example.org", addLabelIds: ["lbl-work"], markRead: true, isEnabled: true });
    rejects(rt, "create-mail-filter", { filterId: "f-2", mailboxId: "mb-1", archive: true, isEnabled: true }, /FILTER_NEEDS_CRITERION/);
    rejects(rt, "create-mail-filter", { filterId: "f-3", mailboxId: "mb-1", criteriaSubject: "invoice", isEnabled: true }, /FILTER_NEEDS_ACTION/);
    rejects(rt, "create-mail-filter", { filterId: "f-4", mailboxId: "mb-1", criteriaSubject: "x", forwardTo: "x@example.com", isEnabled: true }, /PARAMETER_NOT_ALLOWED/);
  },
  "update-mail-filter": async () => {
    const rt = await world();
    ok(rt, "create-mail-filter", { filterId: "f-1", mailboxId: "mb-1", criteriaFrom: "carol@example.org", archive: true, isEnabled: true });
    ok(rt, "update-mail-filter", { filterId: "f-1", isEnabled: false });
    rejects(rt, "update-mail-filter", { filterId: "f-1", archive: false }, /FILTER_NEEDS_ACTION/);
  },
  "delete-mail-filter": async () => {
    const rt = await world();
    ok(rt, "create-mail-filter", { filterId: "f-1", mailboxId: "mb-1", criteriaHasAttachment: true, star: true, isEnabled: true });
    ok(rt, "delete-mail-filter", { filterId: "f-1" });
    assert.equal(rt.view.get("MailFilter", "f-1"), undefined);
  },
  "grant-transmission-consent": async () => {
    const rt = await world();
    consent(rt, "c-1", "send-message", ["carol@example.org"]);
    assert.equal(rt.view.get("TransmissionConsent", "c-1")?.state, "granted");
    rejects(rt, "grant-transmission-consent", { consentId: "c-2", mailboxId: "mb-1", actionScope: "send-message", recipientSetSha256: SHA, expiresAt: T1 }, /CONSENT_ALREADY_EXPIRED/);
    rejects(rt, "grant-transmission-consent", { consentId: "c-3", mailboxId: "mb-1", actionScope: "share-everything", recipientSetSha256: SHA, expiresAt: LATER }, /ENUM_VIOLATION/);
  },
  "revoke-transmission-consent": async () => {
    const rt = await world();
    consent(rt, "c-1", "send-message", ["carol@example.org"]);
    ok(rt, "revoke-transmission-consent", { consentId: "c-1" });
    draft(rt, "d-1");
    rejects(rt, "send-message", { messageId: "out-1", draftId: "d-1", consentId: "c-1" }, /CONSENT_NOT_ACTIVE/);
    rejects(rt, "revoke-transmission-consent", { consentId: "c-1" }, /CONSENT_NOT_ACTIVE/);
  },
};

const QUERY_CASES: Record<string, () => Promise<void>> = {
  unreadThreads: async () => {
    const rt = await world();
    assert.deepEqual(ids(rt.query("unreadThreads", { mailboxId: "mb-1" }), "threadId"), ["th-2"]);
    ok(rt, "mark-message-unread", { messageId: "m-1" });
    assert.deepEqual(ids(rt.query("unreadThreads", { mailboxId: "mb-1" }), "threadId"), ["th-2", "th-1"], "newest first");
    ok(rt, "archive-thread", { threadId: "th-2" });
    assert.deepEqual(ids(rt.query("unreadThreads", { mailboxId: "mb-1" }), "threadId"), ["th-1"]);
    assert.deepEqual(rt.query("unreadThreads", { mailboxId: "mb-2" }), []);
    assert.throws(() => rt.query("unreadThreads", {}), /MISSING_QUERY_PARAMETER/);
  },
  unreadCount: async () => {
    const rt = await world();
    assert.equal(rt.query("unreadCount", { mailboxId: "mb-1" }), 1);
    ok(rt, "mark-thread-read", { threadId: "th-2" });
    assert.equal(rt.query("unreadCount", { mailboxId: "mb-1" }), 0);
  },
  threadsByLabel: async () => {
    const rt = await world();
    assert.deepEqual(ids(rt.query("threadsByLabel", { mailboxId: "mb-1", labelId: "lbl-work" }), "threadId"), ["th-1"], "label via message");
    ok(rt, "update-thread-labels", { threadId: "th-2", labelIds: ["lbl-work"] });
    assert.deepEqual(ids(rt.query("threadsByLabel", { mailboxId: "mb-1", labelId: "lbl-work" }), "threadId"), ["th-2", "th-1"]);
    ok(rt, "trash-thread", { threadId: "th-1" });
    assert.deepEqual(ids(rt.query("threadsByLabel", { mailboxId: "mb-1", labelId: "lbl-work" }), "threadId"), ["th-2"], "trash excluded");
  },
  searchMessages: async () => {
    const rt = await world();
    assert.deepEqual(ids(rt.query("searchMessages", { mailboxId: "mb-1", sender: "CAROL@" }), "messageId"), ["m-2", "m-1"]);
    assert.deepEqual(ids(rt.query("searchMessages", { mailboxId: "mb-1", sender: "person-dave" }), "messageId"), ["m-3"]);
    assert.deepEqual(ids(rt.query("searchMessages", { mailboxId: "mb-1", subject: "quarterly" }), "messageId"), ["m-2", "m-1"]);
    assert.deepEqual(ids(rt.query("searchMessages", { mailboxId: "mb-1", after: T2, before: NOW }), "messageId"), ["m-3", "m-2"]);
    assert.deepEqual(ids(rt.query("searchMessages", { mailboxId: "mb-1", sender: "carol", after: T2 }), "messageId"), ["m-2"]);
    assert.equal((rt.query("searchMessages", { mailboxId: "mb-1" }) as Row[]).length, 3);
    assert.throws(() => rt.query("searchMessages", { mailboxId: "mb-1", after: "last week" }), /QUERY_PARAMETER_TYPE/);
  },
  listDrafts: async () => {
    const rt = await world();
    draft(rt, "d-1");
    draft(rt, "d-2");
    consent(rt, "c-1", "send-message", ["carol@example.org"]);
    ok(rt, "send-message", { messageId: "out-1", draftId: "d-1", consentId: "c-1" });
    assert.deepEqual(ids(rt.query("listDrafts", { mailboxId: "mb-1" }), "draftId"), ["d-2"]);
  },
  messagesWithPerson: async () => {
    const rt = await world();
    assert.deepEqual(ids(rt.query("messagesWithPerson", { personId: "person-alice" }), "messageId"), ["m-3", "m-1"]);
    assert.deepEqual(ids(rt.query("messagesWithPerson", { personId: "person-erin" }), "messageId"), ["m-3"]);
    assert.deepEqual(ids(rt.query("messagesWithPerson", { personId: "person-carol" }), "messageId"), ["m-1"]);
  },
};

describe("otegami user ontology actions", () => {
  it("every action has a test case", () => {
    assert.deepEqual(Object.keys(ACTION_CASES).sort(), USER_MODEL.actions.map((a) => a.apiName).sort());
  });
  for (const [name, fn] of Object.entries(ACTION_CASES)) it(name, fn);

  it("VALIDATE_AND_EXECUTE without a VALIDATE_ONLY ticket fails closed and VALIDATE_ONLY writes nothing", async () => {
    const rt = await world();
    const params = { threadId: "th-new", mailboxId: "mb-1", subject: "New" };
    const dry = rt.apply("create-thread", "VALIDATE_ONLY", params);
    assert.equal(dry.ok, true);
    assert.equal(rt.view.get("Thread", "th-new"), undefined);
    const forged = rt.apply("create-thread", "VALIDATE_AND_EXECUTE", { ...params, subject: "Changed", validationDigest: dry.validationDigest });
    assert.match(forged.failures.join(), /VALIDATION_DIGEST_MISMATCH/);
  });

  it("kit objects are visible through the @osdk/client loopback of the legacy runtime", async () => {
    const rt = await world();
    const page = await rt.legacy.client($Objects.Thread).fetchPage();
    assert.deepEqual(page.data.map((t) => t.threadId).sort(), ["th-1", "th-2"]);
  });

  it("only send / reply / forward are external transmission, all at explicit-per-action consent scope (KOTOBA-164)", () => {
    const external = USER_MODEL.actions.filter((a) => a.externalTransmission).map((a) => a.apiName);
    assert.deepEqual(external, ["send-message", "reply-to-message", "forward-message"]);
    assert.equal(evaluateConsentScope({ reversible: false, impactScope: "external", externalTransmission: true, personalData: true }), "explicit-per-action");
  });
});

describe("otegami query types (Functions)", () => {
  it("every query type has a test case", () => {
    assert.deepEqual(Object.keys(QUERY_CASES).sort(), USER_MODEL.queries.map((q) => q.apiName).sort());
  });
  for (const [name, fn] of Object.entries(QUERY_CASES)) it(name, fn);
});

describe("synthetic fixtures (PII-free)", () => {
  it("every email address in this test file is from a reserved synthetic domain", () => {
    const src = readFileSync(new URL(import.meta.url), "utf8");
    const emails = src.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? [];
    assert.ok(emails.length > 5);
    for (const e of emails) assert.ok(isSyntheticEmail(e), `non-synthetic email in fixtures: ${e}`);
  });
});
