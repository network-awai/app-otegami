import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActionValidationError } from "@osdk/client";
import type { AwaiShell, OpenTarget } from "../osdk/awaiShell.ts";
import { openFailureText } from "../osdk/awaiShell.ts";
import type { ContentStore } from "../osdk/contentStore.ts";

export interface Services {
  readonly content: ContentStore;
  readonly shell: AwaiShell;
  /** Host-side synthetic sample (example.com only); not part of the user data path. */
  readonly seedSample: () => void;
  readonly now: () => Date;
  readonly newId: (prefix: string) => string;
}

const ServicesContext = createContext<Services | null>(null);

export function useServices(): Services {
  const s = useContext(ServicesContext);
  if (!s) throw new Error("Services missing");
  return s;
}

type Notice = { id: number; text: string; tone: "info" | "error" };
const NoticeContext = createContext<(text: string, tone?: Notice["tone"]) => void>(() => {});

export function useNotify() {
  return useContext(NoticeContext);
}

export function ServicesProvider({ services, children }: { services: Services; children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const seq = useRef(0);
  const notify = useCallback((text: string, tone: Notice["tone"] = "info") => setNotice({ id: ++seq.current, text, tone }), []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice((n) => (n?.id === notice.id ? null : n)), 6000);
    return () => clearTimeout(t);
  }, [notice]);
  return (
    <ServicesContext.Provider value={services}>
      <NoticeContext.Provider value={notify}>
        {children}
        <div className="o-toast" role={notice?.tone === "error" ? "alert" : "status"} aria-live="polite" data-tone={notice?.tone}>
          {notice?.text}
        </div>
      </NoticeContext.Provider>
    </ServicesContext.Provider>
  );
}

/** Japanese text for an OSDK action failure (validation messages come from the on-device runtime). */
export function errorText(err: unknown): string {
  if (err instanceof ActionValidationError) {
    const msgs = (err.validation?.submissionCriteria ?? []).map((c) => c.configuredFailureMessage).filter(Boolean);
    if (msgs.length) return msgs.join(" ");
  }
  const v = (err as { validation?: { submissionCriteria?: Array<{ configuredFailureMessage?: string }> } })?.validation;
  if (v?.submissionCriteria?.length) return v.submissionCriteria.map((c) => c.configuredFailureMessage).join(" ");
  return "うまくいきませんでした。もう一度お試しください。";
}

/** Runs an OSDK action call and reports the outcome in everyday words. */
export function useRun() {
  const notify = useNotify();
  return useCallback(
    async (fn: () => Promise<unknown>, done?: string): Promise<boolean> => {
      try {
        await fn();
        if (done) notify(done);
        return true;
      } catch (err) {
        notify(errorText(err), "error");
        return false;
      }
    },
    [notify],
  );
}

export function useOpenApp() {
  const { shell } = useServices();
  const notify = useNotify();
  return useCallback(
    async (target: OpenTarget) => {
      const r = await shell.open(target);
      if (!r.ok) notify(openFailureText(target.app, r), "error");
      return r.ok;
    },
    [shell, notify],
  );
}

// ---------------------------------------------------------------------------
// Hash routes: the Android back button walks the WebView history.
// ---------------------------------------------------------------------------
export interface Route {
  readonly path: string[];
  readonly query: URLSearchParams;
}

function parse(hash: string): Route {
  const raw = hash.replace(/^#\/?/, "");
  const [p, q = ""] = raw.split("?");
  return { path: p.split("/").filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(q) };
}

export function useRoute(): Route {
  const [hash, setHash] = useState(() => globalThis.location?.hash ?? "");
  useEffect(() => {
    const on = () => setHash(location.hash);
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return useMemo(() => parse(hash), [hash]);
}

export function href(...parts: Array<string | undefined>): string {
  return `#/${parts.filter((p): p is string => Boolean(p)).map(encodeURIComponent).join("/")}`;
}

export function go(to: string, replace = false) {
  if (replace) history.replaceState(null, "", to);
  else location.hash = to.slice(1);
  if (replace) dispatchEvent(new HashChangeEvent("hashchange"));
}

export function back(fallback: string) {
  if (history.length > 1) history.back();
  else go(fallback);
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
const dayFmt = new Intl.DateTimeFormat("ja-JP", { month: "numeric", day: "numeric" });
const timeFmt = new Intl.DateTimeFormat("ja-JP", { hour: "2-digit", minute: "2-digit" });
const fullFmt = new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" });

export function shortDate(iso: unknown, now: Date): string {
  if (typeof iso !== "string") return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toDateString() === now.toDateString() ? timeFmt.format(d) : dayFmt.format(d);
}

export function fullDate(iso: unknown): string {
  if (typeof iso !== "string") return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : fullFmt.format(d);
}

export function sizeText(bytes: unknown): string {
  const n = Number(bytes);
  if (!Number.isFinite(n)) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

export function parseAddresses(text: string): { ok: string[]; bad: string[] } {
  const parts = text.split(/[,、;\s]+/).map((s) => s.trim()).filter(Boolean);
  return { ok: parts.filter((p) => EMAIL_RE.test(p)), bad: parts.filter((p) => !EMAIL_RE.test(p)) };
}
