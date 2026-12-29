/**
 * Strict, browser- and Node-24-compatible EDN parser and serializer.
 *
 * Byte-compatible with cloud-itonami/app-itonami-mail-relay PR #30
 * (inbound-worker/src/edn.ts), including quoting non-keyword string map keys
 * in toEdn() so generated EDN maps remain valid Clojure EDN.
 */

export class Kw {
  readonly name: string;

  constructor(name: string) {
    this.name = name;
  }

  toString(): string {
    return `:${this.name}`;
  }
}

export function kw(name: string): Kw {
  return new Kw(name.startsWith(":") ? name.slice(1) : name);
}

export function kwOf(value: unknown): string | null {
  if (value instanceof Kw) return value.name;
  if (typeof value === "string" && value.startsWith(":")) return value.slice(1);
  if (typeof value === "string") return value;
  return null;
}

export type EdnMap = Record<string, unknown>;

const DOUBLE_QUOTE = '"';
const BACKSLASH = "\\";
const NEWLINE = "\n";
const RETURN = "\r";
const TAB = "\t";

class EdnParser {
  private readonly text: string;
  private pos = 0;

  constructor(text: string) {
    this.text = text;
  }

  parse(): unknown {
    this.skipSpace();
    const value = this.readValue();
    this.skipSpace();
    if (this.pos < this.text.length) {
      throw new Error(`Trailing EDN input at position ${this.pos}`);
    }
    return value;
  }

  private peek(): string | undefined {
    return this.text[this.pos];
  }

  private expect(ch: string): void {
    if (this.text[this.pos] !== ch) {
      throw new Error(`Expected "${ch}" at position ${this.pos}`);
    }
    this.pos++;
  }

  private skipSpace(): void {
    while (this.pos < this.text.length) {
      const ch = this.text[this.pos];
      if (ch === " " || ch === TAB || ch === NEWLINE || ch === RETURN || ch === ",") {
        this.pos++;
        continue;
      }
      if (ch === ";") {
        while (this.pos < this.text.length && this.text[this.pos] !== NEWLINE) {
          this.pos++;
        }
        continue;
      }
      break;
    }
  }

  private readValue(): unknown {
    this.skipSpace();
    const ch = this.peek();
    if (ch === undefined) throw new Error("Unexpected end of EDN input");
    if (ch === "{") return this.readMap();
    if (ch === "[") return this.readVector();
    if (ch === "#" && this.text[this.pos + 1] === "{") return this.readSet();
    if (ch === DOUBLE_QUOTE) return this.readString();
    if (ch === ":") return this.readKeyword();
    return this.readAtom();
  }

  private readMap(): EdnMap {
    this.expect("{");
    const out: EdnMap = {};
    for (;;) {
      this.skipSpace();
      if (this.peek() === "}") {
        this.pos++;
        return out;
      }
      const key = this.readValue();
      if (typeof key !== "string") {
        throw new Error("EDN map key must be keyword or string");
      }
      out[key] = this.readValue();
    }
  }

  private readVector(): unknown[] {
    this.expect("[");
    const out: unknown[] = [];
    for (;;) {
      this.skipSpace();
      if (this.peek() === "]") {
        this.pos++;
        return out;
      }
      out.push(this.readValue());
    }
  }

  private readSet(): Set<unknown> {
    this.pos += 2;
    const out = new Set<unknown>();
    for (;;) {
      this.skipSpace();
      if (this.peek() === "}") {
        this.pos++;
        return out;
      }
      out.add(this.readValue());
    }
  }

