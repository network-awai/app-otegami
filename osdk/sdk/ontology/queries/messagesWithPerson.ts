import type { ObjectSpecifier, QueryDefinition, QueryParam, QueryResult, VersionBound } from '@osdk/client';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { Message } from '../objects/Message.js';

export namespace messagesWithPerson {
  export interface Signature {
    /**
     * Messages where a renrakusaki.Person is the sender or a recipient (cross-app traversal for array references).
     */
    (query: messagesWithPerson.Parameters): Promise<messagesWithPerson.ReturnType>;
  }

  export interface Parameters {
    /**
     *   description: renrakusaki.Person primary key
     */
    readonly personId: QueryParam.PrimitiveType<'string'>;
  }

  export type ReturnType = QueryResult.ObjectSetType<Message>;
}

/**
 * Messages where a renrakusaki.Person is the sender or a recipient (cross-app traversal for array references).
 */
export interface messagesWithPerson
  extends QueryDefinition<messagesWithPerson.Signature>, VersionBound<$ExpectedClientVersion> {
  __DefinitionMetadata?: {
    apiName: 'messagesWithPerson';
    description: 'Messages where a renrakusaki.Person is the sender or a recipient (cross-app traversal for array references).';
    displayName: 'Messages with Person';
    rid: 'ri.function-registry.itonami.ontology.app-otegami.query.messagesWithPerson';
    type: 'query';
    version: '1.0.0';
    isFixedVersion: false;
    parameters: {
      /**
       *   description: renrakusaki.Person primary key
       */
      personId: {
        description: 'renrakusaki.Person primary key';
        nullable: false;
        type: 'string';
      };
    };
    output: {
      nullable: false;
      objectSet: 'Message';
      type: 'objectSet';
      __OsdkTargetType?: Message;
    };
    signature: messagesWithPerson.Signature;
  };
  apiName: 'messagesWithPerson';
  type: 'query';
  version: '1.0.0';
  osdkMetadata: typeof $osdkMetadata;
}

/**
 * Messages where a renrakusaki.Person is the sender or a recipient (cross-app traversal for array references).
 */
export const messagesWithPerson: messagesWithPerson = {
  apiName: 'messagesWithPerson',
  type: 'query',
  version: '1.0.0',
  isFixedVersion: false,
  osdkMetadata: $osdkMetadata,
};
