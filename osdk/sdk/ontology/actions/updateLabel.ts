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

export namespace updateLabel {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    color: {
      displayName: 'Color';
      multiplicity: false;
      nullable: true;
      type: 'string';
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
      type: ActionMetadata.DataType.Object<Label>;
    };
    visibility: {
      displayName: 'Visibility';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
  };

  /**
   * Change a Label.
   */
  export interface Params {
    readonly color?: ActionParam.PrimitiveType<'string'> | null;

    readonly name?: ActionParam.PrimitiveType<'string'> | null;

    readonly objectToModifyParameter: ActionParam.ObjectType<Label>;

    readonly visibility?: ActionParam.PrimitiveType<'string'> | null;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Change a Label.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: updateLabel.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<updateLabel.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Change a Label.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [color]
 * @param {ActionParam.PrimitiveType<"string">} [name]
 * @param {ActionParam.ObjectType<Label>} objectToModifyParameter
 * @param {ActionParam.PrimitiveType<"string">} [visibility]
 */
export interface updateLabel extends ActionDefinition<updateLabel.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'updateLabel';
    description: 'Change a Label.';
    displayName: 'Update Label';
    modifiedEntities: {
      Label: {
        created: false;
        modified: true;
      };
    };
    parameters: updateLabel.ParamsDefinition;
    rid: 'ri.action.update-label';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'update-label';

    signatures: updateLabel.Signatures;
  };
  apiName: 'updateLabel';
  type: 'action';
  unsanitizedApiName: 'update-label';
  osdkMetadata: typeof $osdkMetadata;
}

export const updateLabel: updateLabel = {
  apiName: 'updateLabel',
  type: 'action',
  unsanitizedApiName: 'update-label',
  osdkMetadata: $osdkMetadata,
};
