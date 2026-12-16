export {
  addAttachment,
  archiveMessage,
  archiveThread,
  createDraft,
  createLabel,
  createMailFilter,
  createSignature,
  createThread,
  deleteDraft,
  deleteLabel,
  deleteMailBinding,
  deleteMailFilter,
  deleteMessage,
  deleteSignature,
  deleteThread,
  forwardMessage,
  grantTransmissionConsent,
  markMessageRead,
  markMessageUnread,
  markThreadRead,
  moveThreadToInbox,
  recordInboundMessage,
  recordPrivateMailEnvelope,
  recordRevocationReceipt,
  registerDeliveryAuthoritySnapshot,
  registerMailBinding,
  registerMailRouteRule,
  removeAttachment,
  renameAttachment,
  replyToMessage,
  revokeTransmissionConsent,
  sendMessage,
  trashMessage,
  trashThread,
  updateDraft,
  updateLabel,
  updateMailBinding,
  updateMailFilter,
  updateMessageLabels,
  updateSignature,
  updateThreadLabels,
} from './ontology/actions.js';
export * as $Actions from './ontology/actions.js';
export {} from './ontology/agents.js';
export * as $Agents from './ontology/agents.js';
export {} from './ontology/interfaces.js';
export * as $Interfaces from './ontology/interfaces.js';
export {
  Attachment,
  DeliveryAuthoritySnapshot,
  Draft,
  File,
  Label,
  MailBinding,
  MailFilter,
  MailRouteRule,
  Message,
  PrivateMailEnvelope,
  Person,
  RevocationReceipt,
  Signature,
  Thread,
  TransmissionConsent,
} from './ontology/objects.js';
export * as $Objects from './ontology/objects.js';
export {
  listDrafts,
  messagesWithPerson,
  searchMessages,
  threadsByLabel,
  unreadCount,
  unreadThreads,
} from './ontology/queries.js';
export * as $Queries from './ontology/queries.js';
export { $osdkMetadata } from './OntologyMetadata.js';
export { $branch, $ontologyRid } from './OntologyMetadata.js';
