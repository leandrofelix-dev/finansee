import { useNavigate, useLocation } from "react-router-dom";
import { Loader2, LogOut, User } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { isLinkActive } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/atoms/UserAvatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/atoms/dropdown-menu";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/atoms/dialog";
import { Separator } from "@/components/atoms/separator";

type UserAvatarButtonProps = {
  className?: string;
  expanded?: boolean;
  variant?: "header" | "sidebar";
};

export function UserAvatarButton({
  className,
  expanded = true,
  variant = "header",
}: UserAvatarButtonProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const displayName = user?.name?.trim() || user?.email || "Usuário";
  const isProfileActive = isLinkActive(pathname, "/profile");

  const handleLogout = async () => {
    try {
      await authClient.signOut();
    } catch {
      // fallback: ignore error
    }
    document.cookie = "better-auth.session_token=; max-age=0; path=/;";
    window.location.href = "/auth/login";
  };

  const avatarContent = isPending ? (
    <Loader2 aria-hidden className="size-4 animate-spin text-muted-foreground" />
  ) : (
    <UserAvatar
      className="size-full object-cover"
      fallbackClassName="size-full text-sm font-semibold text-foreground"
      image={user?.image}
      name={displayName}
    />
  );

  const menuItems = (
    <>
      <DropdownMenuItem onClick={() => navigate("/profile")}>
        <User size={16} />
        Meu Perfil
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" onClick={handleLogout}>
        <LogOut size={16} />
        Sair
      </DropdownMenuItem>
    </>
  );

  if (variant === "sidebar") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Menu do usuário"
          className={cn(
            "sidebar-profile-trigger grid shrink-0 overflow-hidden rounded-full bg-[var(--finansee-surface-elevated)]",
            "hover:bg-[color-mix(in_srgb,var(--finansee-surface-elevated),var(--finansee-text)_8%)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            expanded
              ? cn(
                  "w-full grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-2 px-3 py-2 text-left",
                  isProfileActive
                    ? "bg-[image:var(--finansee-gradient)] text-white [&_.sidebar-nav-label]:text-white"
                    : "text-muted-foreground hover:text-foreground"
                )
              : "mx-auto size-10 place-items-center",
            className
          )}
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
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top" sideOffset={8}>
          {menuItems}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  const avatarClass = cn(
    "grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--finansee-surface-elevated)] text-sm font-semibold text-foreground transition-colors hover:bg-[color-mix(in_srgb,var(--finansee-surface-elevated),var(--finansee-text)_8%)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    className
  );

  return (
    <Dialog>
      <DialogTrigger className={avatarClass} aria-label="Menu do usuário">
        {avatarContent}
      </DialogTrigger>
      <DialogContent showCloseButton>
        <DialogHeader>
          <DialogTitle>Menu</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-1 pt-2">
          <DialogClose
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm hover:bg-accent"
            onClick={() => navigate("/profile")}
          >
            <User size={18} />
            Meu Perfil
          </DialogClose>
          <Separator />
          <DialogClose
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-destructive-foreground hover:bg-destructive/15"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Sair
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
