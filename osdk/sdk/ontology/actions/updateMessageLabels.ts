import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Message } from '../objects/Message.js';

export namespace updateMessageLabels {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    isStarred: {
      displayName: 'IsStarred';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    labelIds: {
      displayName: 'LabelIds';
      multiplicity: true;
      nullable: true;
      type: 'string';
    };
    objectToModifyParameter: {
      displayName: 'Modify object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Message>;
    };
  };

  /**
   * Replace the labels and star on a message.
   */
  export interface Params {
    readonly isStarred?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly labelIds?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;

    readonly objectToModifyParameter: ActionParam.ObjectType<Message>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Replace the labels and star on a message.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: updateMessageLabels.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<updateMessageLabels.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Replace the labels and star on a message.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"boolean">} [isStarred]
 * @param {ActionParam.PrimitiveType<"string">} [labelIds]
 * @param {ActionParam.ObjectType<Message>} objectToModifyParameter
 */
export interface updateMessageLabels extends ActionDefinition<updateMessageLabels.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'updateMessageLabels';
    description: 'Replace the labels and star on a message.';
    displayName: 'Update Message Labels';
    modifiedEntities: {
      Message: {
        created: false;
        modified: true;
      };
    };
    parameters: updateMessageLabels.ParamsDefinition;
    rid: 'ri.action.update-message-labels';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'update-message-labels';

    signatures: updateMessageLabels.Signatures;
  };
  apiName: 'updateMessageLabels';
  type: 'action';
  unsanitizedApiName: 'update-message-labels';
  osdkMetadata: typeof $osdkMetadata;
}

export const updateMessageLabels: updateMessageLabels = {
  apiName: 'updateMessageLabels',
  type: 'action',
  unsanitizedApiName: 'update-message-labels',
  osdkMetadata: $osdkMetadata,
};
