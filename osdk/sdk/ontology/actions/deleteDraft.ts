import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Draft } from '../objects/Draft.js';

export namespace deleteDraft {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToDeleteParameter: {
      displayName: 'Delete object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Draft>;
    };
  };

  /**
   * Delete a Draft.
   */
  export interface Params {
    readonly objectToDeleteParameter: ActionParam.ObjectType<Draft>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Delete a Draft.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: deleteDraft.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<deleteDraft.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Delete a Draft.
 * @param {ActionParam.ObjectType<Draft>} objectToDeleteParameter
 */
export interface deleteDraft extends ActionDefinition<deleteDraft.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'deleteDraft';
    description: 'Delete a Draft.';
    displayName: 'Delete Draft';
    modifiedEntities: {};
    parameters: deleteDraft.ParamsDefinition;
    rid: 'ri.action.delete-draft';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'delete-draft';

    signatures: deleteDraft.Signatures;
  };
  apiName: 'deleteDraft';
  type: 'action';
  unsanitizedApiName: 'delete-draft';
  osdkMetadata: typeof $osdkMetadata;
}

export const deleteDraft: deleteDraft = {
  apiName: 'deleteDraft',
  type: 'action',
  unsanitizedApiName: 'delete-draft',
  osdkMetadata: $osdkMetadata,
};
