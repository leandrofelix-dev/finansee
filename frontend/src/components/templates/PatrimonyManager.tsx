import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { PiggyBank, Plus, TrendingUp, X } from "lucide-react";
import { followLink, hasLink } from "@/lib/api-client";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { notify } from "@/components/organismos/AppToast";
import { Button, IconButton } from "@/components/atoms/Button";
import { Card } from "@/components/atoms/card";
import { CrudPanel, type CrudPanelPagination } from "@/components/moleculas/CrudPanel";
import { PatrimonyForm } from "@/components/moleculas/forms/PatrimonyForm";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { PatrimonyPageSkeleton } from "@/components/moleculas/PageSkeletons";
import {
  ActionsCell,
  DescriptionCell,
  EmptyTableState,
  formatCurrency,
  MoneyCell,
  TextCell,
} from "@/components/moleculas/TableColumns";
import { Field, StyledSelect } from "@/components/moleculas/FormControls";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/atoms/table";
import {
  COLLECTION_REL,
  fetchCollection,
  itemCrudLinks,
} from "@/lib/hateoas-helpers";
import { patrimonyTypeLabel } from "@/lib/patrimony-labels";
import { usePagination } from "@/hooks/usePagination";
import type { PosicaoPatrimonial } from "@/types/domain";
import type { Link } from "@/types/hateoas";

type Editing = {
  id: string;
  item: Record<string, unknown>;
} | null;

type CreatePreset = {
  tipo?: PosicaoPatrimonial["tipo"];
};

function formToObject(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form).entries());
}

function toCrudPagination<T>(pagination: ReturnType<typeof usePagination<T>>): CrudPanelPagination {
  return {
    onPageChange: pagination.setPage,
    onPageSizeChange: pagination.setPageSize,
    page: pagination.page,
    pageSize: pagination.pageSize,
    totalItems: pagination.totalItems,
    totalPages: pagination.totalPages,
  };
}

function bootstrapPatrimonyLinks(
  meLink: Link | undefined,
  loaded: Record<string, Link>
): Record<string, Link> {
  if (hasLink(loaded, "create")) return loaded;
  if (!meLink?.href) return loaded;

  const base = meLink.href.replace(/\/$/, "");
  return {
    ...loaded,
    self: { href: base, method: "GET" },
    create: { href: base, method: "POST" },
  };
}

