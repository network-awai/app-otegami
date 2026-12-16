import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { MailBinding } from './MailBinding.js';
import type { Thread } from './Thread.js';
import type { Attachment } from './Attachment.js';
import type { Draft } from './Draft.js';
import type { TransmissionConsent } from './TransmissionConsent.js';
import type { Person } from './Person.js';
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

export namespace Message {
  export type PropertyKeys =
    | 'bodyCid'
    | 'ccAddresses'
    | 'consentId'
    | 'createdAt'
    | 'deliveryState'
    | 'direction'
    | 'draftId'
    | 'folder'
    | 'forwardedFromMessageId'
    | 'inReplyToMessageId'
    | 'isRead'
    | 'isStarred'
    | 'labelIds'
    | 'mailboxId'
    | 'messageAt'
    | 'messageId'
    | 'recipientPersonIds'
    | 'senderAddress'
    | 'senderPersonId'
    | 'snippet'
    | 'subject'
    | 'threadId'
    | 'toAddresses'
    | 'updatedAt';

  export interface Links {
    readonly attachments: Attachment.ObjectSet;
    readonly consent: $SingleLinkAccessor<TransmissionConsent>;
    readonly draft: $SingleLinkAccessor<Draft>;
    readonly forwardedFrom: $SingleLinkAccessor<Message>;
    readonly forwards: Message.ObjectSet;
    readonly inReplyTo: $SingleLinkAccessor<Message>;
    readonly mailbox: $SingleLinkAccessor<MailBinding>;
    readonly replies: Message.ObjectSet;
    readonly replyDrafts: Draft.ObjectSet;
    readonly senderPerson: $SingleLinkAccessor<Person>;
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
     *   display name: 'ConsentId',
     *
     *   description: KOTOBA-164 consent authorising this outbound transmission.
     */
    readonly consentId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'DeliveryState'
     */
    readonly deliveryState: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Direction'
     */
    readonly direction: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'DraftId',
     *
     *   description: Draft this message was sent from (outbound only).
     */
    readonly draftId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Folder'
     */
    readonly folder: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ForwardedFromMessageId'
     */
    readonly forwardedFromMessageId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'InReplyToMessageId'
     */
    readonly inReplyToMessageId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'IsRead'
     */
    readonly isRead: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'IsStarred'
     */
    readonly isStarred: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LabelIds'
     */
    readonly labelIds: $PropType['string'][] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'MailboxId'
     */
    readonly mailboxId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'MessageAt'
     */
    readonly messageAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'MessageId'
     */
    readonly messageId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'RecipientPersonIds'
     */
    readonly recipientPersonIds: $PropType['string'][] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SenderAddress'
     */
    readonly senderAddress: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SenderPersonId'
     */
    readonly senderPersonId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Snippet'
     */
    readonly snippet: $PropType['string'] | undefined;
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
     *   display name: 'UpdatedAt'
     */
    readonly updatedAt: $PropType['timestamp'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<Message, Message.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Message.Props = keyof Message.Props,
  > = $Osdk.Instance<Message, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Message.Props = keyof Message.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface Message extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'Message';
  primaryKeyApiName: 'messageId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: Message.ObjectSet;
    props: Message.Props;
    linksType: Message.Links;
    strictProps: Message.StrictProps;
    requiredProps: 'messageId';
    apiName: 'Message';
    description: 'One email. Sender and recipients reference renrakusaki.Person; the body is content-addressed (no plaintext in the ontology).';
    displayName: 'Message';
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
      consent: $ObjectMetadata.Link<TransmissionConsent, false>;
      draft: $ObjectMetadata.Link<Draft, false>;
      forwardedFrom: $ObjectMetadata.Link<Message, false>;
      forwards: $ObjectMetadata.Link<Message, true>;
      inReplyTo: $ObjectMetadata.Link<Message, false>;
      mailbox: $ObjectMetadata.Link<MailBinding, false>;
      replies: $ObjectMetadata.Link<Message, true>;
      replyDrafts: $ObjectMetadata.Link<Draft, true>;
      senderPerson: $ObjectMetadata.Link<Person, false>;
      thread: $ObjectMetadata.Link<Thread, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'messageId';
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
       *   display name: 'ConsentId',
       *
       *   description: KOTOBA-164 consent authorising this outbound transmission.
       */
      consentId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'DeliveryState'
       */
      deliveryState: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Direction'
       */
      direction: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'DraftId',
       *
       *   description: Draft this message was sent from (outbound only).
       */
      draftId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Folder'
       */
      folder: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ForwardedFromMessageId'
       */
      forwardedFromMessageId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'InReplyToMessageId'
       */
      inReplyToMessageId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'IsRead'
       */
      isRead: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'IsStarred'
       */
      isStarred: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LabelIds'
       */
      labelIds: $PropertyDef<'string', 'nullable', 'array'>;
      /**
       *   property status: active
       *
       *   display name: 'MailboxId'
       */
      mailboxId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'MessageAt'
       */
      messageAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'MessageId'
       */
      messageId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RecipientPersonIds'
       */
      recipientPersonIds: $PropertyDef<'string', 'nullable', 'array'>;
      /**
       *   property status: active
       *
       *   display name: 'SenderAddress'
       */
      senderAddress: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SenderPersonId'
       */
      senderPersonId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Snippet'
       */
      snippet: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'UpdatedAt'
       */
      updatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
    };
    rid: 'ri.Message';
    status: 'ACTIVE';
    titleProperty: 'subject';
    type: 'object';
    visibility: undefined;
  };
}

export const Message = {
  type: 'object',
  apiName: 'Message',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'messageId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.Message',
  },
} satisfies Message & { internalDoNotUseMetadata: { rid: string } } as Message;
