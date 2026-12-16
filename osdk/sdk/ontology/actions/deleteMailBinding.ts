import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { MailBinding } from '../objects/MailBinding.js';

export namespace deleteMailBinding {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToDeleteParameter: {
      displayName: 'Delete object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<MailBinding>;
    };
  };

  /**
   * Delete a mailbox address that no longer holds any mail data.
   */
  export interface Params {
    readonly objectToDeleteParameter: ActionParam.ObjectType<MailBinding>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Delete a mailbox address that no longer holds any mail data.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: deleteMailBinding.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<deleteMailBinding.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Delete a mailbox address that no longer holds any mail data.
 * @param {ActionParam.ObjectType<MailBinding>} objectToDeleteParameter
 */
export interface deleteMailBinding extends ActionDefinition<deleteMailBinding.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'deleteMailBinding';
    description: 'Delete a mailbox address that no longer holds any mail data.';
    displayName: 'Delete Mailbox';
    modifiedEntities: {};
    parameters: deleteMailBinding.ParamsDefinition;
    rid: 'ri.action.delete-mail-binding';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'delete-mail-binding';

    signatures: deleteMailBinding.Signatures;
  };
  apiName: 'deleteMailBinding';
  type: 'action';
  unsanitizedApiName: 'delete-mail-binding';
  osdkMetadata: typeof $osdkMetadata;
}

export const deleteMailBinding: deleteMailBinding = {
  apiName: 'deleteMailBinding',
  type: 'action',
  unsanitizedApiName: 'delete-mail-binding',
  osdkMetadata: $osdkMetadata,
};
