import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { MailBinding } from './MailBinding.js';
import type { Draft } from './Draft.js';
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

export namespace Signature {
  export type PropertyKeys =
    'contentCid' | 'createdAt' | 'isDefault' | 'mailboxId' | 'name' | 'signatureId' | 'updatedAt';

  export interface Links {
    readonly drafts: Draft.ObjectSet;
    readonly mailbox: $SingleLinkAccessor<MailBinding>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'ContentCid'
     */
    readonly contentCid: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'IsDefault'
     */
    readonly isDefault: $PropType['boolean'] | undefined;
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
     *   display name: 'SignatureId'
     */
    readonly signatureId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'UpdatedAt'
     */
    readonly updatedAt: $PropType['timestamp'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<Signature, Signature.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Signature.Props = keyof Signature.Props,
  > = $Osdk.Instance<Signature, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Signature.Props = keyof Signature.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface Signature extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'Signature';
  primaryKeyApiName: 'signatureId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: Signature.ObjectSet;
    props: Signature.Props;
    linksType: Signature.Links;
    strictProps: Signature.StrictProps;
    requiredProps: 'signatureId';
    apiName: 'Signature';
    description: 'A reusable signature for a mailbox. At most one default per mailbox.';
    displayName: 'Signature';
    icon: {
      type: 'blueprint';
      color: '#2D72D2';
      name: 'cube';
    };
    implements: [];
    interfaceMap: {};
    inverseInterfaceMap: {};
    links: {
      drafts: $ObjectMetadata.Link<Draft, true>;
      mailbox: $ObjectMetadata.Link<MailBinding, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'signatureId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'ContentCid'
       */
      contentCid: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'IsDefault'
       */
      isDefault: $PropertyDef<'boolean', 'nullable', 'single'>;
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
       *   display name: 'SignatureId'
       */
      signatureId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'UpdatedAt'
       */
      updatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
    };
    rid: 'ri.Signature';
    status: 'ACTIVE';
    titleProperty: 'name';
    type: 'object';
    visibility: undefined;
  };
}

export const Signature = {
  type: 'object',
  apiName: 'Signature',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'signatureId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.Signature',
  },
} satisfies Signature & { internalDoNotUseMetadata: { rid: string } } as Signature;
