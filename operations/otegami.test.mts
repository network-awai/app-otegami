import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "..");
const descriptor = JSON.parse(readFileSync(resolve(root, "operations/descriptor.json"), "utf8"));
const ontology = JSON.parse(readFileSync(resolve(root, "osdk/ontology.json"), "utf8"));

test("Otegami descriptor is generated from the app ontology catalog", () => {
  assert.equal(descriptor.appId, "network.awai.otegami");
  assert.equal(descriptor.screen.id, "app");
  assert.equal(descriptor.screen.resourceUri, "ui://network.awai.otegami/app");
  assert.equal(descriptor.screen.sameAsAppBody, true);
  assert.equal(descriptor.operationsModule, "operations/otegami.mts");
  assert.equal(descriptor.bridgeRegistration.entry.appId, descriptor.appId);
  assert.equal(descriptor.bridgeRegistration.entry.prefix, "otegami");
  assert.deepEqual(descriptor.catalog.objects, ["MailBinding", "MailDraft", "MailLabel", "MailRouteRule", "MailThread", "OtehonVerificationRun"]);
  assert.deepEqual(descriptor.catalog.actions, ["archive-mail-thread", "bind-route-rule-to-component", "create-mail-draft", "create-mail-label", "create-mail-route-rule", "delete-mail-draft", "record-otehon-verification-run", "update-mail-draft"]);
  assert.deepEqual(descriptor.catalog.functions, []);
  assert.equal(descriptor.catalog.toolCount, 14);
  assert.equal(descriptor.operations.length, 14);
  assert.equal(descriptor.operations.filter((operation: any) => operation.readOnly).length, 6);
  assert.equal(descriptor.operations.filter((operation: any) => !operation.readOnly).length, 8);
  assert.equal(descriptor.screenTools.length, 2);
  assert.equal(descriptor.screenTools.filter((operation: any) => operation.visibility?.[0] === "app").length, 2);
});

test("every descriptor operation maps to an MCP tool, AG-UI event and A2UI component", () => {
  for (const operation of descriptor.operations) {
    const tool = descriptor.mcpTools.find((entry: any) => entry.operationId === operation.operationId);
    assert.ok(tool, `missing MCP tool for ${operation.name}`);
    assert.equal(tool.consentRequired, !operation.readOnly);
    assert.equal(tool.resourceUri, "ui://network.awai.otegami/app");
    const agUi = descriptor.agUiMappings.find((entry: any) => entry.operationId === operation.operationId);
    assert.ok(agUi, `missing AG-UI mapping for ${operation.name}`);
    assert.equal(agUi.eventName, operation.readOnly ? "STATE_SNAPSHOT" : "ACTION_REQUEST");
    const a2ui = descriptor.a2UiMappings.find((entry: any) => entry.operationId === operation.operationId);
    assert.ok(a2ui, `missing A2UI mapping for ${operation.name}`);
    assert.equal(a2ui.componentType, operation.readOnly ? "List" : "Button");
  }
  assert.ok(descriptor.agUiMappings.every((entry: any) => entry.mappingStatus === "implemented"));
  assert.ok(descriptor.a2UiMappings.every((entry: any) => entry.mappingStatus === "implemented"));
});

