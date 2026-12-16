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

export namespace updateThreadLabels {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    labelIds: {
      displayName: 'LabelIds';
      multiplicity: true;
      nullable: false;
      type: 'string';
    };
    objectToModifyParameter: {
      displayName: 'Modify object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Thread>;
    };
  };

  /**
   * Replace the labels on a thread.
   */
  export interface Params {
    readonly labelIds: ReadonlyArray<ActionParam.PrimitiveType<'string'>>;

    readonly objectToModifyParameter: ActionParam.ObjectType<Thread>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Replace the labels on a thread.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: updateThreadLabels.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<updateThreadLabels.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Replace the labels on a thread.
 * @param {ActionParam.PrimitiveType<"string">} labelIds
 * @param {ActionParam.ObjectType<Thread>} objectToModifyParameter
 */
export interface updateThreadLabels extends ActionDefinition<updateThreadLabels.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'updateThreadLabels';
    description: 'Replace the labels on a thread.';
    displayName: 'Update Thread Labels';
    modifiedEntities: {
      Thread: {
        created: false;
        modified: true;
      };
    };
    parameters: updateThreadLabels.ParamsDefinition;
    rid: 'ri.action.update-thread-labels';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'update-thread-labels';

    signatures: updateThreadLabels.Signatures;
  };
  apiName: 'updateThreadLabels';
  type: 'action';
  unsanitizedApiName: 'update-thread-labels';
  osdkMetadata: typeof $osdkMetadata;
}

export const updateThreadLabels: updateThreadLabels = {
  apiName: 'updateThreadLabels',
  type: 'action',
  unsanitizedApiName: 'update-thread-labels',
  osdkMetadata: $osdkMetadata,
};
