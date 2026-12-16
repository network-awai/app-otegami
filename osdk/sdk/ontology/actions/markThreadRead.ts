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

export namespace markThreadRead {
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
   * Mark every message in a thread as read.
   */
  export interface Params {
    readonly objectToModifyParameter: ActionParam.ObjectType<Thread>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Mark every message in a thread as read.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: markThreadRead.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<markThreadRead.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Mark every message in a thread as read.
 * @param {ActionParam.ObjectType<Thread>} objectToModifyParameter
 */
export interface markThreadRead extends ActionDefinition<markThreadRead.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'markThreadRead';
    description: 'Mark every message in a thread as read.';
    displayName: 'Mark Thread Read';
    modifiedEntities: {
      Thread: {
        created: false;
        modified: true;
      };
    };
    parameters: markThreadRead.ParamsDefinition;
    rid: 'ri.action.mark-thread-read';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'mark-thread-read';

    signatures: markThreadRead.Signatures;
  };
  apiName: 'markThreadRead';
  type: 'action';
  unsanitizedApiName: 'mark-thread-read';
  osdkMetadata: typeof $osdkMetadata;
}

export const markThreadRead: markThreadRead = {
  apiName: 'markThreadRead',
  type: 'action',
  unsanitizedApiName: 'mark-thread-read',
  osdkMetadata: $osdkMetadata,
};
