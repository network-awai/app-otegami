import {
  type InterfaceType,
  type ObjectType,
  OntologyEntityTypeEnum,
  defineCreateObjectAction,
  defineDeleteObjectAction,
  defineLink,
  defineModifyObjectAction,
  defineObject,
  importOntologyEntity,
  importSharedPropertyType,
} from "@osdk/maker";

const str = () => ({ type: "string" as const });
const int = () => ({ type: "integer" as const });
const dbl = () => ({ type: "double" as const });
const bool = () => ({ type: "boolean" as const });
const ts = () => ({ type: "timestamp" as const });

const oneOf = (values: readonly string[]) => ({
  type: "oneOf" as const,
  oneOf: values.map((value) => ({
    label: value,
    value: { type: "string" as const, string: value },
  })),
});

const reqStr = () => ({ customParameterType: "string" as const, required: true });
const reqInt = () => ({ customParameterType: "integer" as const, required: true });
const reqDbl = () => ({ customParameterType: "double" as const, required: true });
const reqBool = () => ({ customParameterType: "boolean" as const, required: true });
const reqTs = () => ({ customParameterType: "timestamp" as const, required: true });
const reqChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

// Canonical SharedPropertyTypes imported from com-junkawasaki/west-manifest governance-core (zero local duplication)
export const sptValidationDigest = importSharedPropertyType({
  apiName: "validationDigest",
  packageName: "gov",
  typeHint: "string",
});
export const sptExecutionMode = importSharedPropertyType({
  apiName: "executionMode",
  packageName: "gov",
  typeHint: "string",
});
export const sptEgressPermitted = importSharedPropertyType({
  apiName: "egressPermitted",
  packageName: "gov",
  typeHint: "boolean",
});
export const sptGovernanceStatus = importSharedPropertyType({
  apiName: "governanceStatus",
  packageName: "gov",
  typeHint: "string",
});

// Canonical InterfaceType imported from west-manifest.governance-core
export const extDomainGovernedArtifact = {
  __type: OntologyEntityTypeEnum.INTERFACE_TYPE,
  apiName: "gov.DomainGovernedArtifact",
  displayMetadata: {
    displayName: "DomainGovernedArtifact",
    description: "Canonical governed artifact interface imported from west-manifest governance-core.",
  },
  status: { type: "active" as const },
  extendsInterfaces: [],
  links: [],
  propertiesV2: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
  propertiesV3: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
} as const;
importOntologyEntity(extDomainGovernedArtifact as unknown as Parameters<typeof importOntologyEntity>[0]);

// Canonical parent ObjectTypes imported for cross-ontology defineLink
export const extRepositoryAnchor = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "gov.RepositoryAnchor",
  displayName: "Repository Anchor",
  pluralDisplayName: "Repository Anchors",
  primaryKeyPropertyApiName: "repoId",
  titlePropertyApiName: "repoId",
  properties: [
    { apiName: "repoId", type: "string", displayName: "Repository ID" },
    { apiName: "org", type: "string", displayName: "Owned Organization" },
    { apiName: "verificationState", type: "string", displayName: "Verification State" },
  ],
} as const;
importOntologyEntity(extRepositoryAnchor as unknown as Parameters<typeof importOntologyEntity>[0]);

export const extCanonicalParent = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "oac.SekaiShushuDomain",
  displayName: "Sekai Shushu Domain",
  pluralDisplayName: "Sekai Shushu Domains",
  primaryKeyPropertyApiName: "domainId",
  titlePropertyApiName: "domainId",
  properties: [
    { apiName: "domainId", type: "string", displayName: "Canonical Parent ID" },
    { apiName: "canonicalCode", type: "string", displayName: "Canonical Code" },
  ],
} as const;
importOntologyEntity(extCanonicalParent as unknown as Parameters<typeof importOntologyEntity>[0]);