  private readString(): string {
    this.expect(DOUBLE_QUOTE);
    let out = "";
    for (;;) {
      if (this.pos >= this.text.length) throw new Error("Unterminated EDN string");
      const ch = this.text[this.pos++];
      if (ch === DOUBLE_QUOTE) return out;
      if (ch !== BACKSLASH) {
        out += ch;
        continue;
      }
      const esc = this.text[this.pos++];
      if (esc === DOUBLE_QUOTE) out += DOUBLE_QUOTE;
      else if (esc === BACKSLASH) out += BACKSLASH;
      else if (esc === "n") out += NEWLINE;
      else if (esc === "r") out += RETURN;
      else if (esc === "t") out += TAB;
      else if (esc === "b") out += "\b";
      else if (esc === "f") out += "\f";
      else if (esc === "u") {
        const hex = this.text.slice(this.pos, this.pos + 4);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new Error("Invalid EDN unicode escape");
        out += String.fromCharCode(Number.parseInt(hex, 16));
        this.pos += 4;
      } else {
        throw new Error("Invalid EDN string escape");
      }
    }
  }

  private readToken(): string {
    const start = this.pos;
    while (this.pos < this.text.length) {
      const ch = this.text[this.pos];
      if (
        ch === " " ||
        ch === TAB ||
        ch === NEWLINE ||
        ch === RETURN ||
        ch === "," ||
        ch === "[" ||
        ch === "]" ||
        ch === "{" ||
        ch === "}" ||
        ch === "(" ||
        ch === ")" ||
        ch === DOUBLE_QUOTE ||
        ch === ";"
      ) {
        break;
      }
      this.pos++;
    }
    if (this.pos === start) throw new Error(`Empty EDN token at position ${this.pos}`);
    return this.text.slice(start, this.pos);
  }

  private readKeyword(): string {
    const token = this.readToken();
    if (token.length < 2) throw new Error("Empty EDN keyword");
    return token;
  }

  private readAtom(): unknown {
    const token = this.readToken();
    if (token === "nil") return null;
    if (token === "true") return true;
    if (token === "false") return false;
    if (/^-?(0|[1-9][0-9]*)$/.test(token)) {
      const n = Number(token);
      if (!Number.isSafeInteger(n)) throw new Error("EDN integer out of safe range");
      return n;
    }
    if (/^-?[0-9]+[.][0-9]+([eE][-+]?[0-9]+)?$/.test(token)) {
      return Number(token);
    }
    return token;
  }
}

export function parseEdn(text: string): unknown {
  if (typeof text !== "string" || text.trim() === "") {
    throw new Error("Empty EDN input");
  }
  return new EdnParser(text).parse();
}

function escapeEdnString(s: string): string {
  let out = DOUBLE_QUOTE;
  for (const ch of s) {
    if (ch === DOUBLE_QUOTE) out += BACKSLASH + DOUBLE_QUOTE;
    else if (ch === BACKSLASH) out += BACKSLASH + BACKSLASH;
    else if (ch === NEWLINE) out += `${BACKSLASH}n`;
    else if (ch === RETURN) out += `${BACKSLASH}r`;
    else if (ch === TAB) out += `${BACKSLASH}t`;
    else out += ch;
  }
  return out + DOUBLE_QUOTE;
}

const KEYWORD_KEY_RE = /^:[A-Za-z0-9*+!_?.'/-]+$/;

export function toEdn(value: unknown): string {
  if (value instanceof Kw) return `:${value.name}`;
  if (value === null || value === undefined) return "nil";
  if (typeof value === "string") return escapeEdnString(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Non-finite EDN number");
    return String(value);
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  if (value instanceof Set) return `#{${[...value].map(toEdn).join(" ")}}`;
  if (Array.isArray(value)) return `[${value.map(toEdn).join(" ")}]`;
  if (typeof value === "object") {
    const parts: string[] = [];
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const renderedKey = KEYWORD_KEY_RE.test(k) ? k : escapeEdnString(k);
      parts.push(`${renderedKey} ${toEdn(v)}`);
    }
    return `{${parts.join(" ")}}`;
  }
  throw new Error("Unsupported EDN value");
}

export function asMap(value: unknown): EdnMap | null {
  if (value !== null && typeof value === "object" && !Array.isArray(value) && !(value instanceof Set)) {
    return value as EdnMap;
  }
  return null;
}
