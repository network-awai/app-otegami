import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Attachment } from '../objects/Attachment.js';

export namespace removeAttachment {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    objectToDeleteParameter: {
      displayName: 'Delete object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Attachment>;
    };
  };

  /**
   * Remove an attachment from a draft.
   */
  export interface Params {
    readonly objectToDeleteParameter: ActionParam.ObjectType<Attachment>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Remove an attachment from a draft.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: removeAttachment.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<removeAttachment.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Remove an attachment from a draft.
 * @param {ActionParam.ObjectType<Attachment>} objectToDeleteParameter
 */
export interface removeAttachment extends ActionDefinition<removeAttachment.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'removeAttachment';
    description: 'Remove an attachment from a draft.';
    displayName: 'Remove Attachment';
    modifiedEntities: {};
    parameters: removeAttachment.ParamsDefinition;
    rid: 'ri.action.remove-attachment';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'remove-attachment';

    signatures: removeAttachment.Signatures;
  };
  apiName: 'removeAttachment';
  type: 'action';
  unsanitizedApiName: 'remove-attachment';
  osdkMetadata: typeof $osdkMetadata;
}

export const removeAttachment: removeAttachment = {
  apiName: 'removeAttachment',
  type: 'action',
  unsanitizedApiName: 'remove-attachment',
  osdkMetadata: $osdkMetadata,
};
