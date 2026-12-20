import { resolveApiUrl } from "@/config/env";
import { demoRequestHeaders } from "@/lib/demo-session";
import type {
  CollectionResponse,
  HateoasCollectionResponse,
  HateoasResponse,
  ResourceResponse,
} from "@/types/hateoas";
import type { ProblemDetails } from "@/types/hateoas";

export class ApiError extends Error {
  constructor(
    public status: number,
    public problem: ProblemDetails
  ) {
    super(problem.detail ?? problem.title);
    this.name = "ApiError";
  }
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

type FetchOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

async function parseProblem(response: Response): Promise<ProblemDetails> {
  try {
    return (await response.json()) as ProblemDetails;
  } catch {
    return {
      type: "about:blank",
      title: response.statusText || "Request failed",
      status: response.status,
    };
  }
}

export function apiPath(path: string) {
  return resolveApiUrl(path);
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...demoRequestHeaders(),
    ...options.headers,
  };

  const init: RequestInit = {
    method: options.method ?? "GET",
    credentials: "include",
    headers,
  };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(options.body);
  }

  const response = await fetch(resolveApiUrl(path), init);

  if (!response.ok) {
    throw new ApiError(response.status, await parseProblem(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

/** Unwraps HATEOAS envelope when present; throws ApiError on failure. */
export async function apiFetchJson<T>(path: string, init?: FetchOptions): Promise<T> {
  const { body, ...rest } = init ?? {};
  const response = await fetch(resolveApiUrl(path), {
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...demoRequestHeaders(),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(rest.headers ?? {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  if (!response.ok) {
    throw new ApiError(response.status, await parseProblem(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const json = (await response.json()) as T | ResourceResponse<T> | CollectionResponse<T>;

  if (json && typeof json === "object" && "data" in json && "_links" in json) {
    return (json as HateoasResponse<T> | HateoasCollectionResponse<T>).data as T;
  }

  return json as T;
}

export function apiGet<T>(path: string) {
  return apiRequest<ResourceResponse<T>>(path);
}

export function apiGetCollection<T>(path: string) {
  return apiRequest<CollectionResponse<T>>(path);
}

export function followLink<T>(link: import("@/types/hateoas").Link, body?: unknown) {
  return apiRequest<ResourceResponse<T>>(link.href, {
    method: link.method ?? (body !== undefined ? "POST" : "GET"),
    body,
  });
}

export function hasLink(links: Record<string, import("@/types/hateoas").Link> | undefined, rel: string) {
  return Boolean(links?.[rel]?.href);
}

export function resolveAssetUrl(path: string) {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return resolveApiUrl(path);
}

export async function apiUpload(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(resolveApiUrl("/api/v1/upload"), {
    method: "POST",
    credentials: "include",
    headers: demoRequestHeaders(),
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Erro ao enviar arquivo");
  }

  const json = (await response.json()) as { data?: { url?: string } };
  const url = json.data?.url;
  if (!url) {
    throw new Error("Resposta de upload inválida");
  }
  return url;
}

export function getApiRoot() {
  return apiGet<import("@/types/hateoas").ApiRoot>("/api/v1");
}

export function getApiHealth() {
  return apiGet<{ status: string }>("/api/v1/health");
}

export function getMe() {
  return apiGet<import("@/types/hateoas").ApiUser>("/api/v1/me");
}
