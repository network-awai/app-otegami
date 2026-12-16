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

export namespace trashThread {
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
   * Move a thread and its messages to the trash.
   */
  export interface Params {
    readonly objectToModifyParameter: ActionParam.ObjectType<Thread>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Move a thread and its messages to the trash.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: trashThread.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<trashThread.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Move a thread and its messages to the trash.
 * @param {ActionParam.ObjectType<Thread>} objectToModifyParameter
 */
export interface trashThread extends ActionDefinition<trashThread.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'trashThread';
    description: 'Move a thread and its messages to the trash.';
    displayName: 'Trash Thread';
    modifiedEntities: {
      Thread: {
        created: false;
        modified: true;
      };
    };
    parameters: trashThread.ParamsDefinition;
    rid: 'ri.action.trash-thread';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'trash-thread';

    signatures: trashThread.Signatures;
  };
  apiName: 'trashThread';
  type: 'action';
  unsanitizedApiName: 'trash-thread';
  osdkMetadata: typeof $osdkMetadata;
}

export const trashThread: trashThread = {
  apiName: 'trashThread',
  type: 'action',
  unsanitizedApiName: 'trash-thread',
  osdkMetadata: $osdkMetadata,
};
