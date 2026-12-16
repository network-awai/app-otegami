import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { MailBinding } from './MailBinding.js';
import type { Message } from './Message.js';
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

export namespace Thread {
  export type PropertyKeys =
    'createdAt' | 'folder' | 'labelIds' | 'lastMessageAt' | 'mailboxId' | 'subject' | 'threadId' | 'updatedAt';

  export interface Links {
    readonly drafts: Draft.ObjectSet;
    readonly mailbox: $SingleLinkAccessor<MailBinding>;
    readonly messages: Message.ObjectSet;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Folder'
     */
    readonly folder: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LabelIds'
     */
    readonly labelIds: $PropType['string'][] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LastMessageAt'
     */
    readonly lastMessageAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'MailboxId'
     */
    readonly mailboxId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Subject'
     */
    readonly subject: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ThreadId'
     */
    readonly threadId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'UpdatedAt'
     */
    readonly updatedAt: $PropType['timestamp'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<Thread, Thread.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Thread.Props = keyof Thread.Props,
  > = $Osdk.Instance<Thread, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Thread.Props = keyof Thread.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface Thread extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'Thread';
  primaryKeyApiName: 'threadId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: Thread.ObjectSet;
    props: Thread.Props;
    linksType: Thread.Links;
    strictProps: Thread.StrictProps;
    requiredProps: 'threadId';
    apiName: 'Thread';
    description: 'A conversation: messages sharing a subject chain in one mailbox.';
    displayName: 'Thread';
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
      messages: $ObjectMetadata.Link<Message, true>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'threadId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Folder'
       */
      folder: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LabelIds'
       */
      labelIds: $PropertyDef<'string', 'nullable', 'array'>;
      /**
       *   property status: active
       *
       *   display name: 'LastMessageAt'
       */
      lastMessageAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'MailboxId'
       */
      mailboxId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Subject'
       */
      subject: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ThreadId'
       */
      threadId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'UpdatedAt'
       */
      updatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
    };
    rid: 'ri.Thread';
    status: 'ACTIVE';
    titleProperty: 'subject';
    type: 'object';
    visibility: undefined;
  };
}

export const Thread = {
  type: 'object',
  apiName: 'Thread',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'threadId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.Thread',
  },
} satisfies Thread & { internalDoNotUseMetadata: { rid: string } } as Thread;
