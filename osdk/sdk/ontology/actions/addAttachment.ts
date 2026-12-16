import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace addAttachment {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    attachmentId: {
      displayName: 'AttachmentId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    draftId: {
      displayName: 'DraftId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    fileId: {
      displayName: 'FileId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    filename: {
      displayName: 'Filename';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    messageId: {
      displayName: 'MessageId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    mimeType: {
      displayName: 'MimeType';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    sha256: {
      displayName: 'Sha256';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    sizeBytes: {
      displayName: 'SizeBytes';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
  };

  /**
   * Attach a hozon file to a draft (or record an inbound message attachment).
   */
  export interface Params {
    readonly attachmentId: ActionParam.PrimitiveType<'string'>;

    readonly draftId?: ActionParam.PrimitiveType<'string'> | null;

    readonly fileId: ActionParam.PrimitiveType<'string'>;

    readonly filename: ActionParam.PrimitiveType<'string'>;

    readonly messageId?: ActionParam.PrimitiveType<'string'> | null;

    readonly mimeType: ActionParam.PrimitiveType<'string'>;

    readonly sha256: ActionParam.PrimitiveType<'string'>;

    readonly sizeBytes: ActionParam.PrimitiveType<'integer'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Attach a hozon file to a draft (or record an inbound message attachment).
     */
    applyAction<OP extends ApplyActionOptions>(
      args: addAttachment.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<addAttachment.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Attach a hozon file to a draft (or record an inbound message attachment).
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} attachmentId
 * @param {ActionParam.PrimitiveType<"string">} [draftId]
 * @param {ActionParam.PrimitiveType<"string">} fileId
 * @param {ActionParam.PrimitiveType<"string">} filename
 * @param {ActionParam.PrimitiveType<"string">} [messageId]
 * @param {ActionParam.PrimitiveType<"string">} mimeType
 * @param {ActionParam.PrimitiveType<"string">} sha256
 * @param {ActionParam.PrimitiveType<"integer">} sizeBytes
 */
export interface addAttachment extends ActionDefinition<addAttachment.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'addAttachment';
    description: 'Attach a hozon file to a draft (or record an inbound message attachment).';
    displayName: 'Add Attachment';
    modifiedEntities: {
      Attachment: {
        created: true;
        modified: false;
      };
    };
    parameters: addAttachment.ParamsDefinition;
    rid: 'ri.action.add-attachment';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'add-attachment';

    signatures: addAttachment.Signatures;
  };
  apiName: 'addAttachment';
  type: 'action';
  unsanitizedApiName: 'add-attachment';
  osdkMetadata: typeof $osdkMetadata;
}

export const addAttachment: addAttachment = {
  apiName: 'addAttachment',
  type: 'action',
  unsanitizedApiName: 'add-attachment',
  osdkMetadata: $osdkMetadata,
};
