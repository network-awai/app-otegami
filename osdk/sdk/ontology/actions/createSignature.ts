import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace createSignature {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    contentCid: {
      displayName: 'ContentCid';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    isDefault: {
      displayName: 'IsDefault';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    mailboxId: {
      displayName: 'MailboxId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    name: {
      displayName: 'Name';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    signatureId: {
      displayName: 'SignatureId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Create a Signature.
   */
  export interface Params {
    readonly contentCid: ActionParam.PrimitiveType<'string'>;

    readonly isDefault: ActionParam.PrimitiveType<'boolean'>;

    readonly mailboxId: ActionParam.PrimitiveType<'string'>;

    readonly name: ActionParam.PrimitiveType<'string'>;

    readonly signatureId: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Create a Signature.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: createSignature.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<createSignature.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Create a Signature.
 * @param {ActionParam.PrimitiveType<"string">} contentCid
 * @param {ActionParam.PrimitiveType<"boolean">} isDefault
 * @param {ActionParam.PrimitiveType<"string">} mailboxId
 * @param {ActionParam.PrimitiveType<"string">} name
 * @param {ActionParam.PrimitiveType<"string">} signatureId
 */
export interface createSignature extends ActionDefinition<createSignature.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'createSignature';
    description: 'Create a Signature.';
    displayName: 'Create Signature';
    modifiedEntities: {
      Signature: {
        created: true;
        modified: false;
      };
    };
    parameters: createSignature.ParamsDefinition;
    rid: 'ri.action.create-signature';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'create-signature';

    signatures: createSignature.Signatures;
  };
  apiName: 'createSignature';
  type: 'action';
  unsanitizedApiName: 'create-signature';
  osdkMetadata: typeof $osdkMetadata;
}

export const createSignature: createSignature = {
  apiName: 'createSignature',
  type: 'action',
  unsanitizedApiName: 'create-signature',
  osdkMetadata: $osdkMetadata,
};
