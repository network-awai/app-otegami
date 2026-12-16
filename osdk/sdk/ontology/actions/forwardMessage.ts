import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace forwardMessage {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    consentId: {
      description: 'KOTOBA-164 consent authorising this outbound transmission.';
      displayName: 'ConsentId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    draftId: {
      description: 'Draft this message was sent from (outbound only).';
      displayName: 'DraftId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    forwardedFromMessageId: {
      displayName: 'ForwardedFromMessageId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    messageId: {
      displayName: 'MessageId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Forward an existing message to new recipients using a draft for the cover note. [function-backed: some fields are derived from linked objects] [external transmission: KOTOBA-164 explicit-per-action consent required]
   */
  export interface Params {
    /**
     * KOTOBA-164 consent authorising this outbound transmission.
     */
    readonly consentId?: ActionParam.PrimitiveType<'string'> | null;
    /**
     * Draft this message was sent from (outbound only).
     */
    readonly draftId?: ActionParam.PrimitiveType<'string'> | null;

    readonly forwardedFromMessageId?: ActionParam.PrimitiveType<'string'> | null;

    readonly messageId: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Forward an existing message to new recipients using a draft for the cover note. [function-backed: some fields are derived from linked objects] [external transmission: KOTOBA-164 explicit-per-action consent required]
     */
    applyAction<OP extends ApplyActionOptions>(
      args: forwardMessage.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<forwardMessage.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Forward an existing message to new recipients using a draft for the cover note. [function-backed: some fields are derived from linked objects] [external transmission: KOTOBA-164 explicit-per-action consent required]
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [consentId] KOTOBA-164 consent authorising this outbound transmission.
 * @param {ActionParam.PrimitiveType<"string">} [draftId] Draft this message was sent from (outbound only).
 * @param {ActionParam.PrimitiveType<"string">} [forwardedFromMessageId]
 * @param {ActionParam.PrimitiveType<"string">} messageId
 */
export interface forwardMessage extends ActionDefinition<forwardMessage.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'forwardMessage';
    description: 'Forward an existing message to new recipients using a draft for the cover note. [function-backed: some fields are derived from linked objects] [external transmission: KOTOBA-164 explicit-per-action consent required]';
    displayName: 'Forward Message';
    modifiedEntities: {
      Message: {
        created: true;
        modified: false;
      };
    };
    parameters: forwardMessage.ParamsDefinition;
    rid: 'ri.action.forward-message';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'forward-message';

    signatures: forwardMessage.Signatures;
  };
  apiName: 'forwardMessage';
  type: 'action';
  unsanitizedApiName: 'forward-message';
  osdkMetadata: typeof $osdkMetadata;
}

export const forwardMessage: forwardMessage = {
  apiName: 'forwardMessage',
  type: 'action',
  unsanitizedApiName: 'forward-message',
  osdkMetadata: $osdkMetadata,
};
