import { useEffect, useState } from "react";

const API_BASE = `${import.meta.env.VITE_API_URL.replace(/\/+$/, "")}/api/v1`;

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`The API responded with status ${status}.`);
  }
}

export function apiPost(path: string, body: unknown): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
}

async function apiGet(path: string): Promise<unknown> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new ApiError(response.status);
  return await response.json();
}

// Responses are kept until the page is reloaded, so moving between pages does not repeat requests.
const responses = new Map<string, unknown>();
const pending = new Map<string, Promise<unknown>>();

function load(path: string): Promise<unknown> {
  const existing = pending.get(path);
  if (existing) return existing;

  const request = apiGet(path)
    .then((body) => {
      responses.set(path, body);
      return body;
    })
    .finally(() => pending.delete(path));
  pending.set(path, request);
  return request;
}

export type ApiState<T> =
  | { status: "loading"; body?: undefined; notFound?: undefined }
  | { status: "ready"; body: T; notFound?: undefined }
  | { status: "error"; body?: undefined; notFound: boolean };

export function useApi<T>(path: string): ApiState<T> {
  const [failure, setFailure] = useState<{ path: string; notFound: boolean } | null>(null);
  const [, setLoadedPath] = useState("");

  useEffect(() => {
    if (responses.has(path)) return;
    let active = true;
    setFailure(null);
    load(path)
      .then(() => { if (active) setLoadedPath(path); })
      .catch((error: unknown) => {
        if (active) setFailure({ path, notFound: error instanceof ApiError && error.status === 404 });
      });
    return () => { active = false; };
  }, [path]);

  if (responses.has(path)) return { status: "ready", body: responses.get(path) as T };
  if (failure?.path === path) return { status: "error", notFound: failure.notFound };
  return { status: "loading" };
}
