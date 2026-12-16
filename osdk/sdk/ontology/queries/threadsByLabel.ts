import type { ObjectSpecifier, QueryDefinition, QueryParam, QueryResult, VersionBound } from '@osdk/client';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Thread } from '../objects/Thread.js';

export namespace threadsByLabel {
  export interface Signature {
    /**
     * Threads carrying a label (on the thread or any of its messages), excluding trash, newest first.
     */
    (query: threadsByLabel.Parameters): Promise<threadsByLabel.ReturnType>;
  }

  export interface Parameters {
    /**
     *   description: Label primary key
     */
    readonly labelId: QueryParam.PrimitiveType<'string'>;

    /**
     *   description: MailBinding (mailbox) primary key
     */
    readonly mailboxId: QueryParam.PrimitiveType<'string'>;
  }

  export type ReturnType = QueryResult.ObjectSetType<Thread>;
}

/**
 * Threads carrying a label (on the thread or any of its messages), excluding trash, newest first.
 */
export interface threadsByLabel
  extends QueryDefinition<threadsByLabel.Signature>, VersionBound<$ExpectedClientVersion> {
  __DefinitionMetadata?: {
    apiName: 'threadsByLabel';
    description: 'Threads carrying a label (on the thread or any of its messages), excluding trash, newest first.';
    displayName: 'Threads by Label';
    rid: 'ri.function-registry.itonami.ontology.app-otegami.query.threadsByLabel';
    type: 'query';
    version: '1.0.0';
    isFixedVersion: false;
    parameters: {
      /**
       *   description: Label primary key
       */
      labelId: {
        description: 'Label primary key';
        nullable: false;
        type: 'string';
      };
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
    signature: threadsByLabel.Signature;
  };
  apiName: 'threadsByLabel';
  type: 'query';
  version: '1.0.0';
  osdkMetadata: typeof $osdkMetadata;
}

/**
 * Threads carrying a label (on the thread or any of its messages), excluding trash, newest first.
 */
export const threadsByLabel: threadsByLabel = {
  apiName: 'threadsByLabel',
  type: 'query',
  version: '1.0.0',
  isFixedVersion: false,
  osdkMetadata: $osdkMetadata,
};
