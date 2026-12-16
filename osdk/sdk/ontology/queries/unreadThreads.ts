import type { ObjectSpecifier, QueryDefinition, QueryParam, QueryResult, VersionBound } from '@osdk/client';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Thread } from '../objects/Thread.js';

export namespace unreadThreads {
  export interface Signature {
    /**
     * Inbox threads with at least one unread message, newest first.
     */
    (query: unreadThreads.Parameters): Promise<unreadThreads.ReturnType>;
  }

  export interface Parameters {
    /**
     *   description: MailBinding (mailbox) primary key
     */
    readonly mailboxId: QueryParam.PrimitiveType<'string'>;
  }

  export type ReturnType = QueryResult.ObjectSetType<Thread>;
}

/**
 * Inbox threads with at least one unread message, newest first.
 */
export interface unreadThreads extends QueryDefinition<unreadThreads.Signature>, VersionBound<$ExpectedClientVersion> {
  __DefinitionMetadata?: {
    apiName: 'unreadThreads';
    description: 'Inbox threads with at least one unread message, newest first.';
    displayName: 'Unread Threads';
    rid: 'ri.function-registry.itonami.ontology.app-otegami.query.unreadThreads';
    type: 'query';
    version: '1.0.0';
    isFixedVersion: false;
    parameters: {
      /**
       *   description: MailBinding (mailbox) primary key
       */
      mailboxId: {
        description: 'MailBinding (mailbox) primary key';
        nullable: false;
        type: 'string';
      };
    };
    output: {
      nullable: false;
      objectSet: 'Thread';
      type: 'objectSet';
      __OsdkTargetType?: Thread;
    };
    signature: unreadThreads.Signature;
  };
  apiName: 'unreadThreads';
  type: 'query';
  version: '1.0.0';
  osdkMetadata: typeof $osdkMetadata;
}

/**
 * Inbox threads with at least one unread message, newest first.
 */
export const unreadThreads: unreadThreads = {
  apiName: 'unreadThreads',
  type: 'query',
  version: '1.0.0',
  isFixedVersion: false,
  osdkMetadata: $osdkMetadata,
};
