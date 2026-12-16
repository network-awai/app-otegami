import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Message } from '../objects/Message.js';

export namespace deleteMessage {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToDeleteParameter: {
      displayName: 'Delete object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Message>;
    };
  };

  /**
   * Permanently delete a trashed message and its attachments.
   */
  export interface Params {
    readonly objectToDeleteParameter: ActionParam.ObjectType<Message>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Permanently delete a trashed message and its attachments.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: deleteMessage.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<deleteMessage.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Permanently delete a trashed message and its attachments.
 * @param {ActionParam.ObjectType<Message>} objectToDeleteParameter
 */
export interface deleteMessage extends ActionDefinition<deleteMessage.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'deleteMessage';
    description: 'Permanently delete a trashed message and its attachments.';
    displayName: 'Delete Message Forever';
    modifiedEntities: {};
    parameters: deleteMessage.ParamsDefinition;
    rid: 'ri.action.delete-message';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'delete-message';

    signatures: deleteMessage.Signatures;
  };
  apiName: 'deleteMessage';
  type: 'action';
  unsanitizedApiName: 'delete-message';
  osdkMetadata: typeof $osdkMetadata;
}

export const deleteMessage: deleteMessage = {
  apiName: 'deleteMessage',
  type: 'action',
  unsanitizedApiName: 'delete-message',
  osdkMetadata: $osdkMetadata,
};
