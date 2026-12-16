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

export namespace moveThreadToInbox {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToModifyParameter: {
      displayName: 'Modify object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Thread>;
    };
  };

  /**
   * Un-archive or restore a thread from trash or spam.
   */
  export interface Params {
    readonly objectToModifyParameter: ActionParam.ObjectType<Thread>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Un-archive or restore a thread from trash or spam.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: moveThreadToInbox.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<moveThreadToInbox.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Un-archive or restore a thread from trash or spam.
 * @param {ActionParam.ObjectType<Thread>} objectToModifyParameter
 */
export interface moveThreadToInbox extends ActionDefinition<moveThreadToInbox.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'moveThreadToInbox';
    description: 'Un-archive or restore a thread from trash or spam.';
    displayName: 'Move Thread to Inbox';
    modifiedEntities: {
      Thread: {
        created: false;
        modified: true;
      };
    };
    parameters: moveThreadToInbox.ParamsDefinition;
    rid: 'ri.action.move-thread-to-inbox';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'move-thread-to-inbox';

    signatures: moveThreadToInbox.Signatures;
  };
  apiName: 'moveThreadToInbox';
  type: 'action';
  unsanitizedApiName: 'move-thread-to-inbox';
  osdkMetadata: typeof $osdkMetadata;
}

export const moveThreadToInbox: moveThreadToInbox = {
  apiName: 'moveThreadToInbox',
  type: 'action',
  unsanitizedApiName: 'move-thread-to-inbox',
  osdkMetadata: $osdkMetadata,
};
