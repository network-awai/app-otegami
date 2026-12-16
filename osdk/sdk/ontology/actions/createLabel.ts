import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace createLabel {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    color: {
      displayName: 'Color';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    kind: {
      displayName: 'Kind';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    labelId: {
      displayName: 'LabelId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    mailboxId: {
      displayName: 'MailboxId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    name: {
      displayName: 'Name';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    visibility: {
      displayName: 'Visibility';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Create a Label.
   */
  export interface Params {
    readonly color?: ActionParam.PrimitiveType<'string'> | null;

    readonly kind: ActionParam.PrimitiveType<'string'>;

    readonly labelId: ActionParam.PrimitiveType<'string'>;

    readonly mailboxId: ActionParam.PrimitiveType<'string'>;

    readonly name: ActionParam.PrimitiveType<'string'>;

    readonly visibility: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Create a Label.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: createLabel.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<createLabel.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Create a Label.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [color]
 * @param {ActionParam.PrimitiveType<"string">} kind
 * @param {ActionParam.PrimitiveType<"string">} labelId
 * @param {ActionParam.PrimitiveType<"string">} mailboxId
 * @param {ActionParam.PrimitiveType<"string">} name
 * @param {ActionParam.PrimitiveType<"string">} visibility
 */
export interface createLabel extends ActionDefinition<createLabel.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'createLabel';
    description: 'Create a Label.';
    displayName: 'Create Label';
    modifiedEntities: {
      Label: {
        created: true;
        modified: false;
      };
    };
    parameters: createLabel.ParamsDefinition;
    rid: 'ri.action.create-label';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'create-label';

    signatures: createLabel.Signatures;
  };
  apiName: 'createLabel';
  type: 'action';
  unsanitizedApiName: 'create-label';
  osdkMetadata: typeof $osdkMetadata;
}

export const createLabel: createLabel = {
  apiName: 'createLabel',
  type: 'action',
  unsanitizedApiName: 'create-label',
  osdkMetadata: $osdkMetadata,
};
