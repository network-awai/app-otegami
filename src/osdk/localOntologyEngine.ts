// On-device ontology runtime for the Otegami UI.
//
// The UI talks to this engine only through a real @osdk/client (and @osdk/react hooks on top of it).
// The engine answers the Foundry Ontology REST v2 subset that @osdk/client uses, entirely in-process:
// object types and metadata come from osdk/ontology-metadata.json, actions run through the repo's
// fail-closed oac-kit runtime (VALIDATE_ONLY ticket, then VALIDATE_AND_EXECUTE with the digest), and
// Functions run the repo's QUERY_IMPLS. Nothing leaves the device: there is no network fetch here.
import { createClient, type Client } from "@osdk/client";
import { createUserRuntime, type ObjectStores, type QueryImpl, type StoredRecord, type UserModel } from "../../osdk/oac-kit.mts";

export const LOCAL_ORIGIN = "https://ontology.awai.local";

type Json = Record<string, unknown>;

interface WhereNode {
  type: string;
  field?: string;
  value?: unknown;
  propertyIdentifier?: { type: string; propertyApiName?: string };
}

interface ObjectSetNode {
  type: string;
  objectType?: string;
  objectSet?: ObjectSetNode;
  objectSets?: ObjectSetNode[];
  where?: WhereNode;
  link?: string;
  reference?: string;
  objects?: string[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface EngineOptions {
  readonly model: UserModel;
  readonly queries: Readonly<Record<string, QueryImpl>>;
  readonly metadata: {
    ontology: { apiName: string; rid: string; displayName: string; description?: string };
    objectTypes: Record<string, unknown>;
    actionTypes: Record<string, unknown>;
    queryTypes: Record<string, unknown>;
  };
  /** Local storage key holding the object stores (Awai FS-backed WebView storage on device). */
  readonly storageKey: string;
  readonly storage?: StorageLike;
  /** Object types written by the host (not by user actions), e.g. a provisioned mailbox. */
  readonly hostObjectTypes?: readonly string[];
  readonly clock?: () => string;
  /** Maps oac-kit failure codes to everyday Japanese. */
  readonly explain?: (failure: string) => string;
}

export interface EngineAuditEntry {
  readonly method: string;
  readonly path: string;
  readonly mode?: string;
  readonly actionApiName?: string;
  readonly result?: "VALID" | "INVALID";
  /** Raw failure codes (kept on the device for diagnosis; never transmitted). */
  readonly failures?: readonly string[];
}

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), { status, headers: { "content-type": "application/json" } });
}

const notFound = (errorName = "NotFound") => json({ errorCode: "NOT_FOUND", errorName, parameters: {} }, 404);

function fieldOf(node: WhereNode): string | undefined {
  return node.field ?? node.propertyIdentifier?.propertyApiName;
}

