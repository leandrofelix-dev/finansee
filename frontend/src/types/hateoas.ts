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
  role?: string;
};

export type ApiRoot = {
  name: string;
  version: string;
  description: string;
};
