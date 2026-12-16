// Otegami (Mail) user ontology: user mail data only. Repository-management types live in repo-meta.mts.
// Otehon for shape: Palantir OSDK (@osdk/maker object / link / action types, @osdk/client query types).
// MailBinding (Mailbox / Address) is declared by the hand-written defineObject in ontology.mts and reused here.
import { GREEN_CROSS_POLICY } from "./constants.mts";
import {
  NOW,
  normalizeEmail,
  type ActionContext,
  type ActionSpec,
  type ExternalObjectSpec,
  type LinkSpec,
  type ObjectSpec,
  type QuerySpec,
  type SideEdit,
  type StoredRecord,
  type UserModel,
} from "./oac-kit.mts";

const id = { kind: "string", required: true } as const;
const created = { kind: "timestamp", system: true } as const;
const updated = { kind: "timestamp", system: true } as const;
const mailbox = { kind: "string", required: true, ref: "MailBinding" } as const;

export const FOLDERS = ["inbox", "archived", "trashed", "spam"] as const;
export const DIRECTIONS = ["inbound", "outbound"] as const;
export const DELIVERY_STATES = ["received", "queued", "sent", "failed"] as const;
export const DRAFT_STATES = ["editing", "sent", "discarded"] as const;
export const LABEL_KINDS = ["system", "user"] as const;
export const LABEL_VISIBILITY = ["show", "hide", "show-if-unread"] as const;
export const CONSENT_STATES = ["granted", "used", "revoked"] as const;
export const TRANSMISSION_ACTIONS = ["send-message", "reply-to-message", "forward-message"] as const;
export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;

