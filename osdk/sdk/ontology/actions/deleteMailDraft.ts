import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { MailDraft } from '../objects/MailDraft.js';

export namespace deleteMailDraft {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToDeleteParameter: {
      displayName: 'Delete object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<MailDraft>;
    };
  };

  /**
   * Deletes a draft stored on this device.
   */
  export interface Params {
    readonly objectToDeleteParameter: ActionParam.ObjectType<MailDraft>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Deletes a draft stored on this device.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: deleteMailDraft.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<deleteMailDraft.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Deletes a draft stored on this device.
 * @param {ActionParam.ObjectType<MailDraft>} objectToDeleteParameter
 */
export interface deleteMailDraft extends ActionDefinition<deleteMailDraft.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'deleteMailDraft';
    description: 'Deletes a draft stored on this device.';
    displayName: 'Delete Mail Draft';
    modifiedEntities: {};
    parameters: deleteMailDraft.ParamsDefinition;
    rid: 'ri.action.delete-mail-draft';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'delete-mail-draft';

    signatures: deleteMailDraft.Signatures;
  };
  apiName: 'deleteMailDraft';
  type: 'action';
  unsanitizedApiName: 'delete-mail-draft';
  osdkMetadata: typeof $osdkMetadata;
}

export const deleteMailDraft: deleteMailDraft = {
  apiName: 'deleteMailDraft',
  type: 'action',
  unsanitizedApiName: 'delete-mail-draft',
  osdkMetadata: $osdkMetadata,
};
