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

export namespace markMessageUnread {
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
   * Mark one message as unread.
   */
  export interface Params {
    readonly objectToModifyParameter: ActionParam.ObjectType<Message>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Mark one message as unread.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: markMessageUnread.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<markMessageUnread.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Mark one message as unread.
 * @param {ActionParam.ObjectType<Message>} objectToModifyParameter
 */
export interface markMessageUnread extends ActionDefinition<markMessageUnread.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'markMessageUnread';
    description: 'Mark one message as unread.';
    displayName: 'Mark Message Unread';
    modifiedEntities: {
      Message: {
        created: false;
        modified: true;
      };
    };
    parameters: markMessageUnread.ParamsDefinition;
    rid: 'ri.action.mark-message-unread';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'mark-message-unread';

    signatures: markMessageUnread.Signatures;
  };
  apiName: 'markMessageUnread';
  type: 'action';
  unsanitizedApiName: 'mark-message-unread';
  osdkMetadata: typeof $osdkMetadata;
}

export const markMessageUnread: markMessageUnread = {
  apiName: 'markMessageUnread',
  type: 'action',
  unsanitizedApiName: 'mark-message-unread',
  osdkMetadata: $osdkMetadata,
};