export const OBJECTS: readonly ObjectSpec[] = [
  {
    apiName: "MailBinding",
    displayName: "Mail Binding",
    pluralDisplayName: "Mail Bindings",
    description: "Mailbox / address: authenticated alias address bound to a holder DID (declared in ontology.mts).",
    primaryKey: "bindingId",
    title: "aliasAddress",
    declaredInOntology: true,
    properties: {
      bindingId: id,
      aliasAddress: { kind: "string", required: true, format: "email" },
      holderDid: { kind: "string", required: true },
      credentialKeyFingerprint: { kind: "string", required: true },
      isActive: { kind: "boolean", required: true },
      egressPermitted: { kind: "boolean", system: true },
      dryRunVerified: { kind: "boolean", system: true },
      executionMode: { kind: "string", system: true },
      validationDigest: { kind: "string", system: true },
      status: { kind: "string", system: true },
      boundAt: { kind: "timestamp", required: true },
    },
  },
  {
    apiName: "Label",
    displayName: "Label",
    pluralDisplayName: "Labels",
    description: "A Gmail-style label on threads and messages. System labels (Inbox, Sent, ...) are provisioned by the app and immutable.",
    primaryKey: "labelId",
    title: "name",
    properties: {
      labelId: id,
      mailboxId: mailbox,
      name: { kind: "string", required: true },
      kind: { kind: "string", required: true, enum: LABEL_KINDS },
      color: { kind: "string" },
      visibility: { kind: "string", required: true, enum: LABEL_VISIBILITY },
      createdAt: created,
      updatedAt: updated,
    },
  },
  {
    apiName: "Thread",
    displayName: "Thread",
    pluralDisplayName: "Threads",
    description: "A conversation: messages sharing a subject chain in one mailbox.",
    primaryKey: "threadId",
    title: "subject",
    properties: {
      threadId: id,
      mailboxId: mailbox,
      subject: { kind: "string", required: true },
      labelIds: { kind: "string", array: true, ref: "Label" },
      folder: { kind: "string", enum: FOLDERS, system: true },
      lastMessageAt: { kind: "timestamp", system: true },
      createdAt: created,
      updatedAt: updated,
    },
  },
  {
    apiName: "Message",
    displayName: "Message",
    pluralDisplayName: "Messages",
    description: "One email. Sender and recipients reference renrakusaki.Person; the body is content-addressed (no plaintext in the ontology).",
    primaryKey: "messageId",
    title: "subject",
    properties: {
      messageId: id,
      mailboxId: mailbox,
      threadId: { kind: "string", required: true, ref: "Thread" },
      direction: { kind: "string", required: true, enum: DIRECTIONS, system: true },
      deliveryState: { kind: "string", required: true, enum: DELIVERY_STATES, system: true },
      senderPersonId: { kind: "string", ref: "renrakusaki.Person" },
      senderAddress: { kind: "string", required: true, format: "email" },
      recipientPersonIds: { kind: "string", array: true, ref: "renrakusaki.Person" },
      toAddresses: { kind: "string", array: true, required: true, format: "email" },
      ccAddresses: { kind: "string", array: true, format: "email" },
      subject: { kind: "string", required: true },
      snippet: { kind: "string" },
      bodyCid: { kind: "string", format: "cid" },
      labelIds: { kind: "string", array: true, ref: "Label" },
      isRead: { kind: "boolean", system: true },
      isStarred: { kind: "boolean" },
      folder: { kind: "string", enum: FOLDERS, system: true },
      draftId: { kind: "string", ref: "Draft", description: "Draft this message was sent from (outbound only)." },
      inReplyToMessageId: { kind: "string", ref: "Message" },
      forwardedFromMessageId: { kind: "string", ref: "Message" },
      consentId: { kind: "string", ref: "TransmissionConsent", description: "KOTOBA-164 consent authorising this outbound transmission." },
      messageAt: { kind: "timestamp", required: true },
      createdAt: created,
      updatedAt: updated,
    },
  },
  {
    apiName: "Draft",
    displayName: "Draft",
    pluralDisplayName: "Drafts",
    description: "A message being composed. Sending consumes the draft.",
    primaryKey: "draftId",
    title: "subject",
    properties: {
      draftId: id,
      mailboxId: mailbox,
      threadId: { kind: "string", ref: "Thread" },
      replyToMessageId: { kind: "string", ref: "Message" },
      toPersonIds: { kind: "string", array: true, ref: "renrakusaki.Person" },
      toAddresses: { kind: "string", array: true, format: "email" },
      ccAddresses: { kind: "string", array: true, format: "email" },
      subject: { kind: "string" },
      bodyCid: { kind: "string", format: "cid" },
      signatureId: { kind: "string", ref: "Signature" },
      state: { kind: "string", enum: DRAFT_STATES, system: true },
      createdAt: created,
      updatedAt: updated,
    },
  },
  {
    apiName: "Attachment",
    displayName: "Attachment",
    pluralDisplayName: "Attachments",
    description: "A file attached to a message or draft. Bytes live in hozon (hozon.File); this holds metadata only.",
    primaryKey: "attachmentId",
    title: "filename",
    properties: {
      attachmentId: id,
      messageId: { kind: "string", ref: "Message" },
      draftId: { kind: "string", ref: "Draft" },
      fileId: { kind: "string", required: true, ref: "hozon.File" },
      filename: { kind: "string", required: true },
      mimeType: { kind: "string", required: true, format: "mime" },
      sizeBytes: { kind: "integer", required: true },
      sha256: { kind: "string", required: true, format: "sha256" },
      createdAt: created,
      updatedAt: updated,
    },
  },
  {
    apiName: "Signature",
    displayName: "Signature",
    pluralDisplayName: "Signatures",
    description: "A reusable signature for a mailbox. At most one default per mailbox.",
    primaryKey: "signatureId",
    title: "name",
    properties: {
      signatureId: id,
      mailboxId: mailbox,
      name: { kind: "string", required: true },
      contentCid: { kind: "string", required: true, format: "cid" },
      isDefault: { kind: "boolean", required: true },
      createdAt: created,
      updatedAt: updated,
    },
  },
  {
    apiName: "MailFilter",
    displayName: "Mail Filter",
    pluralDisplayName: "Mail Filters",
    description:
      "A Gmail-style filter: criteria plus actions applied to incoming mail. Forwarding is deliberately not a filter action (external transmission needs per-message consent).",
    primaryKey: "filterId",
    title: "filterId",
    properties: {
      filterId: id,
      mailboxId: mailbox,
      criteriaFrom: { kind: "string" },
      criteriaTo: { kind: "string" },
      criteriaSubject: { kind: "string" },
      criteriaHasWords: { kind: "string" },
      criteriaHasAttachment: { kind: "boolean" },
      addLabelIds: { kind: "string", array: true, ref: "Label" },
      archive: { kind: "boolean" },
      markRead: { kind: "boolean" },
      star: { kind: "boolean" },
      trash: { kind: "boolean" },
      isEnabled: { kind: "boolean", required: true },
      createdAt: created,
      updatedAt: updated,
    },
  },
  {
    apiName: "TransmissionConsent",
    displayName: "Transmission Consent",
    pluralDisplayName: "Transmission Consents",
    description: "The user's explicit, single-use consent (KOTOBA-164) for one outbound message to an exact recipient set.",
    primaryKey: "consentId",
    title: "consentId",
    properties: {
      consentId: id,
      mailboxId: mailbox,
      actionScope: { kind: "string", required: true, enum: TRANSMISSION_ACTIONS },
      recipientSetSha256: { kind: "string", required: true, format: "sha256" },
      expiresAt: { kind: "timestamp", required: true },
      state: { kind: "string", enum: CONSENT_STATES, system: true },
      createdAt: created,
      updatedAt: updated,
    },
  },
];

