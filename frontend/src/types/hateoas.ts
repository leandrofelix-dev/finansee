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

export type ProblemDetails = {
  type: string;
  title: string;
  status: number;
  detail?: string;
  errors?: Array<{ field: string; message: string }>;
};

export type ApiUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

export type ApiRoot = {
  name: string;
  version: string;
  description: string;
};
