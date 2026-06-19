import { useCallback, useEffect, useState } from "react";
import { ApiError, apiGet, apiGetCollection } from "@/lib/api-client";
import type { HateoasCollectionResponse, HateoasResponse } from "@/types/hateoas";

type QueryState<T> = {
  data: T | null;
  links: HateoasResponse<T>["_links"] | HateoasCollectionResponse<T>["_links"] | null;
  actions: HateoasResponse<T>["_actions"];
  meta: Record<string, unknown> | null;
  loading: boolean;
  error: ApiError | null;
};

export function useApiQuery<T>(path: string | null, collection = false) {
  const [state, setState] = useState<QueryState<T>>({
    data: null,
    links: null,
    actions: undefined,
    meta: null,
    loading: Boolean(path),
    error: null,
  });

  const reload = useCallback(async () => {
    if (!path) return;

    setState((current) => ({ ...current, loading: true, error: null }));

    try {
      if (collection) {
        const response = await apiGetCollection<T>(path);
        setState({
          data: response.data as T,
          links: response._links,
          actions: undefined,
          meta: response._meta ?? null,
          loading: false,
          error: null,
        });
      } else {
        const response = await apiGet<T>(path);
        setState({
          data: response.data,
          links: response._links,
          actions: response._actions,
          meta: response._meta ?? null,
          loading: false,
          error: null,
        });
      }
    } catch (error) {
      setState({
        data: null,
        links: null,
        actions: undefined,
        meta: null,
        loading: false,
        error: error instanceof ApiError ? error : null,
      });
    }
  }, [collection, path]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload };
}