/** Sibling-app types referenced by api name; never copied into this ontology. */
export const EXTERNAL_OBJECTS: readonly ExternalObjectSpec[] = [
  {
    apiName: "renrakusaki.Person",
    repo: "network-awai/app-renrakusaki",
    displayName: "Person",
    pluralDisplayName: "People",
    primaryKey: "personId",
    title: "personId",
    properties: { personId: "string" },
    verificationState: "confirmed",
  },
  {
    apiName: "hozon.File",
    repo: "network-awai/app-hozon",
    displayName: "File",
    pluralDisplayName: "Files",
    primaryKey: "fileId",
    title: "fileId",
    properties: { fileId: "string" },
    verificationState: "hypothesis",
  },
];

const link = (apiName: string, one: string, many: string, foreignKey: string, oneToManyName: string, manyToOneName: string): LinkSpec => ({
  apiName,
  one,
  many,
  foreignKey,
  oneToManyName,
  manyToOneName,
});

export const LINKS: readonly LinkSpec[] = [
  link("mailbox-threads", "MailBinding", "Thread", "mailboxId", "threads", "mailbox"),
  link("mailbox-messages", "MailBinding", "Message", "mailboxId", "messages", "mailbox"),
  link("mailbox-labels", "MailBinding", "Label", "mailboxId", "labels", "mailbox"),
  link("mailbox-drafts", "MailBinding", "Draft", "mailboxId", "drafts", "mailbox"),
  link("mailbox-signatures", "MailBinding", "Signature", "mailboxId", "signatures", "mailbox"),
  link("mailbox-filters", "MailBinding", "MailFilter", "mailboxId", "filters", "mailbox"),
  link("mailbox-consents", "MailBinding", "TransmissionConsent", "mailboxId", "consents", "mailbox"),
  link("thread-messages", "Thread", "Message", "threadId", "messages", "thread"),
  link("thread-drafts", "Thread", "Draft", "threadId", "drafts", "thread"),
  link("message-replies", "Message", "Message", "inReplyToMessageId", "replies", "inReplyTo"),
  link("message-forwards", "Message", "Message", "forwardedFromMessageId", "forwards", "forwardedFrom"),
  link("message-attachments", "Message", "Attachment", "messageId", "attachments", "message"),
  link("draft-attachments", "Draft", "Attachment", "draftId", "attachments", "draft"),
  link("draft-sent-messages", "Draft", "Message", "draftId", "sentMessages", "draft"),
  link("draft-reply-to", "Message", "Draft", "replyToMessageId", "replyDrafts", "replyTo"),
  link("signature-drafts", "Signature", "Draft", "signatureId", "drafts", "signature"),
  link("consent-messages", "TransmissionConsent", "Message", "consentId", "messages", "consent"),
  link("person-sent-messages", "renrakusaki.Person", "Message", "senderPersonId", "sentMessages", "senderPerson"),
  link("file-attachments", "hozon.File", "Attachment", "fileId", "mailAttachments", "file"),
];

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------
const pkOf = (objectType: string) => OBJECTS.find((o) => o.apiName === objectType)!.primaryKey;

function sameMailbox(ctx: ActionContext, objectType: string, field: string): string[] {
  const refId = ctx.params[field];
  if (refId === undefined || refId === null) return [];
  const mailboxId = ctx.params.mailboxId ?? ctx.existing?.mailboxId;
  const ids = Array.isArray(refId) ? refId : [refId];
  return ids
    .map((rid) => ctx.store.get(objectType, String(rid)))
    .filter((r): r is StoredRecord => Boolean(r) && r!.mailboxId !== mailboxId)
    .map((r) => `CROSS_MAILBOX_REFERENCE: "${field}" -> ${objectType}(${String(r[pkOf(objectType)])}) belongs to another mailbox`);
}

function activeMailbox(ctx: ActionContext): string[] {
  const mb = ctx.store.get("MailBinding", String(ctx.params.mailboxId ?? ctx.existing?.mailboxId ?? ""));
  return mb && mb.isActive !== true ? [`MAILBOX_INACTIVE: MailBinding(${String(mb.bindingId)})`] : [];
}

function notSystemLabel(ctx: ActionContext): string[] {
  return ctx.existing?.kind === "system" ? [`SYSTEM_LABEL_IMMUTABLE: Label(${String(ctx.params.labelId)})`] : [];
}

function uniqueLabelName(ctx: ActionContext): string[] {
  const name = ctx.params.name;
  if (typeof name !== "string") return [];
  const mailboxId = ctx.params.mailboxId ?? ctx.existing?.mailboxId;
  const dup = ctx.store
    .list("Label")
    .some((l) => l.mailboxId === mailboxId && l.labelId !== ctx.params.labelId && String(l.name).toLowerCase() === name.toLowerCase());
  return dup ? [`DUPLICATE_LABEL_NAME: "${name}"`] : [];
}

function editingDraft(ctx: ActionContext, draftId: unknown): string[] {
  const d = ctx.store.get("Draft", String(draftId ?? ""));
  if (!d) return [];
  return d.state === "editing" ? [] : [`DRAFT_NOT_EDITING: Draft(${String(draftId)}) is ${String(d.state)}`];
}

