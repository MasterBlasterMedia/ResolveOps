export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors: string[] = [],
  ) {
    super(message);
  }
}
let csrf: { token: string; headerName: string } | undefined;
export const SESSION_EXPIRED = "resolveops:session-expired";
async function handleAuthenticationFailure(path: string, status: number) {
  if (path.startsWith("/auth/") && path !== "/auth/me") return;
  let expired = status === 401 || (path === "/auth/me" && status === 403);
  if (status === 403 && !expired) {
    const session = await fetch("/api/v1/auth/me", {
      credentials: "same-origin",
    }).catch(() => null);
    expired = session?.status === 401 || session?.status === 403;
  }
  if (expired) {
    csrf = undefined;
    window.dispatchEvent(new Event(SESSION_EXPIRED));
  }
}
export async function refreshCsrf() {
  const response = await fetch("/api/v1/auth/csrf", {
    credentials: "same-origin",
  });
  if (!response.ok)
    throw new ApiError(
      response.status,
      "Unable to initialize a secure session",
    );
  csrf = (await response.json()) as { token: string; headerName: string };
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = options.method ?? "GET";
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    if (!csrf) await refreshCsrf();
    headers.set(csrf!.headerName, csrf!.token);
  }
  const response = await fetch(`/api/v1${path}`, {
    ...options,
    credentials: "same-origin",
    headers,
  });
  if (!response.ok) {
    await handleAuthenticationFailure(path, response.status);
    const problem = (await response.json().catch(() => ({}))) as {
      detail?: string;
      title?: string;
      errors?: string[];
    };
    throw new ApiError(
      response.status,
      problem.detail ?? problem.title ?? "The request could not be completed",
      problem.errors,
    );
  }
  if (response.status === 204 || response.headers.get("content-length") === "0")
    return undefined as T;
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}
export const send = <T>(path: string, method: string, body?: unknown) =>
  api<T>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
export async function download(path: string, filename: string) {
  const response = await fetch(`/api/v1${path}`);
  if (!response.ok) {
    await handleAuthenticationFailure(path, response.status);
    throw new ApiError(response.status, "Export failed");
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
