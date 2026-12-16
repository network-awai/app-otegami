import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { MailFilter } from '../objects/MailFilter.js';

export namespace deleteMailFilter {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToDeleteParameter: {
      displayName: 'Delete object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<MailFilter>;
    };
  };

  /**
   * Delete a MailFilter.
   */
  export interface Params {
    readonly objectToDeleteParameter: ActionParam.ObjectType<MailFilter>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Delete a MailFilter.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: deleteMailFilter.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<deleteMailFilter.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Delete a MailFilter.
 * @param {ActionParam.ObjectType<MailFilter>} objectToDeleteParameter
 */
export interface deleteMailFilter extends ActionDefinition<deleteMailFilter.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'deleteMailFilter';
    description: 'Delete a MailFilter.';
    displayName: 'Delete MailFilter';
    modifiedEntities: {};
    parameters: deleteMailFilter.ParamsDefinition;
    rid: 'ri.action.delete-mail-filter';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'delete-mail-filter';

    signatures: deleteMailFilter.Signatures;
  };
  apiName: 'deleteMailFilter';
  type: 'action';
  unsanitizedApiName: 'delete-mail-filter';
  osdkMetadata: typeof $osdkMetadata;
}

export const deleteMailFilter: deleteMailFilter = {
  apiName: 'deleteMailFilter',
  type: 'action',
  unsanitizedApiName: 'delete-mail-filter',
  osdkMetadata: $osdkMetadata,
};
