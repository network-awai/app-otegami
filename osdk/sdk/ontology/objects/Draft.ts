import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { MailBinding } from './MailBinding.js';
import type { Thread } from './Thread.js';
import type { Attachment } from './Attachment.js';
import type { Message } from './Message.js';
import type { Signature } from './Signature.js';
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

export namespace Draft {
  export type PropertyKeys =
    | 'bodyCid'
    | 'ccAddresses'
    | 'createdAt'
    | 'draftId'
    | 'mailboxId'
    | 'replyToMessageId'
    | 'signatureId'
    | 'state'
    | 'subject'
    | 'threadId'
    | 'toAddresses'
    | 'toPersonIds'
    | 'updatedAt';

  export interface Links {
    readonly attachments: Attachment.ObjectSet;
    readonly mailbox: $SingleLinkAccessor<MailBinding>;
    readonly replyTo: $SingleLinkAccessor<Message>;
    readonly sentMessages: Message.ObjectSet;
    readonly signature: $SingleLinkAccessor<Signature>;
    readonly thread: $SingleLinkAccessor<Thread>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'BodyCid'
     */
    readonly bodyCid: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CcAddresses'
     */
    readonly ccAddresses: $PropType['string'][] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'DraftId'
     */
    readonly draftId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'MailboxId'
     */
    readonly mailboxId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ReplyToMessageId'
     */
    readonly replyToMessageId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SignatureId'
     */
    readonly signatureId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'State'
     */
    readonly state: $PropType['string'] | undefined;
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
    readonly threadId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ToAddresses'
     */
    readonly toAddresses: $PropType['string'][] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ToPersonIds'
     */
    readonly toPersonIds: $PropType['string'][] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'UpdatedAt'
     */
    readonly updatedAt: $PropType['timestamp'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<Draft, Draft.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Draft.Props = keyof Draft.Props,
  > = $Osdk.Instance<Draft, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Draft.Props = keyof Draft.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface Draft extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'Draft';
  primaryKeyApiName: 'draftId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: Draft.ObjectSet;
    props: Draft.Props;
    linksType: Draft.Links;
    strictProps: Draft.StrictProps;
    requiredProps: 'draftId';
    apiName: 'Draft';
    description: 'A message being composed. Sending consumes the draft.';
    displayName: 'Draft';
    icon: {
      type: 'blueprint';
      color: '#2D72D2';
      name: 'cube';
    };
    implements: [];
    interfaceMap: {};
    inverseInterfaceMap: {};
    links: {
      attachments: $ObjectMetadata.Link<Attachment, true>;
      mailbox: $ObjectMetadata.Link<MailBinding, false>;
      replyTo: $ObjectMetadata.Link<Message, false>;
      sentMessages: $ObjectMetadata.Link<Message, true>;
      signature: $ObjectMetadata.Link<Signature, false>;
      thread: $ObjectMetadata.Link<Thread, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'draftId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'BodyCid'
       */
      bodyCid: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CcAddresses'
       */
      ccAddresses: $PropertyDef<'string', 'nullable', 'array'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'DraftId'
       */
      draftId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'MailboxId'
       */
      mailboxId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ReplyToMessageId'
       */
      replyToMessageId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SignatureId'
       */
      signatureId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'State'
       */
      state: $PropertyDef<'string', 'nullable', 'single'>;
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
      threadId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ToAddresses'
       */
      toAddresses: $PropertyDef<'string', 'nullable', 'array'>;
      /**
       *   property status: active
       *
       *   display name: 'ToPersonIds'
       */
      toPersonIds: $PropertyDef<'string', 'nullable', 'array'>;
      /**
       *   property status: active
       *
       *   display name: 'UpdatedAt'
       */
      updatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
    };
    rid: 'ri.Draft';
    status: 'ACTIVE';
    titleProperty: 'subject';
    type: 'object';
    visibility: undefined;
  };
}

export const Draft = {
  type: 'object',
  apiName: 'Draft',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'draftId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.Draft',
  },
} satisfies Draft & { internalDoNotUseMetadata: { rid: string } } as Draft;
