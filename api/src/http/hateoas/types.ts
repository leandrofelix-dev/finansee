export type {
  Action,
  ActionField,
  CollectionResponse,
  HateoasCollectionResponse,
  HateoasResponse,
  HttpMethod,
  Link,
  ResourceResponse,
} from "@finances/shared-types";

import type { HttpMethod, Link } from "@finances/shared-types";
import type { Action, CollectionResponse, ResourceResponse } from "@finances/shared-types";

export function link(href: string, method?: HttpMethod): Link {
  return method ? { href, method } : { href };
}

export function resourceResponse<T>(
  data: T,
  links: Record<string, Link>,
  actions?: Action[],
  meta?: Record<string, unknown>
): ResourceResponse<T> {
  return {
    data,
    _links: links,
    ...(actions?.length ? { _actions: actions } : {}),
    ...(meta ? { _meta: meta } : {}),
  };
}

export function collectionResponse<T>(
  data: T[],
  links: Record<string, Link>,
  meta?: Record<string, unknown>
): CollectionResponse<T> {
  return {
    data,
    _links: links,
    ...(meta ? { _meta: meta } : {}),
  };
}
