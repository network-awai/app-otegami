import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace createThread {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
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
  };

  /**
   * Start a conversation in a mailbox.
   */
  export interface Params {
    readonly labelIds?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;

    readonly mailboxId: ActionParam.PrimitiveType<'string'>;

    readonly subject: ActionParam.PrimitiveType<'string'>;

    readonly threadId: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Start a conversation in a mailbox.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: createThread.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<createThread.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Start a conversation in a mailbox.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [labelIds]
 * @param {ActionParam.PrimitiveType<"string">} mailboxId
 * @param {ActionParam.PrimitiveType<"string">} subject
 * @param {ActionParam.PrimitiveType<"string">} threadId
 */
export interface createThread extends ActionDefinition<createThread.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'createThread';
    description: 'Start a conversation in a mailbox.';
    displayName: 'Create Thread';
    modifiedEntities: {
      Thread: {
        created: true;
        modified: false;
      };
    };
    parameters: createThread.ParamsDefinition;
    rid: 'ri.action.create-thread';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'create-thread';

    signatures: createThread.Signatures;
  };
  apiName: 'createThread';
  type: 'action';
  unsanitizedApiName: 'create-thread';
  osdkMetadata: typeof $osdkMetadata;
}

export const createThread: createThread = {
  apiName: 'createThread',
  type: 'action',
  unsanitizedApiName: 'create-thread',
  osdkMetadata: $osdkMetadata,
};
