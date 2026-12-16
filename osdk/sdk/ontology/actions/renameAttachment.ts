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

export namespace renameAttachment {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    filename: {
      displayName: 'Filename';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    objectToModifyParameter: {
      displayName: 'Modify object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Attachment>;
    };
  };

  /**
   * Rename an attachment on a draft.
   */
  export interface Params {
    readonly filename: ActionParam.PrimitiveType<'string'>;

    readonly objectToModifyParameter: ActionParam.ObjectType<Attachment>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Rename an attachment on a draft.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: renameAttachment.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<renameAttachment.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Rename an attachment on a draft.
 * @param {ActionParam.PrimitiveType<"string">} filename
 * @param {ActionParam.ObjectType<Attachment>} objectToModifyParameter
 */
export interface renameAttachment extends ActionDefinition<renameAttachment.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'renameAttachment';
    description: 'Rename an attachment on a draft.';
    displayName: 'Rename Attachment';
    modifiedEntities: {
      Attachment: {
        created: false;
        modified: true;
      };
    };
    parameters: renameAttachment.ParamsDefinition;
    rid: 'ri.action.rename-attachment';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'rename-attachment';

    signatures: renameAttachment.Signatures;
  };
  apiName: 'renameAttachment';
  type: 'action';
  unsanitizedApiName: 'rename-attachment';
  osdkMetadata: typeof $osdkMetadata;
}

export const renameAttachment: renameAttachment = {
  apiName: 'renameAttachment',
  type: 'action',
  unsanitizedApiName: 'rename-attachment',
  osdkMetadata: $osdkMetadata,
};
