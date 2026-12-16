import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Thread } from '../objects/Thread.js';

export namespace deleteThread {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToDeleteParameter: {
      displayName: 'Delete object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Thread>;
    };
  };

  /**
   * Permanently delete a trashed thread with its messages and their attachments.
   */
  export interface Params {
    readonly objectToDeleteParameter: ActionParam.ObjectType<Thread>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Permanently delete a trashed thread with its messages and their attachments.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: deleteThread.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<deleteThread.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Permanently delete a trashed thread with its messages and their attachments.
 * @param {ActionParam.ObjectType<Thread>} objectToDeleteParameter
 */
export interface deleteThread extends ActionDefinition<deleteThread.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'deleteThread';
    description: 'Permanently delete a trashed thread with its messages and their attachments.';
    displayName: 'Delete Thread Forever';
    modifiedEntities: {};
    parameters: deleteThread.ParamsDefinition;
    rid: 'ri.action.delete-thread';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'delete-thread';

    signatures: deleteThread.Signatures;
  };
  apiName: 'deleteThread';
  type: 'action';
  unsanitizedApiName: 'delete-thread';
  osdkMetadata: typeof $osdkMetadata;
}

export const deleteThread: deleteThread = {
  apiName: 'deleteThread',
  type: 'action',
  unsanitizedApiName: 'delete-thread',
  osdkMetadata: $osdkMetadata,
};
