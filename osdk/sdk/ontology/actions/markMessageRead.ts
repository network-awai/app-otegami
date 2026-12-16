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

export namespace markMessageRead {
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
   * Mark one message as read.
   */
  export interface Params {
    readonly objectToModifyParameter: ActionParam.ObjectType<Message>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Mark one message as read.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: markMessageRead.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<markMessageRead.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Mark one message as read.
 * @param {ActionParam.ObjectType<Message>} objectToModifyParameter
 */
export interface markMessageRead extends ActionDefinition<markMessageRead.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'markMessageRead';
    description: 'Mark one message as read.';
    displayName: 'Mark Message Read';
    modifiedEntities: {
      Message: {
        created: false;
        modified: true;
      };
    };
    parameters: markMessageRead.ParamsDefinition;
    rid: 'ri.action.mark-message-read';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'mark-message-read';

    signatures: markMessageRead.Signatures;
  };
  apiName: 'markMessageRead';
  type: 'action';
  unsanitizedApiName: 'mark-message-read';
  osdkMetadata: typeof $osdkMetadata;
}

export const markMessageRead: markMessageRead = {
  apiName: 'markMessageRead',
  type: 'action',
  unsanitizedApiName: 'mark-message-read',
  osdkMetadata: $osdkMetadata,
};