function messagesOfThread(ctx: ActionContext, threadId: unknown): StoredRecord[] {
  return ctx.store.list("Message").filter((m) => m.threadId === threadId);
}

const setOnThreadMessages = (set: Record<string, unknown>) => (ctx: ActionContext): SideEdit[] =>
  messagesOfThread(ctx, ctx.params.threadId).map((m) => ({ type: "modify", objectType: "Message", primaryKey: String(m.messageId), set }));

/** Fields of an outbound message derived from the draft being sent. */
function fromDraft(ctx: ActionContext): Record<string, unknown> {
  const d = ctx.store.get("Draft", String(ctx.params.draftId ?? ""));
  if (!d) return {};
  const mb = ctx.store.get("MailBinding", String(d.mailboxId));
  const replied = d.replyToMessageId ? ctx.store.get("Message", String(d.replyToMessageId)) : undefined;
  return {
    mailboxId: d.mailboxId,
    threadId: d.threadId ?? replied?.threadId,
    senderAddress: mb?.aliasAddress,
    recipientPersonIds: d.toPersonIds,
    toAddresses: d.toAddresses,
    ccAddresses: d.ccAddresses,
    subject: d.subject,
    bodyCid: d.bodyCid,
    inReplyToMessageId: d.replyToMessageId,
  };
}

function outboundRule(kind: "send" | "reply" | "forward") {
  return (ctx: ActionContext): string[] => {
    const failures = [...editingDraft(ctx, ctx.params.draftId), ...activeMailbox(ctx)];
    const d = ctx.store.get("Draft", String(ctx.params.draftId ?? ""));
    if (!d) return [`OBJECT_NOT_FOUND: Draft(${String(ctx.params.draftId)})`];
    if (!ctx.params.threadId) failures.push("DRAFT_HAS_NO_THREAD: set threadId or replyToMessageId on the draft");
    const to = (ctx.params.toAddresses as string[] | undefined) ?? [];
    const cc = (ctx.params.ccAddresses as string[] | undefined) ?? [];
    if (to.length === 0) failures.push("NO_RECIPIENTS: draft has no To addresses");
    if (to.length + cc.length > GREEN_CROSS_POLICY.maxRecipients) failures.push(`TOO_MANY_RECIPIENTS: max ${GREEN_CROSS_POLICY.maxRecipients}`);
    if (!ctx.params.subject) failures.push("MISSING_SUBJECT: draft has no subject");
    if (kind === "reply" && !d.replyToMessageId) failures.push("NOT_A_REPLY: draft has no replyToMessageId");
    if (kind !== "reply" && d.replyToMessageId) failures.push("DRAFT_IS_A_REPLY: use reply-to-message");
    if (kind === "forward") {
      const src = ctx.store.get("Message", String(ctx.params.forwardedFromMessageId ?? ""));
      if (!src) failures.push("FORWARD_SOURCE_REQUIRED: forwardedFromMessageId");
      else if (src.mailboxId !== ctx.params.mailboxId) failures.push("CROSS_MAILBOX_REFERENCE: forwarded message belongs to another mailbox");
    }
    return failures;
  };
}

function outboundSideEdits(ctx: ActionContext & { record: Readonly<Record<string, unknown>> }): SideEdit[] {
  const draftId = String(ctx.params.draftId);
  return [
    { type: "modify", objectType: "Draft", primaryKey: draftId, set: { state: "sent" } },
    { type: "modify", objectType: "Thread", primaryKey: String(ctx.record.threadId), set: { lastMessageAt: NOW, folder: "inbox" } },
    ...ctx.store
      .list("Attachment")
      .filter((a) => a.draftId === draftId)
      .map((a): SideEdit => ({ type: "modify", objectType: "Attachment", primaryKey: String(a.attachmentId), set: { messageId: ctx.params.messageId } })),
  ];
}

const OUTBOUND_SET = { direction: "outbound", deliveryState: "queued", isRead: true, folder: "inbox", messageAt: NOW } as const;
const recipients = { recipientParams: ["toAddresses", "ccAddresses"], reversible: false, personalData: true } as const;

const crud = (
  objectType: string,
  noun: string,
  opts: { createRule?: ActionSpec["rule"]; updateRule?: ActionSpec["rule"]; deleteRule?: ActionSpec["rule"]; updatable?: readonly string[]; createSet?: Record<string, unknown>; createSideEdits?: ActionSpec["sideEdits"]; updateSideEdits?: ActionSpec["sideEdits"]; deleteSideEdits?: ActionSpec["sideEdits"] } = {},
): ActionSpec[] => [
  { apiName: `create-${noun}`, displayName: `Create ${objectType}`, description: `Create a ${objectType}.`, kind: "create", objectType, set: opts.createSet, rule: opts.createRule, sideEdits: opts.createSideEdits },
  { apiName: `update-${noun}`, displayName: `Update ${objectType}`, description: `Change a ${objectType}.`, kind: "modify", objectType, params: opts.updatable, rule: opts.updateRule, sideEdits: opts.updateSideEdits },
  { apiName: `delete-${noun}`, displayName: `Delete ${objectType}`, description: `Delete a ${objectType}.`, kind: "delete", objectType, rule: opts.deleteRule, sideEdits: opts.deleteSideEdits },
];