test("the operations module is the generated Itonami module shape and exposes the screen descriptor", () => {
  const source = readFileSync(resolve(root, "operations/otegami.mts"), "utf8");
  assert.match(source, /export const app = descriptor\.app/);
  assert.match(source, /export const screens = \[\{ \.\.\.descriptor\.screen, html: \(\) => buildScreen\("mcp"\) \}\]/);
  assert.match(source, /export const operations = Object\.freeze/);
  assert.match(source, /consent: \(_args: Json\) => consent\[operation\.name\]/);
  assert.match(source, /export function call\(/);
});

test("screen tools carry app-only visibility and consent-gated writes", () => {
  assert.deepEqual(descriptor.screenTools.map((operation: any) => operation.name), ["get_state", "put_state"]);
  assert.deepEqual(descriptor.screenTools.map((operation: any) => operation.visibility), [["app"], ["app"]]);
  assert.equal(descriptor.screenTools.find((operation: any) => operation.name === "put_state").destructive, true);
  assert.equal(descriptor.screenTools.find((operation: any) => operation.name === "put_state").readOnly, false);
});

test("the screen module embeds the real app body bundle and marks MCP mode", () => {
  const screen = readFileSync(resolve(root, "operations/screen.mts"), "utf8");
  const main = readFileSync(resolve(root, "src/main.tsx"), "utf8");
  assert.match(screen, /readFileSync\(resolve\(dist, name\)/);
  assert.match(screen, /read\("app\.js"\)/);
  assert.match(screen, /read\("style\.css"\)/);
  assert.match(screen, /otegami_get_state/);
  assert.match(screen, /otegami_put_state/);
  assert.match(screen, /__OTEGAMI_MCP__/);
  assert.match(main, /__OTEGAMI_MCP__/);
  const store = readFileSync(resolve(root, "src/awai-osdk/store.ts"), "utf8");
  assert.match(main, /storageKey: SNAPSHOT_KEY/);
  assert.match(store, /SNAPSHOT_KEY = "network\.awai\.otegami\.react\.v1"/);
});

test("the ontology source contains no orphan object or action outside the descriptor", () => {
  assert.deepEqual(Object.keys(ontology.ontology.objectTypes).filter((name) => descriptor.catalog.objects.includes(name)).sort(), [...descriptor.catalog.objects].sort());
  assert.deepEqual(Object.keys(ontology.ontology.actionTypes).sort(), [...descriptor.catalog.actions].sort());
});

test("the operations module loads, serves tools, screens and consent-gated writes through the foundation server", async () => {
  const foundation = resolve("/Users/junkawasaki/orca/workspaces/awai-os/connected1380-foundation/packages/itonami-mcp-app");
  const workspace = mkdtempSync(join(tmpdir(), "otegami-mcp-"));
  const appsRoot = join(workspace, "packages/itonami-mcp-app");
  mkdirSync(join(appsRoot, "test"), { recursive: true });
  writeFileSync(join(appsRoot, "apps.json"), JSON.stringify({ schema: "itonami.mcp-app.apps.v1", apps: [{ appId: "network.awai.otegami", prefix: "otegami", operations: "../../apps/otegami/operations/otegami.mts" }] }));
  mkdirSync(join(workspace, "apps/otegami/operations"), { recursive: true });
  const serverSource = readFileSync(join(foundation, "server.mts"), "utf8");
  writeFileSync(join(appsRoot, "server.mts"), serverSource);
  writeFileSync(join(appsRoot, "protocol-bridge.mts"), readFileSync(join(foundation, "protocol-bridge.mts"), "utf8"));
  for (const adapter of ["ag-ui-adapter.mts", "a2ui-adapter.mts"]) {
    writeFileSync(join(appsRoot, adapter), readFileSync(join(foundation, adapter), "utf8"));
  }
  const moduleSource = readFileSync(resolve(root, "operations/otegami.mts"), "utf8")
    .replace("../src/osdk/generatedEngine.ts", resolve(root, "src/osdk/generatedEngine.ts"))
    .replaceAll("./descriptor.json", resolve(root, "operations/descriptor.json"))
    .replaceAll("./catalog.json", resolve(root, "operations/catalog.json"))
    .replaceAll("./screen.mts", resolve(root, "operations/screen.mts"));
  writeFileSync(join(workspace, "apps/otegami/operations/otegami.mts"), moduleSource);
  const p = spawn(process.execPath, [join(appsRoot, "server.mts")], { stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, ITONAMI_ASK_TIMEOUT_MS: "300" } });
  const waiters = new Map<number, (message: any) => void>();
  const asked: any[] = [];
  createInterface({ input: p.stdout! }).on("line", (line) => {
    const message = JSON.parse(line);
    if (message.method === "elicitation/create") {
      asked.push(message.params);
      p.stdin!.write(JSON.stringify({ jsonrpc: "2.0", id: message.id, result: { action: "accept", content: { approve: true } } }) + "\n");
      return;
    }
    waiters.get(message.id)?.(message);
  });
  let nextId = 0;
  const rpc = (method: string, params: any = {}) => new Promise<any>((resolveRpc) => { const id = ++nextId; waiters.set(id, resolveRpc); p.stdin!.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n"); });
  try {
    await rpc("initialize", { protocolVersion: "2025-11-25", capabilities: { elicitation: {} }, clientInfo: { name: "test", version: "1" } });
    const tools = (await rpc("tools/list")).result.tools;
    assert.equal(tools.filter((tool: any) => tool.name.startsWith("otegami_")).length, 16);
    assert.equal(tools.find((tool: any) => tool.name === "otegami_get_state")._meta.ui.visibility[0], "app");
    assert.equal(tools.find((tool: any) => tool.name === "otegami_create_mail_draft")._meta.ui.resourceUri, "ui://network.awai.otegami/app");
    const resources = (await rpc("resources/list")).result.resources;
    assert.ok(resources.find((resource: any) => resource.uri === "ui://network.awai.otegami/app"));
    const read = await rpc("tools/call", { name: "otegami_list_mail_thread", arguments: {} });
    assert.equal(read.error, undefined, JSON.stringify(read.error));
    assert.equal(read.result.structuredContent.objectType, "MailThread");
    const denied = await rpc("tools/call", { name: "otegami_create_mail_draft", arguments: { draftId: "d1", recipientAddress: "a@example.com", bodyPreview: "hello", hasAttachment: false } });
    assert.equal(denied.result.isError, undefined);
    assert.ok(asked.length >= 1);
    assert.match(asked[0].message, /network\.awai\.otegami/);
    assert.equal((await rpc("tools/call", { name: "otegami_list_mail_draft", arguments: {} })).result.structuredContent.count, 1);
  } finally { p.kill(); }
});
