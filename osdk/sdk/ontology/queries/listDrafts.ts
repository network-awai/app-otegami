import type { ObjectSpecifier, QueryDefinition, QueryParam, QueryResult, VersionBound } from '@osdk/client';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Draft } from '../objects/Draft.js';

export namespace listDrafts {
  export interface Signature {
    /**
     * Drafts still being edited, most recently changed first.
     */
    (query: listDrafts.Parameters): Promise<listDrafts.ReturnType>;
  }

  export interface Parameters {
    /**
     *   description: MailBinding (mailbox) primary key
     */
    readonly mailboxId: QueryParam.PrimitiveType<'string'>;
  }

  export type ReturnType = QueryResult.ObjectSetType<Draft>;
}

/**
 * Drafts still being edited, most recently changed first.
 */
export interface listDrafts extends QueryDefinition<listDrafts.Signature>, VersionBound<$ExpectedClientVersion> {
  __DefinitionMetadata?: {
    apiName: 'listDrafts';
    description: 'Drafts still being edited, most recently changed first.';
    displayName: 'Drafts';
    rid: 'ri.function-registry.itonami.ontology.app-otegami.query.listDrafts';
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
      objectSet: 'Draft';
      type: 'objectSet';
      __OsdkTargetType?: Draft;
    };
    signature: listDrafts.Signature;
  };
  apiName: 'listDrafts';
  type: 'query';
  version: '1.0.0';
  osdkMetadata: typeof $osdkMetadata;
}

/**
 * Drafts still being edited, most recently changed first.
 */
export const listDrafts: listDrafts = {
  apiName: 'listDrafts',
  type: 'query',
  version: '1.0.0',
  isFixedVersion: false,
  osdkMetadata: $osdkMetadata,
};
