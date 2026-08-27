import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  CheckCheck,
  Clock,
  Smartphone,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/atoms/popover";
import { Button } from "@/components/atoms/Button";
import { useNotifications } from "@/hooks/useNotifications";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  canRequestPushPermission,
  getPushPermission,
  hasActivePushSubscription,
  isIosDevice,
  isPushSupported,
  isStandaloneDisplay,
  subscribeToPush,
} from "@/lib/web-push";
import { cn } from "@/lib/utils";
import type { Notificacao } from "@/types/domain";

function notificationVisual(item: Notificacao): {
  Icon: LucideIcon;
  iconClass: string;
  shellClass: string;
} {
  if (item.tipo === "RECEBIMENTO") {
    return {
      Icon: ArrowDownLeft,
      iconClass: "text-[var(--finansee-success-fg)]",
      shellClass:
        "bg-[color-mix(in_srgb,var(--finansee-success)_16%,transparent)] ring-1 ring-[color-mix(in_srgb,var(--finansee-success)_28%,transparent)]",
    };
  }

  if (item.momento === "ANTECIPADO") {
    return {
      Icon: Clock,
      iconClass: "text-amber-700 dark:text-amber-400",
      shellClass: "bg-amber-500/15 ring-1 ring-amber-600/25",
    };
  }

  return {
    Icon: ArrowUpRight,
    iconClass: "text-[var(--finansee-danger-fg)]",
    shellClass:
      "bg-[color-mix(in_srgb,var(--finansee-danger-fg)_16%,transparent)] ring-1 ring-[color-mix(in_srgb,var(--finansee-danger-fg)_28%,transparent)]",
  };
}

function NotificationRow({
  item,
  onOpen,
  onDismiss,
}: {
  item: Notificacao;
  onOpen: (item: Notificacao) => void;
  onDismiss: (item: Notificacao) => void;
}) {
  const { Icon, iconClass, shellClass } = notificationVisual(item);

  return (
    <div
      className={cn(
        "group flex gap-2.5 rounded-sm border px-2.5 py-2.5 transition-colors",
        item.lida
          ? "border-transparent bg-transparent opacity-65"
          : "border-border bg-card shadow-sm dark:bg-muted/60 dark:shadow-none"
      )}
    >
      <span
        aria-hidden
        className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-sm", shellClass)}
      >
        <Icon className={iconClass} size={15} strokeWidth={2.25} />
      </span>

      <button
        className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        type="button"
        onClick={() => onOpen(item)}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold leading-snug text-foreground">{item.titulo}</p>
          {!item.lida ? (
            <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
          ) : null}
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-foreground/75">{item.mensagem}</p>
        <p className="mt-1.5 text-[11px] font-medium tabular-nums text-muted-foreground">
          {formatDate(item.dataReferencia)}
          {item.valor != null ? ` · ${formatCurrency(item.valor)}` : ""}
        </p>
      </button>

      <button
        aria-label="Dispensar notificação"
        className="mt-0.5 shrink-0 rounded-sm p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-background hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        type="button"
        onClick={() => onDismiss(item)}
      >
        <X size={14} />
      </button>
    </div>
  );
}

function PushEnableBanner({
  onEnabled,
}: {
  onEnabled: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canEnable = canRequestPushPermission();
  const needsIosInstall = isIosDevice() && !isStandaloneDisplay() && isPushSupported();

  // Desktop/Android: botão de ativar. iOS no Safari: só instrução de instalar o PWA.
  if (!canEnable && !needsIosInstall) return null;

  const handleEnable = async () => {
    setBusy(true);
    setError(null);
    try {
      await subscribeToPush();
      onEnabled();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível ativar");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-b border-border bg-muted/40 px-3 py-2.5">
      <div className="flex items-start gap-2">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-sm bg-background ring-1 ring-border">
          <Smartphone size={14} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-foreground">
            {needsIosInstall ? "Alertas no iPhone" : "Alertas push"}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            {needsIosInstall
              ? "Compartilhar → Adicionar à Tela de Início, abra o ícone e ative os alertas aqui."
              : "Ative para receber avisos de pagamento e recebimento mesmo com o app fechado."}
          </p>
          {error ? <p className="mt-1 text-[11px] text-destructive">{error}</p> : null}
          {canEnable ? (
            <Button
              className="mt-2 h-7 rounded-sm px-2 text-xs"
              loading={busy}
              size="sm"
              type="button"
              variant="secondary"
              onClick={() => void handleEnable()}
            >
              Ativar notificações
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [pushReady, setPushReady] = useState(false);
  const [pushChecked, setPushChecked] = useState(false);
  const {
    items,
    unreadCount,
    loading,
    enabled,
    reload,
    markRead,
    dismiss,
    markAllRead,
    canMarkAllRead,
  } = useNotifications();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const permission = await getPushPermission();
      const active = permission === "granted" && (await hasActivePushSubscription());
      if (!cancelled) {
        setPushReady(active);
        setPushChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!enabled) return null;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      void reload();
    }
  };

  const handleOpen = async (item: Notificacao) => {
    if (!item.lida) {
      try {
        await markRead(item);
      } catch {
        // navigation still proceeds
      }
    }
    setOpen(false);
    if (item.href) {
      navigate(item.href);
    }
  };

  const showPushBanner = pushChecked && !pushReady;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        aria-label={
          unreadCount > 0
            ? `Notificações, ${unreadCount} não lidas`
            : "Notificações"
        }
        className={cn(
          "relative grid size-9 place-items-center rounded-full bg-[var(--finansee-surface-elevated)] text-foreground transition-colors hover:bg-[var(--finansee-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:size-10"
        )}
      >
        <Bell size={18} />
        {unreadCount > 0 ? (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-0 rounded-[var(--finansee-radius-lg)] p-0 sm:w-96">
        <PopoverHeader className="flex flex-row items-center justify-between gap-2 border-b border-border px-3 py-2.5">
          <div>
            <PopoverTitle>Notificações</PopoverTitle>
            <PopoverDescription className="text-xs">
              Pagamentos e recebimentos
            </PopoverDescription>
          </div>
          {canMarkAllRead && unreadCount > 0 ? (
            <Button
              className="h-8 gap-1 rounded-full px-2 text-xs"
              size="sm"
              type="button"
              variant="ghost"
              onClick={() => void markAllRead()}
            >
              <CheckCheck size={14} />
              Marcar todas
            </Button>
          ) : null}
        </PopoverHeader>

        {showPushBanner ? <PushEnableBanner onEnabled={() => setPushReady(true)} /> : null}

        <div className="flex max-h-80 flex-col gap-1.5 overflow-y-auto p-2">
          {loading && items.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">Carregando…</p>
          ) : items.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              Nenhuma notificação por enquanto
            </p>
          ) : (
            items.map((item) => (
              <NotificationRow
                key={item.id}
                item={item}
                onDismiss={(notification) => void dismiss(notification)}
                onOpen={(notification) => void handleOpen(notification)}
              />
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
