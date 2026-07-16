import { useCallback, useEffect, useState } from "react";

import { PageHeader } from "@/components/moleculas/PageHeader";
import { CrudPanel } from "@/components/moleculas/CrudPanel";
import { EmptyTableState } from "@/components/moleculas/TableColumns";
import { Modal } from "@/components/moleculas/Modal";
import { Field, StyledInput } from "@/components/moleculas/FormControls";
import { Button } from "@/components/atoms/Button";
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/atoms/dialog";
import { notify } from "@/components/organismos/AppToast";
import {
  AdminUsersTable,
  type AdminUser,
} from "@/components/organismos/admin/AdminUsersTable";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { ApiError, apiGetCollection, followLink } from "@/lib/api-client";
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";
import type { Action, CollectionResponse, Link } from "@/types/hateoas";

type DialogState =
  | { kind: "delete"; user: AdminUser; link: Link }
  | { kind: "ban"; user: AdminUser; action: Action }
  | { kind: "unban"; user: AdminUser; action: Action }
  | { kind: "reset"; user: AdminUser; action: Action };

type ListMeta = { total: number; totalPages: number };

function withQuery(href: string, params: Record<string, string | number>) {
  const separator = href.includes("?") ? "&" : "?";
  const query = new URLSearchParams(
    Object.entries(params)
      .filter(([, value]) => value !== "" && value !== undefined)
      .map(([key, value]) => [key, String(value)])
  ).toString();
  return query ? `${href}${separator}${query}` : href;
}

