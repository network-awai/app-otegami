import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Signature } from '../objects/Signature.js';

export namespace deleteSignature {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToDeleteParameter: {
      displayName: 'Delete object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Signature>;
    };
  };

  /**
   * Delete a Signature.
   */
  export interface Params {
    readonly objectToDeleteParameter: ActionParam.ObjectType<Signature>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Delete a Signature.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: deleteSignature.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<deleteSignature.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Delete a Signature.
 * @param {ActionParam.ObjectType<Signature>} objectToDeleteParameter
 */
export interface deleteSignature extends ActionDefinition<deleteSignature.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'deleteSignature';
    description: 'Delete a Signature.';
    displayName: 'Delete Signature';
    modifiedEntities: {};
    parameters: deleteSignature.ParamsDefinition;
    rid: 'ri.action.delete-signature';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'delete-signature';

    signatures: deleteSignature.Signatures;
  };
  apiName: 'deleteSignature';
  type: 'action';
  unsanitizedApiName: 'delete-signature';
  osdkMetadata: typeof $osdkMetadata;
}

export const deleteSignature: deleteSignature = {
  apiName: 'deleteSignature',
  type: 'action',
  unsanitizedApiName: 'delete-signature',
  osdkMetadata: $osdkMetadata,
};
