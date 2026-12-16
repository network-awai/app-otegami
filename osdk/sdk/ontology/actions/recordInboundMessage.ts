import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace recordInboundMessage {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    bodyCid: {
      displayName: 'BodyCid';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    ccAddresses: {
      displayName: 'CcAddresses';
      multiplicity: true;
      nullable: true;
      type: 'string';
    };
    isStarred: {
      displayName: 'IsStarred';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    labelIds: {
      displayName: 'LabelIds';
      multiplicity: true;
      nullable: true;
      type: 'string';
    };
    mailboxId: {
      displayName: 'MailboxId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    messageAt: {
      displayName: 'MessageAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    messageId: {
      displayName: 'MessageId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    recipientPersonIds: {
      displayName: 'RecipientPersonIds';
      multiplicity: true;
      nullable: true;
      type: 'string';
    };
    senderAddress: {
      displayName: 'SenderAddress';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    senderPersonId: {
      displayName: 'SenderPersonId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    snippet: {
      displayName: 'Snippet';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    subject: {
      displayName: 'Subject';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    threadId: {
      displayName: 'ThreadId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    toAddresses: {
      displayName: 'ToAddresses';
      multiplicity: true;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Store a received message in a thread (the host has already accepted it from the network).
   */
  export interface Params {
    readonly bodyCid?: ActionParam.PrimitiveType<'string'> | null;

    readonly ccAddresses?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;

    readonly isStarred?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly labelIds?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;

    readonly mailboxId: ActionParam.PrimitiveType<'string'>;

    readonly messageAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly messageId: ActionParam.PrimitiveType<'string'>;

    readonly recipientPersonIds?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;

    readonly senderAddress: ActionParam.PrimitiveType<'string'>;

    readonly senderPersonId?: ActionParam.PrimitiveType<'string'> | null;

    readonly snippet?: ActionParam.PrimitiveType<'string'> | null;

    readonly subject: ActionParam.PrimitiveType<'string'>;

    readonly threadId: ActionParam.PrimitiveType<'string'>;

    readonly toAddresses: ReadonlyArray<ActionParam.PrimitiveType<'string'>>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Store a received message in a thread (the host has already accepted it from the network).
     */
    applyAction<OP extends ApplyActionOptions>(
      args: recordInboundMessage.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<recordInboundMessage.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Store a received message in a thread (the host has already accepted it from the network).
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [bodyCid]
 * @param {ActionParam.PrimitiveType<"string">} [ccAddresses]
 * @param {ActionParam.PrimitiveType<"boolean">} [isStarred]
 * @param {ActionParam.PrimitiveType<"string">} [labelIds]
 * @param {ActionParam.PrimitiveType<"string">} mailboxId
 * @param {ActionParam.PrimitiveType<"timestamp">} messageAt
 * @param {ActionParam.PrimitiveType<"string">} messageId
 * @param {ActionParam.PrimitiveType<"string">} [recipientPersonIds]
 * @param {ActionParam.PrimitiveType<"string">} senderAddress
 * @param {ActionParam.PrimitiveType<"string">} [senderPersonId]
 * @param {ActionParam.PrimitiveType<"string">} [snippet]
 * @param {ActionParam.PrimitiveType<"string">} subject
 * @param {ActionParam.PrimitiveType<"string">} threadId
 * @param {ActionParam.PrimitiveType<"string">} toAddresses
 */
export interface recordInboundMessage extends ActionDefinition<recordInboundMessage.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'recordInboundMessage';
    description: 'Store a received message in a thread (the host has already accepted it from the network).';
    displayName: 'Record Inbound Message';
    modifiedEntities: {
      Message: {
        created: true;
        modified: false;
      };
    };
    parameters: recordInboundMessage.ParamsDefinition;
    rid: 'ri.action.record-inbound-message';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'record-inbound-message';

    signatures: recordInboundMessage.Signatures;
  };
  apiName: 'recordInboundMessage';
  type: 'action';
  unsanitizedApiName: 'record-inbound-message';
  osdkMetadata: typeof $osdkMetadata;
}

export const recordInboundMessage: recordInboundMessage = {
  apiName: 'recordInboundMessage',
  type: 'action',
  unsanitizedApiName: 'record-inbound-message',
  osdkMetadata: $osdkMetadata,
};
