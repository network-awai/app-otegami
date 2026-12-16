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

export namespace archiveThread {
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
   * Remove a thread from the inbox (reversible with move-thread-to-inbox).
   */
  export interface Params {
    readonly objectToModifyParameter: ActionParam.ObjectType<Thread>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Remove a thread from the inbox (reversible with move-thread-to-inbox).
     */
    applyAction<OP extends ApplyActionOptions>(
      args: archiveThread.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<archiveThread.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Remove a thread from the inbox (reversible with move-thread-to-inbox).
 * @param {ActionParam.ObjectType<Thread>} objectToModifyParameter
 */
export interface archiveThread extends ActionDefinition<archiveThread.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'archiveThread';
    description: 'Remove a thread from the inbox (reversible with move-thread-to-inbox).';
    displayName: 'Archive Thread';
    modifiedEntities: {
      Thread: {
        created: false;
        modified: true;
      };
    };
    parameters: archiveThread.ParamsDefinition;
    rid: 'ri.action.archive-thread';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'archive-thread';

    signatures: archiveThread.Signatures;
  };
  apiName: 'archiveThread';
  type: 'action';
  unsanitizedApiName: 'archive-thread';
  osdkMetadata: typeof $osdkMetadata;
}

export const archiveThread: archiveThread = {
  apiName: 'archiveThread',
  type: 'action',
  unsanitizedApiName: 'archive-thread',
  osdkMetadata: $osdkMetadata,
};
