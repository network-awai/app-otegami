// Repository-management (repo-meta) ontology for network-awai/app-otegami.
// Kept out of the user ontology (ontology.mts) so that it only describes user mail data.
import { defineCreateObjectAction, defineObject } from "@osdk/maker";
import { EXECUTION_MODES, EXECUTION_PLANES, OPERATION_STATUSES } from "./constants.mts";

const str = () => ({ type: "string" as const });
const int = () => ({ type: "integer" as const });
const bool = () => ({ type: "boolean" as const });
const ts = () => ({ type: "timestamp" as const });

const oneOf = (values: readonly string[]) => ({
  type: "oneOf" as const,
  oneOf: values.map((value) => ({
    label: value,
    value: { type: "string" as const, string: value },
  })),
});

const requiredStr = () => ({ customParameterType: "string" as const, required: true });
const requiredInt = () => ({ customParameterType: "integer" as const, required: true });
const requiredBool = () => ({ customParameterType: "boolean" as const, required: true });
const requiredTs = () => ({ customParameterType: "timestamp" as const, required: true });
const requiredChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

export const otehonVerificationRun = defineObject({
  apiName: "OtehonVerificationRun",
  displayName: "Otehon Verification Run",
  pluralDisplayName: "Otehon Verification Runs",
  description:
    "Typed otehon/verify-local.mts execution record verifying pinned repository commits, clean worktrees, and all 7 CLJC mail verification suites. ruleId refers to the user-ontology MailRouteRule by value.",
  primaryKeyPropertyApiName: "runId",
  titlePropertyApiName: "executionPlane",
  properties: {
    runId: str(),
    ruleId: str(),
    executionPlane: str(),
    apexCommit: str(),
    kbbCommit: str(),
    kotobaCommitPrimary: str(),
    kotobaCommitSecondary: str(),
    suiteCount: int(),
    cleanWorktreesVerified: bool(),
    dryRunOnly: bool(),
    egressPermitted: bool(),
    dryRunVerified: bool(),
    executionMode: str(),
    validationDigest: str(),
    status: str(),
    verifiedAt: ts(),
  },
});

export const recordOtehonVerificationRun = defineCreateObjectAction({
  objectType: otehonVerificationRun,
  apiName: "record-otehon-verification-run",
  displayName: "Record Otehon Verification Run",
  description:
    "Record a typed otehon/verify-local.mts verification receipt with pinned commit hashes and 7 CLJC mail suites.",
  primaryKeyOption: "userInput",
  parameterConfiguration: {
    runId: requiredStr(),
    ruleId: requiredStr(),
    executionPlane: requiredChoice(EXECUTION_PLANES),
    apexCommit: requiredStr(),
    kbbCommit: requiredStr(),
    kotobaCommitPrimary: requiredStr(),
    kotobaCommitSecondary: requiredStr(),
    suiteCount: requiredInt(),
    cleanWorktreesVerified: requiredBool(),
    dryRunOnly: requiredBool(),
    egressPermitted: requiredBool(),
    dryRunVerified: requiredBool(),
    executionMode: requiredChoice(EXECUTION_MODES),
    validationDigest: requiredStr(),
    status: requiredChoice(OPERATION_STATUSES),
    verifiedAt: requiredTs(),
  },
});
