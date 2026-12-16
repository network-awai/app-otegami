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

export namespace Label {
  export type PropertyKeys =
    'color' | 'createdAt' | 'kind' | 'labelId' | 'mailboxId' | 'name' | 'updatedAt' | 'visibility';

  export interface Links {
    readonly mailbox: $SingleLinkAccessor<MailBinding>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'Color'
     */
    readonly color: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Kind'
     */
    readonly kind: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LabelId'
     */
    readonly labelId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'MailboxId'
     */
    readonly mailboxId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Name'
     */
    readonly name: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'UpdatedAt'
     */
    readonly updatedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Visibility'
     */
    readonly visibility: $PropType['string'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<Label, Label.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Label.Props = keyof Label.Props,
  > = $Osdk.Instance<Label, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Label.Props = keyof Label.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface Label extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'Label';
  primaryKeyApiName: 'labelId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: Label.ObjectSet;
    props: Label.Props;
    linksType: Label.Links;
    strictProps: Label.StrictProps;
    requiredProps: 'labelId';
    apiName: 'Label';
    description: 'A Gmail-style label on threads and messages. System labels (Inbox, Sent, ...) are provisioned by the app and immutable.';
    displayName: 'Label';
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
    primaryKeyApiName: 'labelId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'Color'
       */
      color: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Kind'
       */
      kind: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LabelId'
       */
      labelId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'MailboxId'
       */
      mailboxId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Name'
       */
      name: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'UpdatedAt'
       */
      updatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Visibility'
       */
      visibility: $PropertyDef<'string', 'nullable', 'single'>;
    };
    rid: 'ri.Label';
    status: 'ACTIVE';
    titleProperty: 'name';
    type: 'object';
    visibility: undefined;
  };
}

export const Label = {
  type: 'object',
  apiName: 'Label',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'labelId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.Label',
  },
} satisfies Label & { internalDoNotUseMetadata: { rid: string } } as Label;