export function AdminUsersPage() {
  const { user: currentUser, links } = useApiDiscovery();
  const adminUsersLink = links?.adminUsers;

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<ListMeta>({ total: 0, totalPages: 1 });
  const [queryInput, setQueryInput] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [banReason, setBanReason] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    if (!adminUsersLink?.href) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const href = withQuery(adminUsersLink.href, {
        page,
        pageSize,
        ...(submittedQuery ? { q: submittedQuery } : {}),
      });
      const response = (await apiGetCollection<AdminUser>(href)) as CollectionResponse<AdminUser>;
      setUsers(response.data);
      const responseMeta = response._meta ?? {};
      setMeta({
        total: Number(responseMeta.total ?? response.data.length),
        totalPages: Number(responseMeta.totalPages ?? 1),
      });
    } catch (caught) {
      const message = caught instanceof ApiError ? caught.message : "Erro ao carregar usuários";
      notify({ title: "Não foi possível carregar", description: message, type: "error" });
    } finally {
      setLoading(false);
    }
  }, [adminUsersLink?.href, page, pageSize, submittedQuery]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const closeDialog = useCallback(() => {
    setDialog(null);
    setBanReason("");
    setNewPassword("");
  }, []);

  const runMutation = useCallback(
    async (mutation: () => Promise<unknown>, successTitle: string) => {
      setSubmitting(true);
      try {
        await mutation();
        notify({ title: successTitle, type: "success" });
        closeDialog();
        await loadUsers();
      } catch (caught) {
        const message = caught instanceof ApiError ? caught.message : "Tente novamente";
        notify({ title: "Ação não concluída", description: message, type: "error" });
      } finally {
        setSubmitting(false);
      }
    },
    [closeDialog, loadUsers]
  );

  const handleSubmitDialog = useCallback(() => {
    if (!dialog) return;

    if (dialog.kind === "delete") {
      void runMutation(() => followLink(dialog.link), "Usuário excluído");
      return;
    }
    if (dialog.kind === "reset") {
      if (newPassword.trim().length < 8) {
        notify({ title: "Senha muito curta", description: "Use ao menos 8 caracteres", type: "error" });
        return;
      }
      void runMutation(
        () =>
          followLink(
            { href: dialog.action.href, method: dialog.action.method },
            { password: newPassword }
          ),
        "Senha redefinida"
      );
      return;
    }

    const banned = dialog.kind === "ban";
    void runMutation(
      () =>
        followLink(
          { href: dialog.action.href, method: dialog.action.method },
          { banned, ...(banned && banReason.trim() ? { reason: banReason.trim() } : {}) }
        ),
      banned ? "Usuário banido" : "Usuário desbanido"
    );
  }, [banReason, dialog, newPassword, runMutation]);

  return (
    <div className="grid gap-6">
      <PageHeader
        description="Gerencie as contas da plataforma: busque, bana, redefina senhas ou exclua usuários."
        eyebrow="Administração"
        title="Usuários"
      />

      <CrudPanel
        canCreate={false}
        filtering={loading}
        hasActiveFilters={Boolean(submittedQuery)}
        onClear={() => {
          setQueryInput("");
          setSubmittedQuery("");
          setPage(1);
        }}
        onCreate={() => undefined}
        onFilter={() => {
          setSubmittedQuery(queryInput.trim());
          setPage(1);
        }}
        onQueryChange={setQueryInput}
        pagination={{
          onPageChange: setPage,
          onPageSizeChange: (nextPageSize) => {
            setPageSize(nextPageSize);
            setPage(1);
          },
          page,
          pageSize,
          totalItems: meta.total,
          totalPages: meta.totalPages,
        }}
        query={queryInput}
        title="Usuários"
      >
        {users.length === 0 ? (
          <EmptyTableState message={loading ? "Carregando usuários..." : "Nenhum usuário encontrado."} />
        ) : (
          <AdminUsersTable
            currentUserId={currentUser?.id}
            onBanToggle={(user, action) =>
              setDialog({ kind: user.banned ? "unban" : "ban", user, action })
            }
            onDelete={(user, link) => setDialog({ kind: "delete", user, link })}
            onResetPassword={(user, action) => setDialog({ kind: "reset", user, action })}
            users={users}
          />
        )}
      </CrudPanel>

      {dialog ? (
        <Modal onClose={closeDialog}>
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>
                {dialog.kind === "delete" && "Excluir usuário"}
                {dialog.kind === "ban" && "Banir usuário"}
                {dialog.kind === "unban" && "Desbanir usuário"}
                {dialog.kind === "reset" && "Redefinir senha"}
              </DialogTitle>
              <DialogDescription>
                {dialog.kind === "delete" &&
                  `Todos os dados de ${dialog.user.name} serão removidos permanentemente. Esta ação não pode ser desfeita.`}
                {dialog.kind === "ban" &&
                  `${dialog.user.name} perderá o acesso e todas as sessões ativas serão encerradas.`}
                {dialog.kind === "unban" && `${dialog.user.name} voltará a ter acesso à plataforma.`}
                {dialog.kind === "reset" &&
                  `Defina uma nova senha para ${dialog.user.name}. As sessões atuais serão encerradas.`}
              </DialogDescription>
            </DialogHeader>

            <DialogBody className="px-0 pb-0">
              {dialog.kind === "ban" ? (
                <Field label="Motivo (opcional)">
                  <StyledInput
                    onChange={(event) => setBanReason(event.target.value)}
                    placeholder="Ex.: violação dos termos de uso"
                    value={banReason}
                  />
                </Field>
              ) : null}
              {dialog.kind === "reset" ? (
                <Field hint="Mínimo de 8 caracteres." label="Nova senha">
                  <StyledInput
                    autoComplete="new-password"
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="Nova senha"
                    type="password"
                    value={newPassword}
                  />
                </Field>
              ) : null}
            </DialogBody>

            <DialogFooter>
              <Button disabled={submitting} onClick={closeDialog} type="button" variant="secondary">
                Cancelar
              </Button>
              <Button
                loading={submitting}
                onClick={handleSubmitDialog}
                type="button"
                variant={dialog.kind === "delete" || dialog.kind === "ban" ? "danger" : "primary"}
              >
                {dialog.kind === "delete" && "Excluir"}
                {dialog.kind === "ban" && "Banir"}
                {dialog.kind === "unban" && "Desbanir"}
                {dialog.kind === "reset" && "Redefinir"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Modal>
      ) : null}
    </div>
  );
}
