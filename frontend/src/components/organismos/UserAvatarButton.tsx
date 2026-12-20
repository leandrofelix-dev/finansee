import { useNavigate, useLocation } from "react-router-dom";
import { Loader2, LogOut } from "lucide-react";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { authClient } from "@/lib/auth-client";
import { endDemoSession, isDemoLocation } from "@/lib/demo-session";
import { isLinkActive } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/atoms/UserAvatar";

type UserAvatarButtonProps = {
  className?: string;
  expanded?: boolean;
  variant?: "header" | "sidebar";
};

async function signOutAndRedirect() {
  if (isDemoLocation()) {
    await endDemoSession();
    window.location.href = "/auth/login";
    return;
  }
  try {
    await authClient.signOut();
  } catch {
    // fallback: ignore error
  }
  document.cookie = "better-auth.session_token=; max-age=0; path=/;";
  window.location.href = "/auth/login";
}

export function UserAvatarButton({
  className,
  expanded = true,
  variant = "header",
}: UserAvatarButtonProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data: session, isPending } = authClient.useSession();
  const { user: demoUser } = useApiDiscovery();
  const demo = isDemoLocation();
  const user = demo ? demoUser : session?.user;
  const displayName = user?.name?.trim() || user?.email || "Usuário";
  const pending = demo ? false : isPending;
  const isProfileActive = isLinkActive(pathname, "/profile");

  const avatarContent = pending ? (
    <Loader2 aria-hidden className="size-4 animate-spin text-muted-foreground" />
  ) : (
    <UserAvatar
      className="size-full object-cover"
      fallbackClassName="size-full text-sm font-semibold text-foreground"
      image={user?.image}
      name={displayName}
    />
  );

  if (variant === "sidebar") {
    return (
      <button
        aria-current={isProfileActive ? "page" : undefined}
        aria-label="Ir para meu perfil"
        className={cn(
          "sidebar-profile-trigger grid shrink-0 overflow-hidden rounded-full bg-[var(--finansee-surface-elevated)]",
          "hover:bg-[color-mix(in_srgb,var(--finansee-surface-elevated),var(--finansee-text)_8%)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          expanded
            ? cn(
                "w-full grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-2 px-3 py-2 text-left",
                isProfileActive
                  ? "bg-white text-black [&_.sidebar-nav-label]:text-black"
                  : "text-muted-foreground hover:text-foreground"
              )
            : "mx-auto size-10 place-items-center",
          className
        )}
        onClick={() => navigate("/profile")}
        type="button"
      >
        <span
          className={cn(
            "grid size-9 shrink-0 overflow-hidden rounded-full",
            expanded && !isProfileActive && "bg-[var(--finansee-surface-elevated)]"
          )}
        >
          {avatarContent}
        </span>
        <span aria-hidden={!expanded} className="sidebar-nav-label min-w-0 truncate text-sm font-medium leading-5">
          {displayName}
        </span>
      </button>
    );
  }

  return (
    <button
      aria-current={isProfileActive ? "page" : undefined}
      aria-label="Ir para meu perfil"
      className={cn(
        "grid size-9 shrink-0 place-items-center overflow-hidden rounded-full",
        "bg-[var(--finansee-surface-elevated)] transition-colors",
        "hover:bg-[color-mix(in_srgb,var(--finansee-surface-elevated),var(--finansee-text)_8%)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isProfileActive && "ring-2 ring-white/80",
        className
      )}
      onClick={() => navigate("/profile")}
      title={displayName}
      type="button"
    >
      <span className="grid size-full overflow-hidden rounded-full">{avatarContent}</span>
    </button>
  );
}

export function LogoutButton({ className }: { className?: string }) {
  return (
    <button
      aria-label="Sair da conta"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full border-0",
        "bg-[#ef4444] text-white transition-colors",
        "hover:bg-[#dc2626]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
      onClick={signOutAndRedirect}
      title="Sair"
      type="button"
    >
      <LogOut aria-hidden size={15} strokeWidth={2.25} />
    </button>
  );
}

/** @deprecated Use LogoutButton */
export function HeaderLogoutButton({ className }: { className?: string }) {
  return <LogoutButton className={className} />;
}

/** @deprecated Use LogoutButton */
export function SidebarLogoutButton({ expanded = true }: { expanded?: boolean }) {
  return <LogoutButton className={!expanded ? "mx-auto" : undefined} />;
}
