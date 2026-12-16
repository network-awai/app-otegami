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

export namespace trashMessage {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToModifyParameter: {
      displayName: 'Modify object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Message>;
    };
  };

  /**
   * Move one message to the trash.
   */
  export interface Params {
    readonly objectToModifyParameter: ActionParam.ObjectType<Message>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Move one message to the trash.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: trashMessage.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<trashMessage.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Move one message to the trash.
 * @param {ActionParam.ObjectType<Message>} objectToModifyParameter
 */
export interface trashMessage extends ActionDefinition<trashMessage.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'trashMessage';
    description: 'Move one message to the trash.';
    displayName: 'Trash Message';
    modifiedEntities: {
      Message: {
        created: false;
        modified: true;
      };
    };
    parameters: trashMessage.ParamsDefinition;
    rid: 'ri.action.trash-message';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'trash-message';

    signatures: trashMessage.Signatures;
  };
  apiName: 'trashMessage';
  type: 'action';
  unsanitizedApiName: 'trash-message';
  osdkMetadata: typeof $osdkMetadata;
}

export const trashMessage: trashMessage = {
  apiName: 'trashMessage',
  type: 'action',
  unsanitizedApiName: 'trash-message',
  osdkMetadata: $osdkMetadata,
};
