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

export namespace updateMailBinding {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    isActive: {
      displayName: 'IsActive';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    objectToModifyParameter: {
      displayName: 'Modify object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<MailBinding>;
    };
  };

  /**
   * Activate or deactivate a mailbox address.
   */
  export interface Params {
    readonly isActive: ActionParam.PrimitiveType<'boolean'>;

    readonly objectToModifyParameter: ActionParam.ObjectType<MailBinding>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Activate or deactivate a mailbox address.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: updateMailBinding.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<updateMailBinding.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Activate or deactivate a mailbox address.
 * @param {ActionParam.PrimitiveType<"boolean">} isActive
 * @param {ActionParam.ObjectType<MailBinding>} objectToModifyParameter
 */
export interface updateMailBinding extends ActionDefinition<updateMailBinding.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'updateMailBinding';
    description: 'Activate or deactivate a mailbox address.';
    displayName: 'Update Mailbox';
    modifiedEntities: {
      MailBinding: {
        created: false;
        modified: true;
      };
    };
    parameters: updateMailBinding.ParamsDefinition;
    rid: 'ri.action.update-mail-binding';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'update-mail-binding';

    signatures: updateMailBinding.Signatures;
  };
  apiName: 'updateMailBinding';
  type: 'action';
  unsanitizedApiName: 'update-mail-binding';
  osdkMetadata: typeof $osdkMetadata;
}

export const updateMailBinding: updateMailBinding = {
  apiName: 'updateMailBinding',
  type: 'action',
  unsanitizedApiName: 'update-mail-binding',
  osdkMetadata: $osdkMetadata,
};