function clearOtherDefaults(ctx: ActionContext & { record: Readonly<Record<string, unknown>> }): SideEdit[] {
  if (ctx.record.isDefault !== true) return [];
  return ctx.store
    .list("Signature")
    .filter((s) => s.mailboxId === ctx.record.mailboxId && s.signatureId !== ctx.record.signatureId && s.isDefault === true)
    .map((s) => ({ type: "modify", objectType: "Signature", primaryKey: String(s.signatureId), set: { isDefault: false } }));
}

function filterShape(ctx: ActionContext): string[] {
  const merged = { ...(ctx.existing ?? {}), ...ctx.params };
  const hasCriterion = ["criteriaFrom", "criteriaTo", "criteriaSubject", "criteriaHasWords"].some((k) => typeof merged[k] === "string" && merged[k] !== "") ||
    merged.criteriaHasAttachment === true;
  const hasAction = ["archive", "markRead", "star", "trash"].some((k) => merged[k] === true) || ((merged.addLabelIds as unknown[] | undefined)?.length ?? 0) > 0;
  return [
    ...(hasCriterion ? [] : ["FILTER_NEEDS_CRITERION: set at least one criteria* field"]),
    ...(hasAction ? [] : ["FILTER_NEEDS_ACTION: set at least one action"]),
    ...sameMailbox(ctx, "Label", "addLabelIds"),
  ];
}

function removeLabelEverywhere(ctx: ActionContext): SideEdit[] {
  const labelId = ctx.params.labelId;
  const strip = (objectType: string, field: string) =>
    ctx.store
      .list(objectType)
      .filter((r) => Array.isArray(r[field]) && (r[field] as unknown[]).includes(labelId))
      .map((r): SideEdit => ({
        type: "modify",
        objectType,
        primaryKey: String(r[pkOf(objectType)]),
        set: { [field]: (r[field] as unknown[]).filter((l) => l !== labelId) },
      }));
  return [...strip("Thread", "labelIds"), ...strip("Message", "labelIds"), ...strip("MailFilter", "addLabelIds")];
}

const MAILBOX_DEPENDENTS = ["Thread", "Message", "Label", "Draft", "Signature", "MailFilter", "TransmissionConsent"] as const;

