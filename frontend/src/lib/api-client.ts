import { resolveApiUrl } from "@/config/env";
import type {
  HateoasCollectionResponse,
  HateoasResponse,
  Link,
  ProblemDetails,
} from "@/types/hateoas";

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

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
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

export function apiGet<T>(path: string) {
  return apiRequest<HateoasResponse<T>>(path);
}

export function apiGetCollection<T>(path: string) {
  return apiRequest<HateoasCollectionResponse<T>>(path);
}

export function followLink<T>(link: Link, body?: unknown) {
  return apiRequest<HateoasResponse<T>>(link.href, {
    method: link.method ?? (body !== undefined ? "POST" : "GET"),
    body,
  });
}

export function hasLink(links: Record<string, Link> | undefined, rel: string) {
  return Boolean(links?.[rel]?.href);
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
