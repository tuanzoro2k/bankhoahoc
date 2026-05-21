/**
 * Browser-side API client. Sends cookies, auto-refreshes once on 401.
 * For RSC / route handlers (server-side) use `serverFetch` instead — cookies
 * must be forwarded manually since this module assumes browser fetch semantics.
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";

class ApiError extends Error {
  constructor(
    public status: number,
    public payload: unknown,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  /** internal: prevent infinite refresh loop */
  _retry?: boolean;
}

async function rawFetch(path: string, opts: RequestOptions = {}): Promise<Response> {
  const { body, headers, _retry, ...rest } = opts;
  const init: RequestInit = {
    ...rest,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(headers ?? {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  };
  return fetch(`${BASE_URL}${path}`, init);
}

let refreshing: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const res = await rawFetch("/auth/refresh", { method: "POST" });
      return res.ok;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

export async function apiFetch<T = unknown>(
  path: string,
  opts: RequestOptions = {},
): Promise<T> {
  let res = await rawFetch(path, opts);

  if (res.status === 401 && !opts._retry && !path.startsWith("/auth/")) {
    const ok = await tryRefresh();
    if (ok) {
      res = await rawFetch(path, { ...opts, _retry: true });
    }
  }

  const contentType = res.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  if (!res.ok) {
    const msg =
      (payload && typeof payload === "object" && "message" in payload
        ? String((payload as { message: unknown }).message)
        : null) ?? `Request failed: ${res.status}`;
    throw new ApiError(res.status, payload, msg);
  }
  return payload as T;
}

export { ApiError };

export const api = {
  get: <T>(path: string, opts?: RequestOptions) =>
    apiFetch<T>(path, { ...opts, method: "GET" }),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiFetch<T>(path, { ...opts, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    apiFetch<T>(path, { ...opts, method: "PATCH", body }),
  del: <T>(path: string, opts?: RequestOptions) =>
    apiFetch<T>(path, { ...opts, method: "DELETE" }),
};

/**
 * Upload file dạng multipart/form-data. Tự refresh access token 1 lần nếu 401.
 * Không tự gắn Content-Type (browser tự sinh boundary).
 */
export async function uploadFile<T = unknown>(
  path: string,
  file: File,
  field = "file",
): Promise<T> {
  const fd = new FormData();
  fd.append(field, file);

  const doFetch = (): Promise<Response> =>
    fetch(`${BASE_URL}${path}`, {
      method: "POST",
      credentials: "include",
      body: fd,
    });

  let res = await doFetch();
  if (res.status === 401) {
    const ok = await tryRefresh();
    if (ok) res = await doFetch();
  }

  const ctype = res.headers.get("content-type") ?? "";
  const payload = ctype.includes("application/json")
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);
  if (!res.ok) {
    const msg =
      (payload && typeof payload === "object" && "message" in payload
        ? String((payload as { message: unknown }).message)
        : null) ?? `Upload failed: ${res.status}`;
    throw new ApiError(res.status, payload, msg);
  }
  return payload as T;
}