export const ACTIONS: readonly ActionSpec[] = [
  // Mailbox / Address (MailBinding is created by the governed register-mail-binding action in ontology.mts).
  {
    apiName: "update-mail-binding",
    displayName: "Update Mailbox",
    description: "Activate or deactivate a mailbox address.",
    kind: "modify",
    objectType: "MailBinding",
    params: ["isActive"],
    requiredParams: ["isActive"],
  },
  {
    apiName: "delete-mail-binding",
    displayName: "Delete Mailbox",
    description: "Delete a mailbox address that no longer holds any mail data.",
    kind: "delete",
    objectType: "MailBinding",
    rule: (ctx) => {
      const bid = ctx.params.bindingId;
      const n =
        MAILBOX_DEPENDENTS.reduce((acc, t) => acc + ctx.store.list(t).filter((r) => r.mailboxId === bid).length, 0) +
        ctx.store.list("PrivateMailEnvelope").filter((e) => e.bindingId === bid).length;
      return n > 0 ? [`HAS_DEPENDENTS: MailBinding(${String(bid)}) still holds ${n} records`] : [];
    },
  },
  // Labels
  ...crud("Label", "label", {
    createRule: (ctx) => [
      ...(ctx.params.kind === "system" ? ["SYSTEM_LABEL_RESERVED: system labels are provisioned by the app"] : []),
      ...uniqueLabelName(ctx),
    ],
    updatable: ["name", "color", "visibility"],
    updateRule: (ctx) => [...notSystemLabel(ctx), ...uniqueLabelName(ctx)],
    deleteRule: notSystemLabel,
    deleteSideEdits: removeLabelEverywhere,
  }),
  // Threads
  {
    apiName: "create-thread",
    displayName: "Create Thread",
    description: "Start a conversation in a mailbox.",
    kind: "create",
    objectType: "Thread",
    set: { folder: "inbox" },
    rule: (ctx) => [...activeMailbox(ctx), ...sameMailbox(ctx, "Label", "labelIds")],
  },
  {
    apiName: "update-thread-labels",
    displayName: "Update Thread Labels",
    description: "Replace the labels on a thread.",
    kind: "modify",
    objectType: "Thread",
    params: ["labelIds"],
    requiredParams: ["labelIds"],
    rule: (ctx) => sameMailbox(ctx, "Label", "labelIds"),
  },
  {
    apiName: "archive-thread",
    displayName: "Archive Thread",
    description: "Remove a thread from the inbox (reversible with move-thread-to-inbox).",
    kind: "modify",
    objectType: "Thread",
    params: [],
    set: { folder: "archived" },
    rule: (ctx) => (ctx.existing?.folder === "inbox" ? [] : [`NOT_IN_INBOX: thread is ${String(ctx.existing?.folder)}`]),
    sideEdits: setOnThreadMessages({ folder: "archived" }),
  },
  {
    apiName: "trash-thread",
    displayName: "Trash Thread",
    description: "Move a thread and its messages to the trash.",
    kind: "modify",
    objectType: "Thread",
    params: [],
    set: { folder: "trashed" },
    rule: (ctx) => (ctx.existing?.folder === "trashed" ? ["ALREADY_TRASHED"] : []),
    sideEdits: setOnThreadMessages({ folder: "trashed" }),
  },
  {
    apiName: "move-thread-to-inbox",
    displayName: "Move Thread to Inbox",
    description: "Un-archive or restore a thread from trash or spam.",
    kind: "modify",
    objectType: "Thread",
    params: [],
    set: { folder: "inbox" },
    rule: (ctx) => (ctx.existing?.folder === "inbox" ? ["ALREADY_IN_INBOX"] : []),
    sideEdits: setOnThreadMessages({ folder: "inbox" }),
  },
  {
    apiName: "mark-thread-read",
    displayName: "Mark Thread Read",
    description: "Mark every message in a thread as read.",
    kind: "modify",
    objectType: "Thread",
    params: [],
    sideEdits: setOnThreadMessages({ isRead: true }),
  },
  {
    apiName: "delete-thread",
    displayName: "Delete Thread Forever",
    description: "Permanently delete a trashed thread with its messages and their attachments.",
    kind: "delete",
    objectType: "Thread",
    rule: (ctx) => (ctx.existing?.folder === "trashed" ? [] : ["NOT_TRASHED: only trashed threads can be deleted forever"]),
    sideEdits: (ctx) => {
      const messages = messagesOfThread(ctx, ctx.params.threadId);
      const ids = new Set(messages.map((m) => m.messageId));
      return [
        ...ctx.store.list("Attachment").filter((a) => ids.has(a.messageId)).map((a): SideEdit => ({ type: "delete", objectType: "Attachment", primaryKey: String(a.attachmentId) })),
        ...messages.map((m): SideEdit => ({ type: "delete", objectType: "Message", primaryKey: String(m.messageId) })),
      ];
    },
  },
  // Messages
  {
    apiName: "record-inbound-message",
    displayName: "Record Inbound Message",
    description: "Store a received message in a thread (the host has already accepted it from the network).",
    kind: "create",
    objectType: "Message",
    params: ["mailboxId", "threadId", "senderPersonId", "senderAddress", "recipientPersonIds", "toAddresses", "ccAddresses", "subject", "snippet", "bodyCid", "labelIds", "isStarred", "messageAt"],
    set: { direction: "inbound", deliveryState: "received", isRead: false, folder: "inbox" },
    rule: (ctx) => [...activeMailbox(ctx), ...sameMailbox(ctx, "Thread", "threadId"), ...sameMailbox(ctx, "Label", "labelIds")],
    sideEdits: (ctx) => {
      const thread = ctx.store.get("Thread", String(ctx.record.threadId));
      const later = !thread?.lastMessageAt || String(ctx.record.messageAt) > String(thread.lastMessageAt);
      return [{ type: "modify", objectType: "Thread", primaryKey: String(ctx.record.threadId), set: { folder: "inbox", ...(later ? { lastMessageAt: ctx.record.messageAt } : {}) } }];
    },
  },
  {
    apiName: "send-message",
    displayName: "Send Message",
    description: "Send a composed draft. The message is queued for the host to deliver; the draft is consumed.",
    kind: "create",
    objectType: "Message",
    params: ["draftId", "consentId"],
    set: OUTBOUND_SET,
    derive: fromDraft,
    externalTransmission: recipients,
    rule: outboundRule("send"),
    sideEdits: outboundSideEdits,
  },
  {
    apiName: "reply-to-message",
    displayName: "Reply to Message",
    description: "Send a reply draft into the replied message's thread.",
    kind: "create",
    objectType: "Message",
    params: ["draftId", "consentId"],
    set: OUTBOUND_SET,
    derive: fromDraft,
    externalTransmission: recipients,
    rule: outboundRule("reply"),
    sideEdits: outboundSideEdits,
  },
  {
    apiName: "forward-message",
    displayName: "Forward Message",
    description: "Forward an existing message to new recipients using a draft for the cover note.",
    kind: "create",
    objectType: "Message",
    params: ["draftId", "consentId", "forwardedFromMessageId"],
    set: OUTBOUND_SET,
    derive: fromDraft,
    externalTransmission: recipients,
    rule: outboundRule("forward"),
    sideEdits: outboundSideEdits,
  },
  {
    apiName: "mark-message-read",
    displayName: "Mark Message Read",
    description: "Mark one message as read.",
    kind: "modify",
    objectType: "Message",
    params: [],
    set: { isRead: true },
  },
  {
    apiName: "mark-message-unread",
    displayName: "Mark Message Unread",
    description: "Mark one message as unread.",
    kind: "modify",
    objectType: "Message",
    params: [],
    set: { isRead: false },
  },
  {
    apiName: "update-message-labels",
    displayName: "Update Message Labels",
    description: "Replace the labels and star on a message.",
    kind: "modify",
    objectType: "Message",
    params: ["labelIds", "isStarred"],
    rule: (ctx) => sameMailbox(ctx, "Label", "labelIds"),
  },
  {
    apiName: "archive-message",
    displayName: "Archive Message",
    description: "Remove one message from the inbox.",
    kind: "modify",
    objectType: "Message",
    params: [],
    set: { folder: "archived" },
  },
  {
    apiName: "trash-message",
    displayName: "Trash Message",
    description: "Move one message to the trash.",
    kind: "modify",
    objectType: "Message",
    params: [],
    set: { folder: "trashed" },
  },
  {
    apiName: "delete-message",
    displayName: "Delete Message Forever",
    description: "Permanently delete a trashed message and its attachments.",
    kind: "delete",
    objectType: "Message",
    rule: (ctx) => (ctx.existing?.folder === "trashed" ? [] : ["NOT_TRASHED: only trashed messages can be deleted forever"]),
    sideEdits: (ctx) =>
      ctx.store.list("Attachment").filter((a) => a.messageId === ctx.params.messageId).map((a): SideEdit => ({ type: "delete", objectType: "Attachment", primaryKey: String(a.attachmentId) })),
  },
  // Drafts
  ...crud("Draft", "draft", {
    createSet: { state: "editing" },
    createRule: (ctx) => [
      ...activeMailbox(ctx),
      ...sameMailbox(ctx, "Thread", "threadId"),
      ...sameMailbox(ctx, "Message", "replyToMessageId"),
      ...sameMailbox(ctx, "Signature", "signatureId"),
    ],
    updatable: ["threadId", "replyToMessageId", "toPersonIds", "toAddresses", "ccAddresses", "subject", "bodyCid", "signatureId"],
    updateRule: (ctx) => [
      ...editingDraft(ctx, ctx.params.draftId),
      ...sameMailbox(ctx, "Thread", "threadId"),
      ...sameMailbox(ctx, "Message", "replyToMessageId"),
      ...sameMailbox(ctx, "Signature", "signatureId"),
    ],
    deleteRule: (ctx) => (ctx.existing?.state === "sent" ? ["DRAFT_ALREADY_SENT: sent drafts are kept with their message"] : []),
    deleteSideEdits: (ctx) =>
      ctx.store.list("Attachment").filter((a) => a.draftId === ctx.params.draftId).map((a): SideEdit => ({ type: "delete", objectType: "Attachment", primaryKey: String(a.attachmentId) })),
  }),
  // Attachments
  {
    apiName: "add-attachment",
    displayName: "Add Attachment",
    description: "Attach a hozon file to a draft (or record an inbound message attachment).",
    kind: "create",
    objectType: "Attachment",
    rule: (ctx) => {
      const failures: string[] = [];
      const onMessage = ctx.params.messageId !== undefined;
      const onDraft = ctx.params.draftId !== undefined;
      if (onMessage === onDraft) failures.push("ATTACHMENT_TARGET: set exactly one of messageId or draftId");
      if (onDraft) failures.push(...editingDraft(ctx, ctx.params.draftId));
      if (onMessage && ctx.store.get("Message", String(ctx.params.messageId))?.direction !== "inbound") {
        failures.push("ATTACHMENT_ON_SENT_MESSAGE: attach to the draft before sending");
      }
      if (Number(ctx.params.sizeBytes) <= 0 || Number(ctx.params.sizeBytes) > MAX_ATTACHMENT_BYTES) failures.push(`ATTACHMENT_SIZE: 1..${MAX_ATTACHMENT_BYTES} bytes`);
      if (/[\\/]/.test(String(ctx.params.filename)) || String(ctx.params.filename).trim() === "") failures.push("ATTACHMENT_FILENAME: no path separators");
      return failures;
    },
  },
  {
    apiName: "rename-attachment",
    displayName: "Rename Attachment",
    description: "Rename an attachment on a draft.",
    kind: "modify",
    objectType: "Attachment",
    params: ["filename"],
    requiredParams: ["filename"],
    rule: (ctx) => [
      ...(ctx.existing?.draftId ? editingDraft(ctx, ctx.existing.draftId) : ["ATTACHMENT_LOCKED: only draft attachments can be renamed"]),
      ...(/[\\/]/.test(String(ctx.params.filename)) ? ["ATTACHMENT_FILENAME: no path separators"] : []),
    ],
  },
  {
    apiName: "remove-attachment",
    displayName: "Remove Attachment",
    description: "Remove an attachment from a draft.",
    kind: "delete",
    objectType: "Attachment",
    rule: (ctx) => (ctx.existing?.draftId && !ctx.existing.messageId ? editingDraft(ctx, ctx.existing.draftId) : ["ATTACHMENT_LOCKED: sent or received attachments are removed with their message"]),
  },
  // Signatures
  ...crud("Signature", "signature", {
    createRule: activeMailbox,
    updatable: ["name", "contentCid", "isDefault"],
    createSideEdits: clearOtherDefaults,
    updateSideEdits: clearOtherDefaults,
    deleteSideEdits: (ctx) =>
      ctx.store.list("Draft").filter((d) => d.signatureId === ctx.params.signatureId).map((d): SideEdit => ({ type: "modify", objectType: "Draft", primaryKey: String(d.draftId), set: { signatureId: undefined } })),
  }),
  // Filters (Gmail filters)
  ...crud("MailFilter", "mail-filter", {
    createRule: filterShape,
    updatable: ["criteriaFrom", "criteriaTo", "criteriaSubject", "criteriaHasWords", "criteriaHasAttachment", "addLabelIds", "archive", "markRead", "star", "trash", "isEnabled"],
    updateRule: filterShape,
  }),
  // Consent (KOTOBA-164)
  {
    apiName: "grant-transmission-consent",
    displayName: "Grant Transmission Consent",
    description: "Record the user's explicit single-use consent for one outbound message to an exact recipient set (KOTOBA-164).",
    kind: "create",
    objectType: "TransmissionConsent",
    set: { state: "granted" },
    rule: (ctx) => [...activeMailbox(ctx), ...(Date.parse(String(ctx.params.expiresAt)) <= Date.parse(ctx.now) ? ["CONSENT_ALREADY_EXPIRED"] : [])],
  },
  {
    apiName: "revoke-transmission-consent",
    displayName: "Revoke Transmission Consent",
    description: "Withdraw an unused transmission consent.",
    kind: "modify",
    objectType: "TransmissionConsent",
    params: [],
    set: { state: "revoked" },
    rule: (ctx) => (ctx.existing?.state === "granted" ? [] : [`CONSENT_NOT_ACTIVE: state=${String(ctx.existing?.state)}`]),
  },
];

