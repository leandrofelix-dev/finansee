import { resolveApiUrl } from "@/config/env";
import type { HateoasCollectionResponse, HateoasResponse, ProblemDetails } from "@/types/hateoas";

export function apiPath(path: string) {
  return resolveApiUrl(path);
}

type FetchOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

export async function apiFetchJson<T>(path: string, init?: FetchOptions): Promise<T> {
  const { body, ...rest } = init ?? {};
  const response = await fetch(resolveApiUrl(path), {
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(rest.headers ?? {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  if (!response.ok) {
    let problem: ProblemDetails = {
      type: "about:blank",
      title: response.statusText,
      status: response.status,
    };
    try {
      problem = (await response.json()) as ProblemDetails;
    } catch {
      // ignore
    }
    throw new Error(problem.detail ?? problem.title);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const json = (await response.json()) as T | HateoasResponse<T> | HateoasCollectionResponse<T>;

  if (json && typeof json === "object" && "data" in json && "_links" in json) {
    return (json as HateoasResponse<T> | HateoasCollectionResponse<T>).data as T;
  }

  return json as T;
}

export function incomeRecurrenceLabel(income: {
  isRecurring: boolean;
  date: string;
  recurrenceLabel?: string;
}) {
  if (income.recurrenceLabel) return income.recurrenceLabel;
  return income.isRecurring ? "Recorrente" : `Única · ${new Date(income.date).toLocaleDateString("pt-BR")}`;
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
