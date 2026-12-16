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

export namespace archiveMessage {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToModifyParameter: {
      displayName: 'Modify object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Message>;
    };
  };

  /**
   * Remove one message from the inbox.
   */
  export interface Params {
    readonly objectToModifyParameter: ActionParam.ObjectType<Message>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Remove one message from the inbox.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: archiveMessage.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<archiveMessage.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Remove one message from the inbox.
 * @param {ActionParam.ObjectType<Message>} objectToModifyParameter
 */
export interface archiveMessage extends ActionDefinition<archiveMessage.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'archiveMessage';
    description: 'Remove one message from the inbox.';
    displayName: 'Archive Message';
    modifiedEntities: {
      Message: {
        created: false;
        modified: true;
      };
    };
    parameters: archiveMessage.ParamsDefinition;
    rid: 'ri.action.archive-message';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'archive-message';

    signatures: archiveMessage.Signatures;
  };
  apiName: 'archiveMessage';
  type: 'action';
  unsanitizedApiName: 'archive-message';
  osdkMetadata: typeof $osdkMetadata;
}

export const archiveMessage: archiveMessage = {
  apiName: 'archiveMessage',
  type: 'action',
  unsanitizedApiName: 'archive-message',
  osdkMetadata: $osdkMetadata,
};