const mailboxParam = { mailboxId: { type: "string", required: true, description: "MailBinding (mailbox) primary key" } } as const;

export const QUERIES: readonly QuerySpec[] = [
  {
    apiName: "unreadThreads",
    displayName: "Unread Threads",
    description: "Inbox threads with at least one unread message, newest first.",
    version: "1.0.0",
    parameters: mailboxParam,
    output: { objectSet: "Thread" },
  },
  {
    apiName: "unreadCount",
    displayName: "Unread Count",
    description: "Number of unread inbox threads in a mailbox.",
    version: "1.0.0",
    parameters: mailboxParam,
    output: { type: "integer" },
  },
  {
    apiName: "threadsByLabel",
    displayName: "Threads by Label",
    description: "Threads carrying a label (on the thread or any of its messages), excluding trash, newest first.",
    version: "1.0.0",
    parameters: { ...mailboxParam, labelId: { type: "string", required: true, description: "Label primary key" } },
    output: { objectSet: "Thread" },
  },
  {
    apiName: "searchMessages",
    displayName: "Search Messages",
    description: "Messages matching sender (address substring or renrakusaki person id), subject substring and a date range, excluding trash, newest first.",
    version: "1.0.0",
    parameters: {
      ...mailboxParam,
      sender: { type: "string", required: false, description: "Sender address substring or renrakusaki.Person id" },
      subject: { type: "string", required: false, description: "Case-insensitive subject substring" },
      after: { type: "timestamp", required: false, description: "Inclusive lower bound on messageAt" },
      before: { type: "timestamp", required: false, description: "Exclusive upper bound on messageAt" },
    },
    output: { objectSet: "Message" },
  },
  {
    apiName: "listDrafts",
    displayName: "Drafts",
    description: "Drafts still being edited, most recently changed first.",
    version: "1.0.0",
    parameters: mailboxParam,
    output: { objectSet: "Draft" },
  },
  {
    apiName: "messagesWithPerson",
    displayName: "Messages with Person",
    description: "Messages where a renrakusaki.Person is the sender or a recipient (cross-app traversal for array references).",
    version: "1.0.0",
    parameters: { personId: { type: "string", required: true, description: "renrakusaki.Person primary key" } },
    output: { objectSet: "Message" },
  },
];

export const USER_MODEL: UserModel = {
  namespace: "otegami",
  objects: OBJECTS,
  externalObjects: EXTERNAL_OBJECTS,
  links: LINKS,
  actions: ACTIONS,
  queries: QUERIES,
};

export { normalizeEmail };