const interfaceMapping = [
  {
    implements: extDomainGovernedArtifact as unknown as InterfaceType,
    propertyMapping: [
      { interfaceProperty: "gov.validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "gov.executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "gov.egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "gov.governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objMailRouteRule = defineObject({
  apiName: "MailRouteRule",
  displayName: "Mail Route Rule",
  pluralDisplayName: "Mail Route Rules",
  description: "Pure aiueos mailer route admission rule enforcing fail-closed JSON validation and zero plaintext fallback hosts.",
  primaryKeyPropertyApiName: "ruleId",
  titlePropertyApiName: "ruleId",
  implementsInterfaces: interfaceMapping,
  properties: {
    ruleId: str(),
    nsidPrefix: str(),
    routeDecision: str(),
    failClosed: bool(),
    draftId: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objMailThread = defineObject({
  apiName: "MailThread",
  displayName: "Mail Thread",
  pluralDisplayName: "Mail Threads",
  description: "A conversation thread grouping related mail messages within the otegamai mail system.",
  primaryKeyPropertyApiName: "threadId",
  titlePropertyApiName: "threadId",
  implementsInterfaces: interfaceMapping,
  properties: {
    threadId: str(),
    subject: str(),
    status: str(),
    messageCount: int(),
    lastActivityAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objMailDraft = defineObject({
  apiName: "MailDraft",
  displayName: "Mail Draft",
  pluralDisplayName: "Mail Drafts",
  description: "An unsent draft message composed within the otegamai mail system.",
  primaryKeyPropertyApiName: "draftId",
  titlePropertyApiName: "draftId",
  implementsInterfaces: interfaceMapping,
  properties: {
    draftId: str(),
    recipientAddress: str(),
    bodyPreview: str(),
    hasAttachment: bool(),
    threadId: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objOtehonVerificationRun = defineObject({
  apiName: "OtehonVerificationRun",
  displayName: "Otehon Verification Run",
  pluralDisplayName: "Otehon Verification Runs",
  description: "A recorded execution of the otehon local verification pipeline for repository integrity checks.",
  primaryKeyPropertyApiName: "runId",
  titlePropertyApiName: "runId",
  implementsInterfaces: interfaceMapping,
  properties: {
    runId: str(),
    operationStatus: str(),
    durationSeconds: dbl(),
    checksExecuted: int(),
    startedAt: ts(),
    bindingId: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objMailBinding = defineObject({
  apiName: "MailBinding",
  displayName: "Mail Binding",
  pluralDisplayName: "Mail Bindings",
  description: "A binding record linking a mail route rule to a specific mailer component or WASM module.",
  primaryKeyPropertyApiName: "bindingId",
  titlePropertyApiName: "bindingId",
  implementsInterfaces: interfaceMapping,
  properties: {
    bindingId: str(),
    componentName: str(),
    wasmModulePath: str(),
    isActive: bool(),
    boundAt: ts(),
    ruleId: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objMailLabel = defineObject({
  apiName: "MailLabel",
  displayName: "Mail Label",
  pluralDisplayName: "Mail Labels",
  description: "A user-defined label for categorising and filtering mail threads and messages.",
  primaryKeyPropertyApiName: "labelId",
  titlePropertyApiName: "labelId",
  implementsInterfaces: interfaceMapping,
  properties: {
    labelId: str(),
    labelName: str(),
    colorHex: str(),
    isSystemLabel: bool(),
    threadId: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkRuleAppliesToBinding = defineLink({
  apiName: "ruleAppliesToBinding",
  one: {
    object: objMailRouteRule,
    metadata: {
      apiName: "bindings",
      displayName: "bindings",
      pluralDisplayName: "bindings",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objMailBinding,
    metadata: {
      apiName: "routeRule",
      displayName: "routeRule",
      pluralDisplayName: "routeRule",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "ruleId",
});

export const linkThreadContainsDraft = defineLink({
  apiName: "threadContainsDraft",
  one: {
    object: objMailThread,
    metadata: {
      apiName: "drafts",
      displayName: "drafts",
      pluralDisplayName: "drafts",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objMailDraft,
    metadata: {
      apiName: "parentThread",
      displayName: "parentThread",
      pluralDisplayName: "parentThread",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "threadId",
});

export const linkBindingVerifiedByRun = defineLink({
  apiName: "bindingVerifiedByRun",
  one: {
    object: objMailBinding,
    metadata: {
      apiName: "verificationRuns",
      displayName: "verificationRuns",
      pluralDisplayName: "verificationRuns",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objOtehonVerificationRun,
    metadata: {
      apiName: "verifiedBinding",
      displayName: "verifiedBinding",
      pluralDisplayName: "verifiedBinding",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "bindingId",
});

export const linkThreadCarriesLabel = defineLink({
  apiName: "threadCarriesLabel",
  one: {
    object: objMailThread,
    metadata: {
      apiName: "labels",
      displayName: "labels",
      pluralDisplayName: "labels",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objMailLabel,
    metadata: {
      apiName: "appliedThread",
      displayName: "appliedThread",
      pluralDisplayName: "appliedThread",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "threadId",
});

export const linkDraftReferencesRule = defineLink({
  apiName: "draftReferencesRule",
  one: {
    object: objMailDraft,
    metadata: {
      apiName: "applicableRules",
      displayName: "applicableRules",
      pluralDisplayName: "applicableRules",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objMailRouteRule,
    metadata: {
      apiName: "referencingDraft",
      displayName: "referencingDraft",
      pluralDisplayName: "referencingDraft",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "draftId",
});

export const linkToRepositoryAnchor = defineLink({
  apiName: "otegamiMailOntologyToRepositoryAnchor",
  one: {
    object: extRepositoryAnchor as unknown as ObjectType,
    metadata: {
      apiName: "otegamiMailOntologyGovernedRecords",
      displayName: "otegamiMailOntologyGovernedRecords",
      pluralDisplayName: "otegamiMailOntologyGovernedRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objMailRouteRule,
    metadata: {
      apiName: "repositoryAnchor",
      displayName: "repositoryAnchor",
      pluralDisplayName: "repositoryAnchor",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "repositoryAnchorId",
});

export const linkToCanonicalParent = defineLink({
  apiName: "otegamiMailOntologyToCanonicalParent",
  one: {
    object: extCanonicalParent as unknown as ObjectType,
    metadata: {
      apiName: "otegamiMailOntologyDomainItems",
      displayName: "otegamiMailOntologyDomainItems",
      pluralDisplayName: "otegamiMailOntologyDomainItems",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objMailRouteRule,
    metadata: {
      apiName: "canonicalDomain",
      displayName: "canonicalDomain",
      pluralDisplayName: "canonicalDomain",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "canonicalTargetId",
});

export const actionCreateMailRouteRule = defineCreateObjectAction({
  objectType: objMailRouteRule,
  apiName: "create-mail-route-rule",
  displayName: "Create Mail Route Rule",
  description: "Creates a new mail route admission rule with NSID prefix and decision configuration. The failClosed parameter says whether the rule is fail-closed.",
  status: "active",
  parameterConfiguration: {
    ruleId: reqStr(),
    nsidPrefix: reqStr(),
    routeDecision: reqStr(),
    failClosed: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionArchiveMailThread = defineCreateObjectAction({
  objectType: objMailThread,
  apiName: "archive-mail-thread",
  displayName: "Archive Mail Thread",
  description: "Transitions a mail thread to archived status, preventing further message delivery.",
  status: "active",
  parameterConfiguration: {
    threadId: reqStr(),
    subject: reqStr(),
    status: reqStr(),
    messageCount: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRecordOtehonVerificationRun = defineCreateObjectAction({
  objectType: objOtehonVerificationRun,
  apiName: "record-otehon-verification-run",
  displayName: "Record Otehon Verification Run",
  description: "Logs a completed otehon verification run with status, duration, and check count.",
  status: "active",
  parameterConfiguration: {
    runId: reqStr(),
    operationStatus: reqStr(),
    durationSeconds: reqDbl(),
    checksExecuted: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionCreateMailDraft = defineCreateObjectAction({
  objectType: objMailDraft,
  apiName: "create-mail-draft",
  displayName: "Create Mail Draft",
  description: "Initiates a new draft message with recipient address and body content.",
  status: "active",
  parameterConfiguration: {
    draftId: reqStr(),
    recipientAddress: reqStr(),
    bodyPreview: reqStr(),
    hasAttachment: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionUpdateMailDraft = defineModifyObjectAction({
  objectType: objMailDraft,
  apiName: "update-mail-draft",
  displayName: "Update Mail Draft",
  description: "Changes the recipient address and body of a draft stored on this device. Nothing is sent.",
  status: "active",
  excludedProperties: ["hasAttachment", "threadId", "repositoryAnchorId", "canonicalTargetId", "ontologyVerificationState", "createdAt"],
  parameterConfiguration: {
    recipientAddress: reqStr(),
    bodyPreview: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    updatedAt: reqTs(),
  },
});

export const actionDeleteMailDraft = defineDeleteObjectAction({
  objectType: objMailDraft,
  apiName: "delete-mail-draft",
  displayName: "Delete Mail Draft",
  description: "Deletes a draft stored on this device.",
  status: "active",
});

export const actionBindRouteRuleToComponent = defineCreateObjectAction({
  objectType: objMailBinding,
  apiName: "bind-route-rule-to-component",
  displayName: "Bind Route Rule to Component",
  description: "Establishes a binding between a mail route rule and a WASM mailer component.",
  status: "active",
  parameterConfiguration: {
    bindingId: reqStr(),
    componentName: reqStr(),
    wasmModulePath: reqStr(),
    isActive: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionCreateMailLabel = defineCreateObjectAction({
  objectType: objMailLabel,
  apiName: "create-mail-label",
  displayName: "Create Mail Label",
  description: "Creates a new user-defined label for categorising mail threads.",
  status: "active",
  parameterConfiguration: {
    labelId: reqStr(),
    labelName: reqStr(),
    colorHex: reqStr(),
    isSystemLabel: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
