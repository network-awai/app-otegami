import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace sendMessage {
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
    messageId: {
      displayName: 'MessageId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Send a composed draft. The message is queued for the host to deliver; the draft is consumed. [function-backed: some fields are derived from linked objects] [external transmission: KOTOBA-164 explicit-per-action consent required]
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

    readonly messageId: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Send a composed draft. The message is queued for the host to deliver; the draft is consumed. [function-backed: some fields are derived from linked objects] [external transmission: KOTOBA-164 explicit-per-action consent required]
     */
    applyAction<OP extends ApplyActionOptions>(
      args: sendMessage.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<sendMessage.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Send a composed draft. The message is queued for the host to deliver; the draft is consumed. [function-backed: some fields are derived from linked objects] [external transmission: KOTOBA-164 explicit-per-action consent required]
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [consentId] KOTOBA-164 consent authorising this outbound transmission.
 * @param {ActionParam.PrimitiveType<"string">} [draftId] Draft this message was sent from (outbound only).
 * @param {ActionParam.PrimitiveType<"string">} messageId
 */
export interface sendMessage extends ActionDefinition<sendMessage.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'sendMessage';
    description: 'Send a composed draft. The message is queued for the host to deliver; the draft is consumed. [function-backed: some fields are derived from linked objects] [external transmission: KOTOBA-164 explicit-per-action consent required]';
    displayName: 'Send Message';
    modifiedEntities: {
      Message: {
        created: true;
        modified: false;
      };
    };
    parameters: sendMessage.ParamsDefinition;
    rid: 'ri.action.send-message';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'send-message';

    signatures: sendMessage.Signatures;
  };
  apiName: 'sendMessage';
  type: 'action';
  unsanitizedApiName: 'send-message';
  osdkMetadata: typeof $osdkMetadata;
}

export const sendMessage: sendMessage = {
  apiName: 'sendMessage',
  type: 'action',
  unsanitizedApiName: 'send-message',
  osdkMetadata: $osdkMetadata,
};
