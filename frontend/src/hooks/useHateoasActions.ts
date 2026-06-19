import { followLink, hasLink } from "@/lib/api-client";
import type { Action, Link } from "@/types/hateoas";

export function useHateoasActions(links?: Record<string, Link>, actions?: Action[]) {
  return {
    canCreate: hasLink(links, "create"),
    canUpdate: hasLink(links, "update"),
    canDelete: hasLink(links, "delete"),
    actions: actions ?? [],
    followLink,
  };
}
