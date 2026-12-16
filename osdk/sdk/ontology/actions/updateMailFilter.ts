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

export namespace updateMailFilter {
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
    isEnabled: {
      displayName: 'IsEnabled';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    markRead: {
      displayName: 'MarkRead';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    objectToModifyParameter: {
      displayName: 'Modify object';
      multiplicity: false;
      nullable: false;
      type: ActionMetadata.DataType.Object<MailFilter>;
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
   * Change a MailFilter.
   */
  export interface Params {
    readonly addLabelIds?: ReadonlyArray<ActionParam.PrimitiveType<'string'>> | null;

    readonly archive?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly criteriaFrom?: ActionParam.PrimitiveType<'string'> | null;

    readonly criteriaHasAttachment?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly criteriaHasWords?: ActionParam.PrimitiveType<'string'> | null;

    readonly criteriaSubject?: ActionParam.PrimitiveType<'string'> | null;

    readonly criteriaTo?: ActionParam.PrimitiveType<'string'> | null;

    readonly isEnabled?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly markRead?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly objectToModifyParameter: ActionParam.ObjectType<MailFilter>;

    readonly star?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly trash?: ActionParam.PrimitiveType<'boolean'> | null;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Change a MailFilter.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: updateMailFilter.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<updateMailFilter.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Change a MailFilter.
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
 * @param {ActionParam.PrimitiveType<"boolean">} [isEnabled]
 * @param {ActionParam.PrimitiveType<"boolean">} [markRead]
 * @param {ActionParam.ObjectType<MailFilter>} objectToModifyParameter
 * @param {ActionParam.PrimitiveType<"boolean">} [star]
 * @param {ActionParam.PrimitiveType<"boolean">} [trash]
 */
export interface updateMailFilter extends ActionDefinition<updateMailFilter.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'updateMailFilter';
    description: 'Change a MailFilter.';
    displayName: 'Update MailFilter';
    modifiedEntities: {
      MailFilter: {
        created: false;
        modified: true;
      };
    };
    parameters: updateMailFilter.ParamsDefinition;
    rid: 'ri.action.update-mail-filter';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'update-mail-filter';

    signatures: updateMailFilter.Signatures;
  };
  apiName: 'updateMailFilter';
  type: 'action';
  unsanitizedApiName: 'update-mail-filter';
  osdkMetadata: typeof $osdkMetadata;
}

export const updateMailFilter: updateMailFilter = {
  apiName: 'updateMailFilter',
  type: 'action',
  unsanitizedApiName: 'update-mail-filter',
  osdkMetadata: $osdkMetadata,
};