export function PatrimonyManager() {
  const { links: meLinks } = useApiDiscovery();
  const patrimonyMeLink = meLinks?.[COLLECTION_REL.patrimony];
  const [positions, setPositions] = useState<PosicaoPatrimonial[]>([]);
  const [collectionLinks, setCollectionLinks] = useState<Record<string, Link>>({});
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createPreset, setCreatePreset] = useState<CreatePreset>({});
  const [editing, setEditing] = useState<Editing>(null);
  const [query, setQuery] = useState("");
  const [tipoFilter, setTipoFilter] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [appliedTipo, setAppliedTipo] = useState("");

  const mutationLinks = useMemo(
    () => bootstrapPatrimonyLinks(patrimonyMeLink, collectionLinks),
    [collectionLinks, patrimonyMeLink]
  );

  const canManage = Boolean(patrimonyMeLink?.href);
  const showForm = creating || Boolean(editing);
  const formPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (showForm) {
      formPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [showForm]);

  const loadPositions = useCallback(async () => {
    if (!patrimonyMeLink) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (appliedQuery.trim()) params.set("q", appliedQuery.trim());
      if (appliedTipo) params.set("tipo", appliedTipo);
      const href = params.size ? `${patrimonyMeLink.href}?${params.toString()}` : patrimonyMeLink.href;
      const result = await fetchCollection<PosicaoPatrimonial>({ ...patrimonyMeLink, href });
      setPositions(result.data);
      setCollectionLinks(result.links);
    } catch {
      notify({
        description: "Confira se a API está rodando e se a migration de patrimônio foi aplicada.",
        title: "Não foi possível carregar reservas e investimentos",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [appliedQuery, appliedTipo, patrimonyMeLink]);

  useEffect(() => {
    void loadPositions();
  }, [loadPositions]);

  const totals = useMemo(() => {
    return positions.reduce(
      (acc, item) => {
        if (item.tipo === "RESERVA_EMERGENCIA") {
          acc.reserva += item.valor;
        } else {
          acc.investimentos += item.valor;
        }
        return acc;
      },
      { reserva: 0, investimentos: 0 }
    );
  }, [positions]);

  const pagination = usePagination(positions, { screenKey: "patrimony" });

  function openCreate(preset: CreatePreset = {}) {
    setCreatePreset(preset);
    setCreating(true);
    setEditing(null);
  }

  function closeForm() {
    setCreating(false);
    setCreatePreset({});
    setEditing(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const toastId = "patrimony-submit";
    notify({ id: toastId, title: editing ? "Atualizando..." : "Salvando...", type: "loading" });

    const payload = formToObject(event.currentTarget);
    const mutationLink = editing
      ? itemCrudLinks(mutationLinks, editing.id).update
      : mutationLinks.create;

    if (!mutationLink) {
      notify({
        description: "Reinicie a API e recarregue a página.",
        id: toastId,
        title: "Não foi possível salvar",
        type: "error",
      });
      return;
    }

    try {
      await followLink(mutationLink, payload);
      event.currentTarget.reset();
      closeForm();
      await loadPositions();
      notify({ id: toastId, title: editing ? "Posição atualizada" : "Posição cadastrada", type: "success" });
    } catch {
      notify({
        description: "Revise os campos e tente novamente.",
        id: toastId,
        title: "Não foi possível salvar",
        type: "error",
      });
    }
  }

  async function remove(id: string) {
    const deleteLink = itemCrudLinks(mutationLinks, id).delete;
    if (!deleteLink) return;

    try {
      await followLink(deleteLink);
      closeForm();
      await loadPositions();
      notify({ title: "Posição removida", type: "success" });
    } catch {
      notify({ title: "Não foi possível remover", type: "error" });
    }
  }

  const formEditing = editing?.item ?? (creating ? { tipo: createPreset.tipo ?? "RESERVA_EMERGENCIA" } : null);
  const isInitialLoad = loading && positions.length === 0;

  if (isInitialLoad && !showForm) {
    return <PatrimonyPageSkeleton />;
  }

  return (
    <div className="grid gap-5">
      <PageHeader
        actions={
          canManage ? (
            <Button onClick={() => openCreate()} type="button">
              <Plus size={16} />
              Cadastrar posição
            </Button>
          ) : null
        }
        description="Valores fixos que você atualiza manualmente — reserva de emergência e outros investimentos."
        eyebrow="Patrimônio"
        title="Reserva & investimentos"
      />

      {!canManage ? (
        <div className="rounded-[var(--finansee-radius-lg)] border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
          Não foi possível conectar à API de patrimônio. Reinicie a API (`npm run dev:api`) e recarregue a página.
        </div>
      ) : null}

      {showForm ? (
        <div ref={formPanelRef}>
          <Card className="gap-0 border border-border p-0 ring-0">
          <div className="flex items-start gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0 flex-1">
              <h2 className="m-0 text-base font-bold text-foreground">
                {editing ? "Editar posição" : "Nova posição"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Informe o valor atual — você pode atualizar quando quiser.
              </p>
            </div>
            <IconButton label="Fechar formulário" onClick={closeForm} type="button" variant="secondary">
              <X size={18} />
            </IconButton>
          </div>
          <div className="px-5 py-4">
            <PatrimonyForm editing={formEditing} onCancel={closeForm} onSubmit={submit} />
          </div>
          </Card>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          className="rounded-[var(--finansee-radius-lg)] border border-border bg-card p-5 text-left transition-colors hover:bg-[var(--finansee-surface-elevated)]"
          onClick={() => openCreate({ tipo: "RESERVA_EMERGENCIA" })}
          type="button"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <PiggyBank size={16} />
              Reserva de emergência
            </div>
            <span className="text-xs font-medium text-primary">+ adicionar</span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight">{formatCurrency(totals.reserva)}</div>
        </button>
        <button
          className="rounded-[var(--finansee-radius-lg)] border border-border bg-card p-5 text-left transition-colors hover:bg-[var(--finansee-surface-elevated)]"
          onClick={() => openCreate({ tipo: "OUTRO_INVESTIMENTO" })}
          type="button"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <TrendingUp size={16} />
              Outros investimentos
            </div>
            <span className="text-xs font-medium text-primary">+ adicionar</span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight">{formatCurrency(totals.investimentos)}</div>
        </button>
      </div>

      <CrudPanel
        canCreate={canManage}
        extraFilters={
          <Field label="Tipo">
            <StyledSelect onChange={(event) => setTipoFilter(event.target.value)} value={tipoFilter}>
              <option value="">Todos</option>
              <option value="RESERVA_EMERGENCIA">Reserva de emergência</option>
              <option value="OUTRO_INVESTIMENTO">Outro investimento</option>
            </StyledSelect>
          </Field>
        }
        filtering={loading}
        hasActiveFilters={Boolean(appliedQuery || appliedTipo)}
        onClear={() => {
          setQuery("");
          setTipoFilter("");
          setAppliedQuery("");
          setAppliedTipo("");
        }}
        onCreate={() => openCreate()}
        onFilter={() => {
          setAppliedQuery(query);
          setAppliedTipo(tipoFilter);
        }}
        onQueryChange={setQuery}
        pagination={toCrudPagination(pagination)}
        query={query}
        title="Posições patrimoniais"
      >
        {!pagination.pageItems.length ? (
          <div className="grid gap-3">
            <EmptyTableState message="Nenhuma posição cadastrada ainda." />
            {canManage ? (
              <Button className="justify-self-start" onClick={() => openCreate({ tipo: "RESERVA_EMERGENCIA" })} type="button">
                <Plus size={16} />
                Cadastrar reserva de emergência
              </Button>
            ) : null}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableCell>Descrição</TableCell>
                <TableCell>Tipo</TableCell>
                <TableCell>Valor</TableCell>
                <TableCell className="w-[1%]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.pageItems.map((item) => (
                <TableRow key={item.id}>
                  <DescriptionCell title={item.descricao} />
                  <TextCell>{patrimonyTypeLabel(item.tipo)}</TextCell>
                  <MoneyCell value={item.valor} />
                  <ActionsCell
                    onDelete={() => remove(item.id)}
                    onEdit={() => {
                      setCreating(false);
                      setEditing({ id: item.id, item: item as unknown as Record<string, unknown> });
                    }}
                  />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CrudPanel>
    </div>
  );
}
