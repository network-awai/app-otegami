import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { MailBinding } from './MailBinding.js';
import type {
  PropertyKeys as $PropertyKeys,
  ObjectTypeDefinition as $ObjectTypeDefinition,
  ObjectMetadata as $ObjectMetadata,
} from '@osdk/client';
import type {
  ObjectSet as $ObjectSet,
  Osdk as $Osdk,
  OsdkObject as $OsdkObject,
  PropertyValueWireToClient as $PropType,
  SingleLinkAccessor as $SingleLinkAccessor,
} from '@osdk/client';

export namespace MailFilter {
  export type PropertyKeys =
    | 'addLabelIds'
    | 'archive'
    | 'createdAt'
    | 'criteriaFrom'
    | 'criteriaHasAttachment'
    | 'criteriaHasWords'
    | 'criteriaSubject'
    | 'criteriaTo'
    | 'filterId'
    | 'isEnabled'
    | 'mailboxId'
    | 'markRead'
    | 'star'
    | 'trash'
    | 'updatedAt';

  export interface Links {
    readonly mailbox: $SingleLinkAccessor<MailBinding>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'AddLabelIds'
     */
    readonly addLabelIds: $PropType['string'][] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Archive'
     */
    readonly archive: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CriteriaFrom'
     */
    readonly criteriaFrom: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CriteriaHasAttachment'
     */
    readonly criteriaHasAttachment: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CriteriaHasWords'
     */
    readonly criteriaHasWords: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CriteriaSubject'
     */
    readonly criteriaSubject: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CriteriaTo'
     */
    readonly criteriaTo: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'FilterId'
     */
    readonly filterId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'IsEnabled'
     */
    readonly isEnabled: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'MailboxId'
     */
    readonly mailboxId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'MarkRead'
     */
    readonly markRead: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Star'
     */
    readonly star: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Trash'
     */
    readonly trash: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'UpdatedAt'
     */
    readonly updatedAt: $PropType['timestamp'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<MailFilter, MailFilter.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof MailFilter.Props = keyof MailFilter.Props,
  > = $Osdk.Instance<MailFilter, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof MailFilter.Props = keyof MailFilter.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface MailFilter extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'MailFilter';
  primaryKeyApiName: 'filterId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: MailFilter.ObjectSet;
    props: MailFilter.Props;
    linksType: MailFilter.Links;
    strictProps: MailFilter.StrictProps;
    requiredProps: 'filterId';
    apiName: 'MailFilter';
    description: 'A Gmail-style filter: criteria plus actions applied to incoming mail. Forwarding is deliberately not a filter action (external transmission needs per-message consent).';
    displayName: 'Mail Filter';
    icon: {
      type: 'blueprint';
      color: '#2D72D2';
      name: 'cube';
    };
    implements: [];
    interfaceMap: {};
    inverseInterfaceMap: {};
    links: {
      mailbox: $ObjectMetadata.Link<MailBinding, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'filterId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'AddLabelIds'
       */
      addLabelIds: $PropertyDef<'string', 'nullable', 'array'>;
      /**
       *   property status: active
       *
       *   display name: 'Archive'
       */
      archive: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CriteriaFrom'
       */
      criteriaFrom: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CriteriaHasAttachment'
       */
      criteriaHasAttachment: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CriteriaHasWords'
       */
      criteriaHasWords: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CriteriaSubject'
       */
      criteriaSubject: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CriteriaTo'
       */
      criteriaTo: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'FilterId'
       */
      filterId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'IsEnabled'
       */
      isEnabled: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'MailboxId'
       */
      mailboxId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'MarkRead'
       */
      markRead: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Star'
       */
      star: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Trash'
       */
      trash: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'UpdatedAt'
       */
      updatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
    };
    rid: 'ri.MailFilter';
    status: 'ACTIVE';
    titleProperty: 'filterId';
    type: 'object';
    visibility: undefined;
  };
}

export const MailFilter = {
  type: 'object',
  apiName: 'MailFilter',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'filterId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.MailFilter',
  },
} satisfies MailFilter & { internalDoNotUseMetadata: { rid: string } } as MailFilter;
