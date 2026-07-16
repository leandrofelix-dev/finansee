import { Ban, KeyRound, ShieldCheck, Trash2 } from "lucide-react";

import { IconButton } from "@/components/atoms/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/atoms/table";
import {
  ColumnHead,
  DateCell,
  DescriptionCell,
  StatusCell,
} from "@/components/moleculas/TableColumns";
import { cn } from "@/lib/utils";
import type { Action, Link } from "@/types/hateoas";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: string;
  banned: boolean;
  banReason: string | null;
  banExpires: string | null;
  createdAt: string;
  _links?: Record<string, Link>;
  _actions?: Action[];
};

function findAction(user: AdminUser, name: string) {
  return user._actions?.find((action) => action.name === name);
}

const actionButtonBase = "size-7 rounded-sm text-white hover:text-white focus-visible:text-white";

export function AdminUsersTable({
  users,
  currentUserId,
  onBanToggle,
  onResetPassword,
  onDelete,
}: {
  users: AdminUser[];
  currentUserId: string | undefined;
  onBanToggle: (user: AdminUser, action: Action) => void;
  onResetPassword: (user: AdminUser, action: Action) => void;
  onDelete: (user: AdminUser, link: Link) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="description" label="Usuário" />
          <ColumnHead kind="status" label="Status" />
          <ColumnHead kind="date" label="Criado em" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => {
          const banAction = findAction(user, "ban") ?? findAction(user, "unban");
          const resetAction = findAction(user, "reset-password");
          const deleteLink = user._links?.delete;
          const isSelf = user.id === currentUserId;

          return (
            <TableRow key={user.id}>
              <DescriptionCell
                subtitle={user.email}
                title={
                  <span className="inline-flex items-center gap-2">
                    {user.name}
                    {isSelf ? (
                      <span className="rounded-full bg-muted px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
                        Você
                      </span>
                    ) : null}
                    {user.role === "admin" ? (
                      <span className="rounded-full bg-[color-mix(in_srgb,var(--finansee-gradient-start)_18%,transparent)] px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-[var(--finansee-gradient-start)]">
                        Admin
                      </span>
                    ) : null}
                  </span>
                }
              />
              <StatusCell
                label={user.banned ? "Banido" : "Ativo"}
                tone={user.banned ? "danger" : "success"}
              />
              <DateCell value={user.createdAt} />
              <TableCell className="whitespace-nowrap text-right">
                <div className="flex flex-nowrap items-center justify-end gap-2">
                  {resetAction ? (
                    <IconButton
                      className={cn(
                        actionButtonBase,
                        "border-0 bg-amber-400 hover:bg-amber-500 focus-visible:ring-amber-200 dark:bg-amber-500 dark:hover:bg-amber-600"
                      )}
                      label="Redefinir senha"
                      onClick={() => onResetPassword(user, resetAction)}
                      variant="secondary"
                    >
                      <KeyRound size={14} />
                    </IconButton>
                  ) : null}
                  {banAction ? (
                    <IconButton
                      className={cn(
                        actionButtonBase,
                        user.banned
                          ? "border-0 bg-emerald-500 hover:bg-emerald-600 focus-visible:ring-emerald-200"
                          : "border-0 bg-orange-500 hover:bg-orange-600 focus-visible:ring-orange-200"
                      )}
                      label={user.banned ? "Desbanir" : "Banir"}
                      onClick={() => onBanToggle(user, banAction)}
                      variant="secondary"
                    >
                      {user.banned ? <ShieldCheck size={14} /> : <Ban size={14} />}
                    </IconButton>
                  ) : null}
                  {deleteLink ? (
                    <IconButton
                      className={cn(
                        actionButtonBase,
                        "border-0 bg-red-400 hover:bg-red-500 focus-visible:ring-red-200 dark:bg-red-500 dark:hover:bg-red-600"
                      )}
                      label="Excluir"
                      onClick={() => onDelete(user, deleteLink)}
                      variant="secondary"
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
