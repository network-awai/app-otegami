import type { ObjectSpecifier, QueryDefinition, QueryParam, QueryResult, VersionBound } from '@osdk/client';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace unreadCount {
  export interface Signature {
    /**
     * Number of unread inbox threads in a mailbox.
     */
    (query: unreadCount.Parameters): Promise<unreadCount.ReturnType>;
  }

  export interface Parameters {
    /**
     *   description: MailBinding (mailbox) primary key
     */
    readonly mailboxId: QueryParam.PrimitiveType<'string'>;
  }

  export type ReturnType = QueryResult.PrimitiveType<'integer'>;
}

/**
 * Number of unread inbox threads in a mailbox.
 */
export interface unreadCount extends QueryDefinition<unreadCount.Signature>, VersionBound<$ExpectedClientVersion> {
  __DefinitionMetadata?: {
    apiName: 'unreadCount';
    description: 'Number of unread inbox threads in a mailbox.';
    displayName: 'Unread Count';
    rid: 'ri.function-registry.itonami.ontology.app-otegami.query.unreadCount';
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
      type: 'integer';
    };
    signature: unreadCount.Signature;
  };
  apiName: 'unreadCount';
  type: 'query';
  version: '1.0.0';
  osdkMetadata: typeof $osdkMetadata;
}

/**
 * Number of unread inbox threads in a mailbox.
 */
export const unreadCount: unreadCount = {
  apiName: 'unreadCount',
  type: 'query',
  version: '1.0.0',
  isFixedVersion: false,
  osdkMetadata: $osdkMetadata,
};
