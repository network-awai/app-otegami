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

export namespace updateMailDraft {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    bodyPreview: {
      displayName: 'BodyPreview';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    objectToModifyParameter: {
      displayName: 'Modify object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<MailDraft>;
    };
    recipientAddress: {
      displayName: 'RecipientAddress';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    updatedAt: {
      displayName: 'UpdatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Changes the recipient address and body of a draft stored on this device. Nothing is sent.
   */
  export interface Params {
    readonly bodyPreview: ActionParam.PrimitiveType<'string'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly objectToModifyParameter: ActionParam.ObjectType<MailDraft>;

    readonly recipientAddress: ActionParam.PrimitiveType<'string'>;

    readonly updatedAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Changes the recipient address and body of a draft stored on this device. Nothing is sent.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: updateMailDraft.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<updateMailDraft.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Changes the recipient address and body of a draft stored on this device. Nothing is sent.
 * @param {ActionParam.PrimitiveType<"string">} bodyPreview
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.ObjectType<MailDraft>} objectToModifyParameter
 * @param {ActionParam.PrimitiveType<"string">} recipientAddress
 * @param {ActionParam.PrimitiveType<"timestamp">} updatedAt
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface updateMailDraft extends ActionDefinition<updateMailDraft.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'updateMailDraft';
    description: 'Changes the recipient address and body of a draft stored on this device. Nothing is sent.';
    displayName: 'Update Mail Draft';
    modifiedEntities: {
      MailDraft: {
        created: false;
        modified: true;
      };
    };
    parameters: updateMailDraft.ParamsDefinition;
    rid: 'ri.action.update-mail-draft';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'update-mail-draft';

    signatures: updateMailDraft.Signatures;
  };
  apiName: 'updateMailDraft';
  type: 'action';
  unsanitizedApiName: 'update-mail-draft';
  osdkMetadata: typeof $osdkMetadata;
}

export const updateMailDraft: updateMailDraft = {
  apiName: 'updateMailDraft',
  type: 'action',
  unsanitizedApiName: 'update-mail-draft',
  osdkMetadata: $osdkMetadata,
};
