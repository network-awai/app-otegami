import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { Message } from './Message.js';
import type { Draft } from './Draft.js';
import type { File } from './File.js';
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

export namespace Attachment {
  export type PropertyKeys =
    | 'attachmentId'
    | 'createdAt'
    | 'draftId'
    | 'fileId'
    | 'filename'
    | 'messageId'
    | 'mimeType'
    | 'sha256'
    | 'sizeBytes'
    | 'updatedAt';

  export interface Links {
    readonly draft: $SingleLinkAccessor<Draft>;
    readonly file: $SingleLinkAccessor<File>;
    readonly message: $SingleLinkAccessor<Message>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'AttachmentId'
     */
    readonly attachmentId: $PropType['string'];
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
    readonly draftId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'FileId'
     */
    readonly fileId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Filename'
     */
    readonly filename: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'MessageId'
     */
    readonly messageId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'MimeType'
     */
    readonly mimeType: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Sha256'
     */
    readonly sha256: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SizeBytes'
     */
    readonly sizeBytes: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'UpdatedAt'
     */
    readonly updatedAt: $PropType['timestamp'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<Attachment, Attachment.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Attachment.Props = keyof Attachment.Props,
  > = $Osdk.Instance<Attachment, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof Attachment.Props = keyof Attachment.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface Attachment extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'Attachment';
  primaryKeyApiName: 'attachmentId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: Attachment.ObjectSet;
    props: Attachment.Props;
    linksType: Attachment.Links;
    strictProps: Attachment.StrictProps;
    requiredProps: 'attachmentId';
    apiName: 'Attachment';
    description: 'A file attached to a message or draft. Bytes live in hozon (hozon.File); this holds metadata only.';
    displayName: 'Attachment';
    icon: {
      type: 'blueprint';
      color: '#2D72D2';
      name: 'cube';
    };
    implements: [];
    interfaceMap: {};
    inverseInterfaceMap: {};
    links: {
      draft: $ObjectMetadata.Link<Draft, false>;
      file: $ObjectMetadata.Link<File, false>;
      message: $ObjectMetadata.Link<Message, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'attachmentId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'AttachmentId'
       */
      attachmentId: $PropertyDef<'string', 'non-nullable', 'single'>;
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
      draftId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'FileId'
       */
      fileId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Filename'
       */
      filename: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'MessageId'
       */
      messageId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'MimeType'
       */
      mimeType: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Sha256'
       */
      sha256: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SizeBytes'
       */
      sizeBytes: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'UpdatedAt'
       */
      updatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
    };
    rid: 'ri.Attachment';
    status: 'ACTIVE';
    titleProperty: 'filename';
    type: 'object';
    visibility: undefined;
  };
}

export const Attachment = {
  type: 'object',
  apiName: 'Attachment',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'attachmentId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.Attachment',
  },
} satisfies Attachment & { internalDoNotUseMetadata: { rid: string } } as Attachment;