function compare(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  const x = String(a);
  const y = String(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

export function matchesWhere(obj: Json, node?: WhereNode): boolean {
  if (!node) return true;
  const field = fieldOf(node);
  const val = field ? obj[field] : undefined;
  const terms = (v: unknown) => String(v ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  switch (node.type) {
    case "and":
      return (node.value as WhereNode[]).every((c) => matchesWhere(obj, c));
    case "or":
      return (node.value as WhereNode[]).some((c) => matchesWhere(obj, c));
    case "not":
      return !matchesWhere(obj, node.value as WhereNode);
    case "eq":
      return Array.isArray(val) ? val.includes(node.value) : val === node.value;
    case "in":
      return Array.isArray(node.value) && node.value.includes(val);
    case "isNull":
      return node.value ? val === undefined || val === null : val !== undefined && val !== null;
    case "gt":
      return val != null && compare(val, node.value) > 0;
    case "gte":
      return val != null && compare(val, node.value) >= 0;
    case "lt":
      return val != null && compare(val, node.value) < 0;
    case "lte":
      return val != null && compare(val, node.value) <= 0;
    case "startsWith":
      return typeof val === "string" && val.toLowerCase().startsWith(String(node.value).toLowerCase());
    case "containsAnyTerm":
      return terms(node.value).some((t) => String(val ?? "").toLowerCase().includes(t));
    case "containsAllTerms":
      return terms(node.value).every((t) => String(val ?? "").toLowerCase().includes(t));
    case "containsAllTermsInOrder":
      return String(val ?? "").toLowerCase().includes(String(node.value).toLowerCase());
    case "contains":
      return Array.isArray(val) && val.includes(node.value);
    default:
      // Unknown filter types fail closed: no match.
      return false;
  }
}

export class LocalOntologyEngine {
  readonly ontologyRid: string;
  readonly auditLog: EngineAuditEntry[] = [];
  readonly runtime: ReturnType<typeof createUserRuntime>;
  private readonly opts: EngineOptions;
  private readonly stores: ObjectStores;
  private readonly refs = new Map<string, { objectType: string; pks: string[] }>();
  private refSeq = 0;
  private readonly listeners = new Set<() => void>();

  constructor(opts: EngineOptions) {
    this.opts = opts;
    this.ontologyRid = opts.metadata.ontology.rid;
    this.stores = this.load();
    for (const t of opts.hostObjectTypes ?? []) this.stores[t] ??= {};
    this.runtime = createUserRuntime(opts.model, { stores: this.stores, clock: opts.clock });
  }

  private load(): ObjectStores {
    const raw = this.opts.storage?.getItem(this.opts.storageKey);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw) as { schema?: string; objects?: ObjectStores };
      if (parsed.schema !== "awai.ontology.local.v1" || typeof parsed.objects !== "object" || !parsed.objects) return {};
      return parsed.objects;
    } catch {
      // Unreadable bytes are never overwritten silently: keep them under a recovery key.
      this.opts.storage?.setItem(`${this.opts.storageKey}.unreadable`, raw);
      return {};
    }
  }

  private persist(): void {
    this.opts.storage?.setItem(this.opts.storageKey, JSON.stringify({ schema: "awai.ontology.local.v1", objects: this.stores }));
    for (const l of this.listeners) l();
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Host provisioning (mailbox, system labels, synthetic sample data). Never called with user content. */
  hostWrite(objectType: string, primaryKey: string, record: StoredRecord): void {
    this.stores[objectType] ??= {};
    this.stores[objectType][primaryKey] = record;
    this.persist();
  }

  /** Runs a user action through the same fail-closed path the OSDK client uses (for host seeding). */
  hostRun(actionApiName: string, params: Readonly<Record<string, unknown>>) {
    const result = this.runtime.run(actionApiName, params);
    if (result.ok) this.persist();
    return result;
  }

  list(objectType: string): StoredRecord[] {
    return Object.values(this.stores[objectType] ?? {});
  }

  private spec(objectType: string) {
    return this.opts.model.objects.find((o) => o.apiName === objectType);
  }

  private wire(objectType: string, record: StoredRecord): Json {
    const spec = this.spec(objectType);
    const pk = spec ? String(record[spec.primaryKey]) : "";
    const out: Json = {};
    for (const [k, v] of Object.entries(record)) if (v !== undefined && v !== null) out[k] = v;
    out.__apiName = objectType;
    out.__primaryKey = pk;
    out.__title = spec ? String(record[spec.title] ?? pk) : pk;
    out.__rid = `ri.awai.local.object.${objectType}.${pk}`;
    return out;
  }

  private base(objectType: string): Json[] {
    return Object.values(this.stores[objectType] ?? {}).map((r) => this.wire(objectType, r));
  }

  private searchAround(sources: Json[], linkName: string): Json[] {
    if (sources.length === 0) return [];
    const from = String(sources[0].__apiName);
    for (const link of this.opts.model.links) {
      if (link.one === from && link.oneToManyName === linkName) {
        const ids = new Set(sources.map((s) => s.__primaryKey));
        return this.base(link.many).filter((m) => ids.has(String(m[link.foreignKey])));
      }
      if (link.many === from && link.manyToOneName === linkName) {
        const ids = new Set(sources.map((s) => String(s[link.foreignKey])));
        return this.base(link.one).filter((o) => ids.has(String(o.__primaryKey)));
      }
    }
    return [];
  }

  private evaluate(node?: ObjectSetNode): Json[] {
    if (!node) return [];
    switch (node.type) {
      case "base":
        return this.base(node.objectType ?? "");
      case "filter":
        return this.evaluate(node.objectSet).filter((o) => matchesWhere(o, node.where));
      case "searchAround":
        return this.searchAround(this.evaluate(node.objectSet), node.link ?? "");
      case "reference": {
        const ref = this.refs.get(node.reference ?? "");
        if (!ref) return [];
        const byPk = new Map(this.base(ref.objectType).map((o) => [String(o.__primaryKey), o]));
        return ref.pks.map((pk) => byPk.get(pk)).filter((o): o is Json => Boolean(o));
      }
      case "static": {
        const wanted = new Set(node.objects ?? []);
        const out: Json[] = [];
        for (const t of Object.keys(this.stores)) for (const o of this.base(t)) if (wanted.has(String(o.__rid))) out.push(o);
        return out;
      }
      case "union": {
        const seen = new Map<string, Json>();
        for (const s of node.objectSets ?? []) for (const o of this.evaluate(s)) seen.set(String(o.__rid), o);
        return [...seen.values()];
      }
      case "intersect": {
        const lists = (node.objectSets ?? []).map((s) => this.evaluate(s));
        if (lists.length === 0) return [];
        // Keep the order of a Function result (reference) when one is present.
        const refIdx = (node.objectSets ?? []).findIndex((s) => s.type === "reference");
        const lead = refIdx >= 0 ? refIdx : 0;
        const others = lists.filter((_, i) => i !== lead).map((l) => new Set(l.map((o) => String(o.__rid))));
        return lists[lead].filter((o) => others.every((s) => s.has(String(o.__rid))));
      }
      case "subtract": {
        const [first = [], ...rest] = (node.objectSets ?? []).map((s) => this.evaluate(s));
        const drop = new Set(rest.flat().map((o) => String(o.__rid)));
        return first.filter((o) => !drop.has(String(o.__rid)));
      }
      default:
        return [];
    }
  }

  private explain(failures: readonly string[]): string[] {
    const f = this.opts.explain ?? ((x: string) => x);
    return [...new Set(failures.map(f))];
  }

  private applyAction(actionApiName: string, body: Json): Response {
    const params = { ...((body.parameters as Json | undefined) ?? {}) };
    for (const [k, v] of Object.entries(params)) if (v === null) delete params[k];
    // Maker modify/delete actions carry the target as objectToModifyParameter / objectToDeleteParameter;
    // the oac-kit runtime keys it by the object type's primary key.
    const action = this.opts.model.actions.find((a) => a.apiName === actionApiName);
    const target = action ? this.spec(action.objectType) : undefined;
    for (const key of ["objectToModifyParameter", "objectToDeleteParameter"]) {
      if (params[key] === undefined) continue;
      if (target) params[target.primaryKey] = params[key];
      delete params[key];
    }
    const options = (body.options as Json | undefined) ?? {};
    const mode = options.mode === "VALIDATE_ONLY" ? "VALIDATE_ONLY" : "VALIDATE_AND_EXECUTE";
    const result = mode === "VALIDATE_ONLY" ? this.runtime.apply(actionApiName, "VALIDATE_ONLY", params) : this.runtime.run(actionApiName, params);
    const validation = {
      result: result.ok ? "VALID" : "INVALID",
      submissionCriteria: this.explain(result.failures).map((m) => ({ configuredFailureMessage: m, result: "INVALID" })),
      parameters: {},
    };
    this.auditLog.push({ method: "POST", path: `actions/${actionApiName}/apply`, mode, actionApiName, result: validation.result as "VALID" | "INVALID", ...(result.ok ? {} : { failures: [...result.failures] }) });
    if (!result.ok || mode === "VALIDATE_ONLY") return json({ validation });
    this.persist();
    const edits = result.edits.map((e) => ({ type: e.type, objectType: e.objectType, primaryKey: e.primaryKey }));
    return json({
      validation,
      edits: {
        type: "edits",
        edits,
        addedObjectCount: edits.filter((e) => e.type === "addObject").length,
        modifiedObjectsCount: edits.filter((e) => e.type === "modifyObject").length,
        deletedObjectsCount: edits.filter((e) => e.type === "deleteObject").length,
        addedLinksCount: 0,
        deletedLinksCount: 0,
      },
    });
  }

  private executeQuery(apiName: string, body: Json): Response {
    const spec = this.opts.model.queries.find((q) => q.apiName === apiName);
    const impl = this.opts.queries[apiName];
    if (!spec || !impl) return notFound("QueryNotFound");
    const params = { ...((body.parameters as Json | undefined) ?? {}) };
    for (const [k, v] of Object.entries(params)) if (v === null) delete params[k];
    let value: unknown;
    try {
      for (const [name, p] of Object.entries(spec.parameters)) {
        if (p.required && params[name] === undefined) throw new Error(`MISSING_QUERY_PARAMETER: ${name}`);
      }
      value = impl(this.runtime.view, params);
    } catch (err) {
      return json({ errorCode: "INVALID_ARGUMENT", errorName: "QueryEncounteredUserFacingError", parameters: { message: String(err) } }, 400);
    }
    this.auditLog.push({ method: "POST", path: `queries/${apiName}/execute` });
    if (Array.isArray(value) && "objectSet" in spec.output) {
      const objectType = spec.output.objectSet;
      const pkName = this.spec(objectType)?.primaryKey ?? "";
      const reference = `awai-fn-${apiName}-${++this.refSeq}`;
      this.refs.set(reference, { objectType, pks: value.map((r) => String(r[pkName])) });
      if (this.refs.size > 256) this.refs.delete(this.refs.keys().next().value as string);
      return json({ value: reference });
    }
    return json({ value });
  }

  readonly fetch: typeof fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input), LOCAL_ORIGIN);
    const method = (input instanceof Request ? input.method : (init?.method ?? "GET")).toUpperCase();
    let raw = "";
    if (input instanceof Request) raw = await input.clone().text();
    else if (typeof init?.body === "string") raw = init.body;
    const body = (raw ? JSON.parse(raw) : {}) as Json;
    const path = url.pathname;
    const md = this.opts.metadata;

    if (path === "/api/v2/ontologies" && method === "GET") return json({ data: [md.ontology] });
    const prefixes = [`/api/v2/ontologies/${this.ontologyRid}`, `/api/v2/ontologies/${md.ontology.apiName}`];
    const prefix = prefixes.find((p) => path === p || path.startsWith(`${p}/`));
    if (!prefix) return notFound();
    const rest = path.slice(prefix.length);
    if (rest === "" && method === "GET") return json(md.ontology);

    let m: RegExpExecArray | null;
    if (method === "GET" && (m = /^\/objectTypes\/([^/]+)\/fullMetadata$/.exec(rest))) {
      const meta = md.objectTypes[decodeURIComponent(m[1])];
      return meta ? json(meta) : notFound("ObjectTypeNotFound");
    }
    if (method === "GET" && (m = /^\/objectTypes\/([^/]+)$/.exec(rest))) {
      const meta = md.objectTypes[decodeURIComponent(m[1])] as { objectType?: unknown } | undefined;
      return meta ? json(meta.objectType) : notFound("ObjectTypeNotFound");
    }
    if (method === "GET" && (m = /^\/actionTypes\/([^/]+)$/.exec(rest))) {
      const meta = md.actionTypes[decodeURIComponent(m[1])];
      return meta ? json(meta) : notFound("ActionTypeNotFound");
    }
    if (method === "GET" && (m = /^\/queryTypes\/([^/]+)(?:\/[^/]+)?$/.exec(rest))) {
      const meta = md.queryTypes[decodeURIComponent(m[1])];
      return meta ? json(meta) : notFound("QueryTypeNotFound");
    }
    if (method === "GET" && (m = /^\/objects\/([^/]+)\/([^/]+)\/links\/([^/]+)$/.exec(rest))) {
      const type = decodeURIComponent(m[1]);
      const src = this.base(type).filter((o) => o.__primaryKey === decodeURIComponent(m![2]));
      const data = this.searchAround(src, decodeURIComponent(m[3]));
      return json({ data, totalCount: String(data.length) });
    }
    if (method === "GET" && (m = /^\/objects\/([^/]+)\/([^/]+)$/.exec(rest))) {
      const type = decodeURIComponent(m[1]);
      const rec = this.stores[type]?.[decodeURIComponent(m[2])];
      return rec ? json(this.wire(type, rec)) : notFound("ObjectNotFound");
    }
    if (method === "POST" && rest === "/objectSets/loadObjects") {
      const all = this.evaluate(body.objectSet as ObjectSetNode);
      const fields = ((body.orderBy as { fields?: Array<{ field: string; direction?: string }> } | undefined)?.fields ?? []);
      const sorted = fields.length
        ? [...all].sort((a, b) => {
            for (const f of fields) {
              const c = a[f.field] == null ? 1 : b[f.field] == null ? -1 : compare(a[f.field], b[f.field]);
              if (c !== 0) return f.direction === "desc" ? -c : c;
            }
            return 0;
          })
        : all;
      const offset = Math.max(0, Number.parseInt(String(body.pageToken ?? "0"), 10) || 0);
      const size = typeof body.pageSize === "number" && body.pageSize > 0 ? body.pageSize : 1000;
      const data = sorted.slice(offset, offset + size);
      const next = offset + data.length;
      return json({ data, nextPageToken: next < sorted.length ? String(next) : undefined, totalCount: String(sorted.length) });
    }
    if (method === "POST" && rest === "/objectSets/aggregate") {
      const all = this.evaluate(body.objectSet as ObjectSetNode);
      return json({ data: [{ group: {}, metrics: [{ name: "count", value: all.length }] }], accuracy: "ACCURATE" });
    }
    if (method === "POST" && (m = /^\/actions\/([^/]+)\/apply$/.exec(rest))) return this.applyAction(decodeURIComponent(m[1]), body);
    if (method === "POST" && (m = /^\/queries\/([^/]+)\/execute$/.exec(rest))) return this.executeQuery(decodeURIComponent(m[1]), body);
    return notFound();
  };

  createOsdkClient(): Client {
    return createClient(LOCAL_ORIGIN, this.ontologyRid, async () => "awai-on-device", {}, this.fetch);
  }
}
