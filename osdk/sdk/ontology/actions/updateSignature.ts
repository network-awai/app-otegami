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

export namespace updateSignature {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    contentCid: {
      displayName: 'ContentCid';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    isDefault: {
      displayName: 'IsDefault';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    name: {
      displayName: 'Name';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    objectToModifyParameter: {
      displayName: 'Modify object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Signature>;
    };
  };

  /**
   * Change a Signature.
   */
  export interface Params {
    readonly contentCid?: ActionParam.PrimitiveType<'string'> | null;

    readonly isDefault?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly name?: ActionParam.PrimitiveType<'string'> | null;

    readonly objectToModifyParameter: ActionParam.ObjectType<Signature>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Change a Signature.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: updateSignature.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<updateSignature.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Change a Signature.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [contentCid]
 * @param {ActionParam.PrimitiveType<"boolean">} [isDefault]
 * @param {ActionParam.PrimitiveType<"string">} [name]
 * @param {ActionParam.ObjectType<Signature>} objectToModifyParameter
 */
export interface updateSignature extends ActionDefinition<updateSignature.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'updateSignature';
    description: 'Change a Signature.';
    displayName: 'Update Signature';
    modifiedEntities: {
      Signature: {
        created: false;
        modified: true;
      };
    };
    parameters: updateSignature.ParamsDefinition;
    rid: 'ri.action.update-signature';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'update-signature';

    signatures: updateSignature.Signatures;
  };
  apiName: 'updateSignature';
  type: 'action';
  unsanitizedApiName: 'update-signature';
  osdkMetadata: typeof $osdkMetadata;
}

export const updateSignature: updateSignature = {
  apiName: 'updateSignature',
  type: 'action',
  unsanitizedApiName: 'update-signature',
  osdkMetadata: $osdkMetadata,
};
