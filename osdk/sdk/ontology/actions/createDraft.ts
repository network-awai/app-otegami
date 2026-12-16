import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace createDraft {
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
    draftId: {
      displayName: 'DraftId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    mailboxId: {
      displayName: 'MailboxId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    replyToMessageId: {
      displayName: 'ReplyToMessageId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    signatureId: {
      displayName: 'SignatureId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    subject: {
      displayName: 'Subject';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    threadId: {
      displayName: 'ThreadId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    toAddresses: {
      displayName: 'ToAddresses';
      multiplicity: true;
      nullable: true;
      type: 'string';
    };
    toPersonIds: {
      displayName: 'ToPersonIds';
      multiplicity: true;
      nullable: true;
      type: 'string';
    };
  };

  /**
   * Create a Draft.
   */
  export interface Params {
    readonly bodyCid?: ActionParam.PrimitiveType<'string'> | null;

    readonly ccAddresses?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;

    readonly draftId: ActionParam.PrimitiveType<'string'>;

    readonly mailboxId: ActionParam.PrimitiveType<'string'>;

    readonly replyToMessageId?: ActionParam.PrimitiveType<'string'> | null;

    readonly signatureId?: ActionParam.PrimitiveType<'string'> | null;

    readonly subject?: ActionParam.PrimitiveType<'string'> | null;

    readonly threadId?: ActionParam.PrimitiveType<'string'> | null;

    readonly toAddresses?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;

    readonly toPersonIds?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Create a Draft.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: createDraft.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<createDraft.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Create a Draft.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [bodyCid]
 * @param {ActionParam.PrimitiveType<"string">} [ccAddresses]
 * @param {ActionParam.PrimitiveType<"string">} draftId
 * @param {ActionParam.PrimitiveType<"string">} mailboxId
 * @param {ActionParam.PrimitiveType<"string">} [replyToMessageId]
 * @param {ActionParam.PrimitiveType<"string">} [signatureId]
 * @param {ActionParam.PrimitiveType<"string">} [subject]
 * @param {ActionParam.PrimitiveType<"string">} [threadId]
 * @param {ActionParam.PrimitiveType<"string">} [toAddresses]
 * @param {ActionParam.PrimitiveType<"string">} [toPersonIds]
 */
export interface createDraft extends ActionDefinition<createDraft.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'createDraft';
    description: 'Create a Draft.';
    displayName: 'Create Draft';
    modifiedEntities: {
      Draft: {
        created: true;
        modified: false;
      };
    };
    parameters: createDraft.ParamsDefinition;
    rid: 'ri.action.create-draft';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'create-draft';

    signatures: createDraft.Signatures;
  };
  apiName: 'createDraft';
  type: 'action';
  unsanitizedApiName: 'create-draft';
  osdkMetadata: typeof $osdkMetadata;
}

export const createDraft: createDraft = {
  apiName: 'createDraft',
  type: 'action',
  unsanitizedApiName: 'create-draft',
  osdkMetadata: $osdkMetadata,
};
