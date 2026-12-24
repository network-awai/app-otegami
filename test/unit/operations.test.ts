import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  A2UI_BASIC_CATALOG_ID,
  A2UI_PROTOCOL_VERSION,
  APP,
  a2UiActionsSurface,
  a2UiFunctionResultSurface,
  a2UiMappings,
  a2UiMessages,
  a2UiObjectsSurface,
  agUiActionRequest,
  agUiMappings,
  agUiStateSnapshot,
  applyOperation,
  call,
  catalog,
  objectCatalog,
  operations,
  protocolEvidence,
  screens,
} from "../../operations/otegami.mts";

const now = () => new Date("2026-12-20T03:00:00.000Z");

describe("Otegami app-local operations module", () => {
  it("keeps the app and ui:// screen identity aligned with the app body", () => {
    const tauri = JSON.parse(readFileSync(resolve(process.cwd(), "src-tauri/tauri.conf.json"), "utf8"));
    expect(APP.appId).toBe(tauri.identifier);
    expect(APP.appId).toBe("network.awai.otegami");
    expect(APP.resourceUri).toBe("ui://network.awai.otegami/app");
    expect(screens[0].id).toBe("app");
    expect(screens[0].sameAsAppBody).toBe(true);
    expect(protocolEvidence().screens).toEqual([{ id: "app", resourceUri: APP.resourceUri, sameAsAppBody: true }]);
  });

  it("derives every object and action from the checked-in ontology", () => {
    const ontology = JSON.parse(readFileSync(resolve(process.cwd(), "osdk/ontology.json"), "utf8"));
    const metadata = JSON.parse(readFileSync(resolve(process.cwd(), "osdk/ontology-metadata.json"), "utf8"));
    expect(catalog.objects).toEqual(["MailBinding", "MailDraft", "MailLabel", "MailRouteRule", "MailThread", "OtehonVerificationRun"]);
    expect(catalog.actions).toEqual(["archive-mail-thread", "bind-route-rule-to-component", "create-mail-draft", "create-mail-label", "create-mail-route-rule", "delete-mail-draft", "record-otehon-verification-run", "update-mail-draft"]);
    expect(catalog.functions).toEqual([]);
    for (const object of objectCatalog) {
      expect(ontology.ontology.objectTypes[object.apiName]).toBeTruthy();
      expect(object.primaryKey).toBe(metadata.objectTypes[object.apiName].objectType.primaryKey);
    }
    expect(Object.keys(ontology.ontology.actionTypes).sort()).toEqual([...catalog.actions].sort());
    expect(operations.filter((operation: any) => operation.sourceKind === "object")).toHaveLength(6);
    expect(operations.filter((operation: any) => operation.sourceKind === "action")).toHaveLength(8);
    expect(operations.filter((operation: any) => operation.visibility?.includes("app"))).toHaveLength(2);
  });

  it("implements AG-UI STATE_SNAPSHOT and ACTION_REQUEST mappings", () => {
    expect(agUiMappings).toHaveLength(14);
    expect(agUiMappings.filter((mapping: any) => mapping.eventName === "STATE_SNAPSHOT")).toHaveLength(6);
    expect(agUiMappings.filter((mapping: any) => mapping.eventName === "ACTION_REQUEST")).toHaveLength(8);
    expect(agUiMappings.every((mapping: any) => mapping.mappingStatus === "implemented")).toBe(true);
    const snapshot = agUiStateSnapshot({ MailThread: [] }, { threadId: "t1", runId: "r1", now });
    expect(snapshot).toMatchObject({ type: "STATE_SNAPSHOT", name: "STATE_SNAPSHOT", threadId: "t1", runId: "r1", timestamp: "2026-12-20T03:00:00.000Z" });
    const action = agUiActionRequest("create_mail_draft", { draftId: "d1", recipientAddress: "a@example.com", bodyPreview: "hello" }, { threadId: "t1", runId: "r2", now });
    expect(action).toMatchObject({ type: "ACTION_REQUEST", name: "ACTION_REQUEST", action: { name: "create_mail_draft" } });
  });

  it("implements A2UI List and Button surfaces", () => {
    expect(A2UI_PROTOCOL_VERSION).toBe("1.0");
    expect(A2UI_BASIC_CATALOG_ID).toBe("https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json");
    expect(a2UiMappings.filter((mapping: any) => mapping.componentType === "List")).toHaveLength(6);
    expect(a2UiMappings.filter((mapping: any) => mapping.componentType === "Button")).toHaveLength(8);
    expect(a2UiMappings.every((mapping: any) => mapping.mappingStatus === "implemented")).toBe(true);
    const list = a2UiObjectsSurface("MailThread", [{ threadId: "thread-1", subject: "Hello" }]);
    expect(list.surfaceId).toBe("otegami-mail-thread");
    expect(list.catalogId).toBe(A2UI_BASIC_CATALOG_ID);
    expect(list.components[0].component).toMatchObject({ component: "List" });
    const actions = a2UiActionsSurface();
    expect(actions.components.filter((component: any) => component.component.component === "Button")).toHaveLength(8);
    expect(actions.dataModel.actions).toMatchObject({ create_mail_draft: { consentRequired: true } });
    const text = a2UiFunctionResultSurface([{ ok: true }]);
    expect(text.components[0].component).toMatchObject({ component: "Text" });
    const messages = a2UiMessages(list);
    expect(messages.map((message: any) => Object.keys(message).filter((key) => key !== "version"))).toEqual([["createSurface"], ["updateComponents"], ["updateDataModel"]]);
  });

  it("serves object reads and consent-gated writes through the app runtime", () => {
    const read = call("list_mail_thread", {});
    expect(read.structured).toMatchObject({ objectType: "MailThread", count: 0 });
    const denied = applyOperation("create_mail_draft", { draftId: "d1", recipientAddress: "a@example.com", bodyPreview: "hello", hasAttachment: false });
    expect(denied).toEqual({ ok: false, code: "consent-required" });
    const created = applyOperation("create_mail_draft", { draftId: "d1", recipientAddress: "a@example.com", bodyPreview: "hello", hasAttachment: false }, { consent: true });
    expect(created.ok).toBe(true);
    expect((call("list_mail_draft", {}) as any).structured.count).toBe(1);
    const state = call("get_state", {}).structured as any;
    expect(state.schema).toBe("awai.shell.host.v1");
    expect(state.data.objects.MailDraft).toHaveLength(1);

    const text = { recipientAddress: "b@example.com", bodyPreview: "changed" };
    expect(applyOperation("update_mail_draft", { objectToModifyParameter: "none", ...text }, { consent: true })).toMatchObject({ ok: false });
    expect(applyOperation("update_mail_draft", { objectToModifyParameter: "d1", ...text }, { consent: true })).toMatchObject({ ok: true });
    // The screen hands its state back as get_state gave it; the draft must still be found by its id.
    call("put_state", { expectedRevision: 0, data: (call("get_state", {}).structured as any).data });
    expect(() => call("put_state", { expectedRevision: 0, data: { schema: "other", objects: {} } })).toThrow("state-invalid");
    const [draft] = (call("list_mail_draft", {}) as any).structured.items;
    expect(draft).toMatchObject({ draftId: "d1", ...text });
    expect(draft).not.toHaveProperty("objectToModifyParameter");
    expect(applyOperation("delete_mail_draft", { objectToDeleteParameter: "d1" }, { consent: true })).toMatchObject({ ok: true });
    expect((call("list_mail_draft", {}) as any).structured.count).toBe(0);
  });

  it("emits bridge evidence with MCP tools and both protocol mapping families", () => {
    const evidence = protocolEvidence();
    expect(evidence.packageId).toBe("network.awai.otegami");
    expect(evidence.operationsModule).toBe("operations/otegami.mts");
    expect(evidence.mcpTools).toHaveLength(14);
    expect(evidence.mcpTools.filter((tool: any) => tool.readOnly)).toHaveLength(6);
    expect(evidence.mcpTools.filter((tool: any) => tool.consentRequired)).toHaveLength(8);
    expect(evidence.agUiMappings).toHaveLength(14);
    expect(evidence.a2UiMappings).toHaveLength(14);
    expect(JSON.stringify(evidence)).not.toMatch(/password|token|secret/i);
  });
});
