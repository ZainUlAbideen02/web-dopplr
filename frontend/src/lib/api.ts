export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("dopplr_token");
}

export function clearSession() {
  if (typeof window !== "undefined") localStorage.removeItem("dopplr_token");
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<{ ok: true; data: T } | { ok: false; status: number; detail: string }> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  try {
    const response = await fetch(`${API_URL}${path}`, { ...options, headers, cache: "no-store" });
    if (response.status === 401) {
      clearSession();
    }
    if (!response.ok) {
      let detail = "The request failed.";
      try {
        const body = await response.json();
        detail = typeof body.detail === "string" ? body.detail : "Validation failed.";
      } catch {}
      return { ok: false, status: response.status, detail };
    }
    if (response.status === 204) return { ok: true, data: undefined as T };
    return { ok: true, data: await response.json() as T };
  } catch {
    return { ok: false, status: 0, detail: "The DOPPLR service is unavailable." };
  }
}
