export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type Link = {
  href: string;
  method?: HttpMethod;
};

export type ActionField = {
  name: string;
  type: string;
  required?: boolean;
  enum?: string[];
};

export type Action = {
  name: string;
  href: string;
  method: HttpMethod;
  fields?: ActionField[];
};

export type HateoasResponse<T> = {
  data: T;
  _links: Record<string, Link>;
  _actions?: Action[];
  _meta?: Record<string, unknown>;
};

export type HateoasCollectionResponse<T> = {
  data: T[];
  _links: Record<string, Link>;
  _meta?: Record<string, unknown>;
};

export function link(href: string, method?: HttpMethod): Link {
  return method ? { href, method } : { href };
}

export function resourceResponse<T>(
  data: T,
  links: Record<string, Link>,
  actions?: Action[],
  meta?: Record<string, unknown>
): HateoasResponse<T> {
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
): HateoasCollectionResponse<T> {
  return {
    data,
    _links: links,
    ...(meta ? { _meta: meta } : {}),
  };
}
