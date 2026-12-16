import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Label } from '../objects/Label.js';

export namespace deleteLabel {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToDeleteParameter: {
      displayName: 'Delete object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Label>;
    };
  };

  /**
   * Delete a Label.
   */
  export interface Params {
    readonly objectToDeleteParameter: ActionParam.ObjectType<Label>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Delete a Label.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: deleteLabel.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<deleteLabel.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Delete a Label.
 * @param {ActionParam.ObjectType<Label>} objectToDeleteParameter
 */
export interface deleteLabel extends ActionDefinition<deleteLabel.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'deleteLabel';
    description: 'Delete a Label.';
    displayName: 'Delete Label';
    modifiedEntities: {};
    parameters: deleteLabel.ParamsDefinition;
    rid: 'ri.action.delete-label';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'delete-label';

    signatures: deleteLabel.Signatures;
  };
  apiName: 'deleteLabel';
  type: 'action';
  unsanitizedApiName: 'delete-label';
  osdkMetadata: typeof $osdkMetadata;
}

export const deleteLabel: deleteLabel = {
  apiName: 'deleteLabel',
  type: 'action',
  unsanitizedApiName: 'delete-label',
  osdkMetadata: $osdkMetadata,
};
