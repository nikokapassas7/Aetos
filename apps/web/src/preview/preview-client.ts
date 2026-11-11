/**
 * Development-only stand-in for ConvexReactClient. It forwards every call to
 * the local preview backend (tools/preview), which runs the real Convex
 * functions in memory on synthetic data. Used only when
 * NEXT_PUBLIC_AETOS_PREVIEW_URL is set in a development build.
 */
import { getFunctionName, type FunctionReference } from "convex/server";
import { convexToJson, jsonToConvex, type Value } from "convex/values";

type Entry = { value?: unknown; error?: Error; loading?: Promise<void> };

export const PREVIEW_SUBJECT_KEY = "aetos-preview-subject";

export function previewSubject() {
  try {
    return window.localStorage.getItem(PREVIEW_SUBJECT_KEY) ?? "preview-owner";
  } catch {
    return "preview-owner";
  }
}

export class PreviewConvexClient {
  private cache = new Map<string, Entry>();
  private listeners = new Map<string, Set<() => void>>();
  private calls = new Map<string, { name: string; args: unknown }>();

  constructor(private url: string) {}

  private async call(
    kind: "query" | "mutation" | "action",
    name: string,
    args: unknown,
  ) {
    const response = await fetch(this.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind,
        name,
        args: convexToJson((args ?? {}) as Value),
        subject: previewSubject(),
      }),
    });
    const body = (await response.json()) as {
      ok: boolean;
      value?: unknown;
      error?: string;
    };
    if (!body.ok) throw new Error(body.error ?? "Preview backend error");
    return jsonToConvex(body.value as never);
  }

  private load(key: string) {
    const target = this.calls.get(key);
    if (!target) return;
    const entry = this.cache.get(key) ?? {};
    entry.loading = this.call("query", target.name, target.args).then(
      (value) => {
        this.cache.set(key, { value });
        this.notify(key);
      },
      (error: Error) => {
        this.cache.set(key, { error });
        this.notify(key);
      },
    );
    this.cache.set(key, entry);
  }

  private notify(key: string) {
    for (const listener of this.listeners.get(key) ?? []) listener();
  }

  private refreshAll() {
    for (const key of this.listeners.keys()) this.load(key);
  }

  watchQuery(query: FunctionReference<"query">, args?: unknown) {
    const name = getFunctionName(query);
    const key = `${name}:${JSON.stringify(convexToJson((args ?? {}) as Value))}`;
    this.calls.set(key, { name, args: args ?? {} });
    return {
      onUpdate: (callback: () => void) => {
        const set = this.listeners.get(key) ?? new Set();
        set.add(callback);
        this.listeners.set(key, set);
        if (!this.cache.has(key)) this.load(key);
        return () => {
          set.delete(callback);
          if (set.size === 0) this.listeners.delete(key);
        };
      },
      localQueryResult: () => {
        const entry = this.cache.get(key);
        if (entry?.error) throw entry.error;
        return entry?.value;
      },
      localQueryLogs: () => undefined,
      journal: () => undefined,
    };
  }

  async query(query: FunctionReference<"query">, args?: unknown) {
    return this.call("query", getFunctionName(query), args);
  }

  async mutation(mutation: FunctionReference<"mutation">, args?: unknown) {
    const value = await this.call("mutation", getFunctionName(mutation), args);
    this.refreshAll();
    return value;
  }

  async action(action: FunctionReference<"action">, args?: unknown) {
    const value = await this.call("action", getFunctionName(action), args);
    this.refreshAll();
    return value;
  }

  setAuth(_fetchToken: unknown, onChange?: (isAuthenticated: boolean) => void) {
    onChange?.(true);
  }

  clearAuth() {}

  connectionState() {
    return {
      hasInflightRequests: false,
      isWebSocketConnected: true,
      timeOfOldestInflightRequest: null,
      hasEverConnected: true,
      connectionCount: 1,
      connectionRetries: 0,
      inflightMutations: 0,
      inflightActions: 0,
    };
  }

  subscribeToConnectionState() {
    return () => {};
  }

  async close() {}
}
