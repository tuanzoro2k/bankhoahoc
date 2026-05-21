/**
 * Server-side fetch helpers for RSC. Resolves the right backend URL whether we
 * are inside Docker (frontend container → http://backend:3001/api) or on a
 * dev machine (http://localhost/api through nginx).
 *
 * Order of precedence:
 *   1. BACKEND_INTERNAL_URL (explicit override for SSR)
 *   2. NEXT_PUBLIC_API_URL (matches browser if no internal route exists)
 *   3. http://backend:3001/api (Docker default)
 */

import { cookies } from "next/headers";

const INTERNAL_URL =
  process.env.BACKEND_INTERNAL_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://backend:3001/api";

export async function serverFetch<T = unknown>(
  path: string,
  opts: RequestInit & { forwardCookies?: boolean } = {},
): Promise<T> {
  const { forwardCookies, headers, ...rest } = opts;
  const finalHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...((headers as Record<string, string>) ?? {}),
  };

  if (forwardCookies) {
    const c = await cookies();
    const cookieHeader = c
      .getAll()
      .map((x) => `${x.name}=${x.value}`)
      .join("; ");
    if (cookieHeader) finalHeaders.cookie = cookieHeader;
  }

  const res = await fetch(`${INTERNAL_URL}${path}`, {
    ...rest,
    headers: finalHeaders,
    cache: rest.cache ?? "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`serverFetch ${path} failed: ${res.status} ${text}`);
  }
  return res.json() as Promise<T>;
}
