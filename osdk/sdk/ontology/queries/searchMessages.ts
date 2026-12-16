import type { ObjectSpecifier, QueryDefinition, QueryParam, QueryResult, VersionBound } from '@osdk/client';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Message } from '../objects/Message.js';

export namespace searchMessages {
  export interface Signature {
    /**
     * Messages matching sender (address substring or renrakusaki person id), subject substring and a date range, excluding trash, newest first.
     */
    (query: searchMessages.Parameters): Promise<searchMessages.ReturnType>;
  }

  export interface Parameters {
    /**
     *   description: Inclusive lower bound on messageAt
     */
    readonly after?: QueryParam.PrimitiveType<'timestamp'>;

    /**
     *   description: Exclusive upper bound on messageAt
     */
    readonly before?: QueryParam.PrimitiveType<'timestamp'>;

    /**
     *   description: MailBinding (mailbox) primary key
     */
    readonly mailboxId: QueryParam.PrimitiveType<'string'>;

    /**
     *   description: Sender address substring or renrakusaki.Person id
     */
    readonly sender?: QueryParam.PrimitiveType<'string'>;

    /**
     *   description: Case-insensitive subject substring
     */
    readonly subject?: QueryParam.PrimitiveType<'string'>;
  }

  export type ReturnType = QueryResult.ObjectSetType<Message>;
}

/**
 * Messages matching sender (address substring or renrakusaki person id), subject substring and a date range, excluding trash, newest first.
 */
export interface searchMessages
  extends QueryDefinition<searchMessages.Signature>, VersionBound<$ExpectedClientVersion> {
  __DefinitionMetadata?: {
    apiName: 'searchMessages';
    description: 'Messages matching sender (address substring or renrakusaki person id), subject substring and a date range, excluding trash, newest first.';
    displayName: 'Search Messages';
    rid: 'ri.function-registry.itonami.ontology.app-otegami.query.searchMessages';
    type: 'query';
    version: '1.0.0';
    isFixedVersion: false;
    parameters: {
      /**
       *   description: Inclusive lower bound on messageAt
       */
      after: {
        description: 'Inclusive lower bound on messageAt';
        nullable: true;
        type: 'timestamp';
      };
      /**
       *   description: Exclusive upper bound on messageAt
       */
      before: {
        description: 'Exclusive upper bound on messageAt';
        nullable: true;
        type: 'timestamp';
      };
      /**
       *   description: MailBinding (mailbox) primary key
       */
      mailboxId: {
        description: 'MailBinding (mailbox) primary key';
        nullable: false;
        type: 'string';
      };
      /**
       *   description: Sender address substring or renrakusaki.Person id
       */
      sender: {
        description: 'Sender address substring or renrakusaki.Person id';
        nullable: true;
        type: 'string';
      };
      /**
       *   description: Case-insensitive subject substring
       */
      subject: {
        description: 'Case-insensitive subject substring';
        nullable: true;
        type: 'string';
      };
    };
    output: {
      nullable: false;
      objectSet: 'Message';
      type: 'objectSet';
      __OsdkTargetType?: Message;
    };
    signature: searchMessages.Signature;
  };
  apiName: 'searchMessages';
  type: 'query';
  version: '1.0.0';
  osdkMetadata: typeof $osdkMetadata;
}

/**
 * Messages matching sender (address substring or renrakusaki person id), subject substring and a date range, excluding trash, newest first.
 */
export const searchMessages: searchMessages = {
  apiName: 'searchMessages',
  type: 'query',
  version: '1.0.0',
  isFixedVersion: false,
  osdkMetadata: $osdkMetadata,
};
