import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Draft } from '../objects/Draft.js';

export namespace updateDraft {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    bodyCid: {
      displayName: 'BodyCid';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    ccAddresses: {
      displayName: 'CcAddresses';
      multiplicity: true;
      nullable: true;
      type: 'string';
    };
    objectToModifyParameter: {
      displayName: 'Modify object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<Draft>;
    };
    replyToMessageId: {
      displayName: 'ReplyToMessageId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    signatureId: {
      displayName: 'SignatureId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    subject: {
      displayName: 'Subject';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    threadId: {
      displayName: 'ThreadId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    toAddresses: {
      displayName: 'ToAddresses';
      multiplicity: true;
      nullable: true;
      type: 'string';
    };
    toPersonIds: {
      displayName: 'ToPersonIds';
      multiplicity: true;
      nullable: true;
      type: 'string';
    };
  };

  /**
   * Change a Draft.
   */
  export interface Params {
    readonly bodyCid?: ActionParam.PrimitiveType<'string'> | null;

    readonly ccAddresses?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;

    readonly objectToModifyParameter: ActionParam.ObjectType<Draft>;

    readonly replyToMessageId?: ActionParam.PrimitiveType<'string'> | null;

    readonly signatureId?: ActionParam.PrimitiveType<'string'> | null;

    readonly subject?: ActionParam.PrimitiveType<'string'> | null;

    readonly threadId?: ActionParam.PrimitiveType<'string'> | null;

    readonly toAddresses?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;

    readonly toPersonIds?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Change a Draft.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: updateDraft.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<updateDraft.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Change a Draft.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [bodyCid]
 * @param {ActionParam.PrimitiveType<"string">} [ccAddresses]
 * @param {ActionParam.ObjectType<Draft>} objectToModifyParameter
 * @param {ActionParam.PrimitiveType<"string">} [replyToMessageId]
 * @param {ActionParam.PrimitiveType<"string">} [signatureId]
 * @param {ActionParam.PrimitiveType<"string">} [subject]
 * @param {ActionParam.PrimitiveType<"string">} [threadId]
 * @param {ActionParam.PrimitiveType<"string">} [toAddresses]
 * @param {ActionParam.PrimitiveType<"string">} [toPersonIds]
 */
export interface updateDraft extends ActionDefinition<updateDraft.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'updateDraft';
    description: 'Change a Draft.';
    displayName: 'Update Draft';
    modifiedEntities: {
      Draft: {
        created: false;
        modified: true;
      };
    };
    parameters: updateDraft.ParamsDefinition;
    rid: 'ri.action.update-draft';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'update-draft';

    signatures: updateDraft.Signatures;
  };
  apiName: 'updateDraft';
  type: 'action';
  unsanitizedApiName: 'update-draft';
  osdkMetadata: typeof $osdkMetadata;
}

export const updateDraft: updateDraft = {
  apiName: 'updateDraft',
  type: 'action',
  unsanitizedApiName: 'update-draft',
  osdkMetadata: $osdkMetadata,
};
