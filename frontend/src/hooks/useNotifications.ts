import { useCallback, useEffect, useState } from "react";
import { apiGet, apiGetCollection, followLink, hasLink } from "@/lib/api-client";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import type { Notificacao } from "@/types/domain";
import type { Action, Link } from "@/types/hateoas";

type NotificationsMeta = {
  count?: number;
  unreadCount?: number;
};

export function useNotifications() {
  const { links } = useApiDiscovery();
  const [items, setItems] = useState<Notificacao[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [collectionLinks, setCollectionLinks] = useState<Record<string, Link> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const notificationsHref = links?.notificacoes?.href;

  const refreshCount = useCallback(async () => {
    if (!notificationsHref) return;
    try {
      const response = await apiGet<{ count: number }>(`${notificationsHref}/unread-count`);
      setUnreadCount(response.data.count);
    } catch {
      // badge is best-effort
    }
  }, [notificationsHref]);

  const reload = useCallback(async () => {
    if (!notificationsHref) return;
    setLoading(true);
    setError(null);
    try {
      const response = await apiGetCollection<Notificacao>(notificationsHref);
      setItems(response.data);
      setCollectionLinks(response._links);
      const meta = response._meta as NotificationsMeta | undefined;
      setUnreadCount(meta?.unreadCount ?? response.data.filter((item) => !item.lida).length);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Erro ao carregar notificações");
    } finally {
      setLoading(false);
    }
  }, [notificationsHref]);

  useEffect(() => {
    void refreshCount();
  }, [refreshCount]);

  useEffect(() => {
    const onFocus = () => {
      void refreshCount();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refreshCount]);

  const findAction = (item: Notificacao, name: string): Action | undefined =>
    item._actions?.find((action) => action.name === name);

  const markRead = useCallback(
    async (item: Notificacao) => {
      const action = findAction(item, "mark-read");
      if (!action) return;
      await followLink(action);
      await reload();
    },
    [reload]
  );

  const dismiss = useCallback(
    async (item: Notificacao) => {
      const action = findAction(item, "dismiss");
      if (!action) return;
      await followLink(action);
      await reload();
    },
    [reload]
  );

  const markAllRead = useCallback(async () => {
    if (!collectionLinks || !hasLink(collectionLinks, "readAll")) return;
    await followLink(collectionLinks.readAll);
    await reload();
  }, [collectionLinks, reload]);

  return {
    items,
    unreadCount,
    loading,
    error,
    enabled: Boolean(notificationsHref),
    reload,
    refreshCount,
    markRead,
    dismiss,
    markAllRead,
    canMarkAllRead: hasLink(collectionLinks ?? undefined, "readAll"),
  };
}
