import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace createMailFilter {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    addLabelIds: {
      displayName: 'AddLabelIds';
      multiplicity: true;
      nullable: true;
      type: 'string';
    };
    archive: {
      displayName: 'Archive';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    criteriaFrom: {
      displayName: 'CriteriaFrom';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    criteriaHasAttachment: {
      displayName: 'CriteriaHasAttachment';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    criteriaHasWords: {
      displayName: 'CriteriaHasWords';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    criteriaSubject: {
      displayName: 'CriteriaSubject';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    criteriaTo: {
      displayName: 'CriteriaTo';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    filterId: {
      displayName: 'FilterId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    isEnabled: {
      displayName: 'IsEnabled';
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
    markRead: {
      displayName: 'MarkRead';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    star: {
      displayName: 'Star';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    trash: {
      displayName: 'Trash';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
  };

  /**
   * Create a MailFilter.
   */
  export interface Params {
    readonly addLabelIds?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;

    readonly archive?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly criteriaFrom?: ActionParam.PrimitiveType<'string'> | null;

    readonly criteriaHasAttachment?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly criteriaHasWords?: ActionParam.PrimitiveType<'string'> | null;

    readonly criteriaSubject?: ActionParam.PrimitiveType<'string'> | null;

    readonly criteriaTo?: ActionParam.PrimitiveType<'string'> | null;

    readonly filterId: ActionParam.PrimitiveType<'string'>;

    readonly isEnabled: ActionParam.PrimitiveType<'boolean'>;

    readonly mailboxId: ActionParam.PrimitiveType<'string'>;

    readonly markRead?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly star?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly trash?: ActionParam.PrimitiveType<'boolean'> | null;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Create a MailFilter.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: createMailFilter.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<createMailFilter.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Create a MailFilter.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [addLabelIds]
 * @param {ActionParam.PrimitiveType<"boolean">} [archive]
 * @param {ActionParam.PrimitiveType<"string">} [criteriaFrom]
 * @param {ActionParam.PrimitiveType<"boolean">} [criteriaHasAttachment]
 * @param {ActionParam.PrimitiveType<"string">} [criteriaHasWords]
 * @param {ActionParam.PrimitiveType<"string">} [criteriaSubject]
 * @param {ActionParam.PrimitiveType<"string">} [criteriaTo]
 * @param {ActionParam.PrimitiveType<"string">} filterId
 * @param {ActionParam.PrimitiveType<"boolean">} isEnabled
 * @param {ActionParam.PrimitiveType<"string">} mailboxId
 * @param {ActionParam.PrimitiveType<"boolean">} [markRead]
 * @param {ActionParam.PrimitiveType<"boolean">} [star]
 * @param {ActionParam.PrimitiveType<"boolean">} [trash]
 */
export interface createMailFilter extends ActionDefinition<createMailFilter.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'createMailFilter';
    description: 'Create a MailFilter.';
    displayName: 'Create MailFilter';
    modifiedEntities: {
      MailFilter: {
        created: true;
        modified: false;
      };
    };
    parameters: createMailFilter.ParamsDefinition;
    rid: 'ri.action.create-mail-filter';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'create-mail-filter';

    signatures: createMailFilter.Signatures;
  };
  apiName: 'createMailFilter';
  type: 'action';
  unsanitizedApiName: 'create-mail-filter';
  osdkMetadata: typeof $osdkMetadata;
}

export const createMailFilter: createMailFilter = {
  apiName: 'createMailFilter',
  type: 'action',
  unsanitizedApiName: 'create-mail-filter',
  osdkMetadata: $osdkMetadata,
};
