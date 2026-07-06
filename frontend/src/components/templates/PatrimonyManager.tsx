import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Plus, TrendingUp, X } from "lucide-react";
import { followLink } from "@/lib/api-client";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { notify } from "@/components/organismos/AppToast";
import { Button, IconButton } from "@/components/atoms/Button";
import { Card } from "@/components/atoms/card";
import { CrudPanel, type CrudPanelPagination } from "@/components/moleculas/CrudPanel";
import { PatrimonyForm } from "@/components/moleculas/forms/PatrimonyForm";
import { PatrimonyMovementForm } from "@/components/moleculas/forms/PatrimonyMovementForm";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { PatrimonyPageSkeleton } from "@/components/moleculas/PageSkeletons";
import { ReserveMigrationPanel } from "@/components/moleculas/ReserveMigrationPanel";
import {
  ActionsCell,
  DescriptionCell,
  EmptyTableState,
  formatCurrency,
  MoneyCell,
  TextCell,
} from "@/components/moleculas/TableColumns";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/atoms/table";
import { ReserveEvolutionChart } from "@/components/organismos/dashboard/ReserveEvolutionChart";
import {
  COLLECTION_REL,
  fetchCollection,
  fetchResource,
  itemCrudLinks,
  linkWithQuery,
} from "@/lib/hateoas-helpers";
import { patrimonyMovementTypeLabel } from "@/lib/patrimony-movement-labels";
import { patrimonyTypeLabel } from "@/lib/patrimony-labels";
import { usePagination } from "@/hooks/usePagination";
import type {
  LegacyReserveMigrationItem,
  MovimentoPatrimonial,
  PosicaoPatrimonial,
  ReserveEvolutionPoint,
} from "@/types/domain";
import type { Link } from "@/types/hateoas";

type Editing = {
  id: string;
  item: Record<string, unknown>;
} | null;

type MovementPreset = {
  tipo?: MovimentoPatrimonial["tipo"];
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
  if (!meLink?.href) return loaded;

  const base = meLink.href.replace(/\/$/, "");
  return {
    ...loaded,
    self: loaded.self ?? { href: base, method: "GET" },
    create: loaded.create ?? { href: base, method: "POST" },
    movements: loaded.movements ?? { href: `${base}/movements`, method: "GET" },
    movementsCreate: loaded.movementsCreate ?? { href: `${base}/movements`, method: "POST" },
    reserveEvolution: loaded.reserveEvolution ?? { href: `${base}/reserve/evolution`, method: "GET" },
    migrationStatus: loaded.migrationStatus ?? { href: `${base}/migration-status`, method: "GET" },
    migrateLegacy: loaded.migrateLegacy ?? { href: `${base}/migrate-legacy`, method: "POST" },
  };
}

function formatMovementDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR").format(new Date(value));
}

export function PatrimonyManager() {
  const { links: meLinks } = useApiDiscovery();
  const patrimonyMeLink = meLinks?.[COLLECTION_REL.patrimony];
  const [positions, setPositions] = useState<PosicaoPatrimonial[]>([]);
  const [movements, setMovements] = useState<MovimentoPatrimonial[]>([]);
  const [evolution, setEvolution] = useState<ReserveEvolutionPoint[]>([]);
  const [reserveBalance, setReserveBalance] = useState(0);
  const [pendingMigration, setPendingMigration] = useState<LegacyReserveMigrationItem[]>([]);
  const [collectionLinks, setCollectionLinks] = useState<Record<string, Link>>({});
  const [loading, setLoading] = useState(true);
  const [creatingInvestment, setCreatingInvestment] = useState(false);
  const [creatingMovement, setCreatingMovement] = useState(false);
  const [movementPreset, setMovementPreset] = useState<MovementPreset>({});
  const [editingInvestment, setEditingInvestment] = useState<Editing>(null);
  const [editingMovement, setEditingMovement] = useState<Editing>(null);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");

  const mutationLinks = useMemo(
    () => bootstrapPatrimonyLinks(patrimonyMeLink, collectionLinks),
    [collectionLinks, patrimonyMeLink]
  );

  const canManage = Boolean(patrimonyMeLink?.href);
  const showInvestmentForm = creatingInvestment || Boolean(editingInvestment);
  const showMovementForm = creatingMovement || Boolean(editingMovement);
  const investmentFormRef = useRef<HTMLDivElement>(null);
  const movementFormRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (showInvestmentForm) {
      investmentFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [showInvestmentForm]);

  useEffect(() => {
    if (showMovementForm) {
      movementFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [showMovementForm]);

  const loadData = useCallback(async () => {
    if (!patrimonyMeLink) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const base = patrimonyMeLink.href.replace(/\/$/, "");
      const params = new URLSearchParams();
      if (appliedQuery.trim()) params.set("q", appliedQuery.trim());
      const href = params.size ? `${base}?${params.toString()}` : base;

      const [positionsResult, migrationResult, movementsResult, evolutionResult] = await Promise.all([
        fetchCollection<PosicaoPatrimonial>({ ...patrimonyMeLink, href }),
        fetchResource<{ pending: LegacyReserveMigrationItem[] }>({ href: `${base}/migration-status` }),
        fetchCollection<MovimentoPatrimonial>(
          linkWithQuery({ href: `${base}/movements`, method: "GET" }, { escopo: "RESERVA_EMERGENCIA" })
        ),
        fetchResource<{ saldoAtual: number; pontos: ReserveEvolutionPoint[] }>({ href: `${base}/reserve/evolution` }),
      ]);

      setPositions(positionsResult.data);
      setCollectionLinks(positionsResult.links);
      setPendingMigration(migrationResult?.data.pending ?? []);
      setMovements(movementsResult.data);
      setEvolution(evolutionResult?.data.pontos ?? []);
      setReserveBalance(evolutionResult?.data.saldoAtual ?? 0);
    } catch {
      notify({
        description: "Confira se a API está rodando e se a migration de patrimônio foi aplicada.",
        title: "Não foi possível carregar reservas e investimentos",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [appliedQuery, patrimonyMeLink]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const investmentPositions = useMemo(
    () =>
      positions.filter(
        (item) =>
          item.tipo === "OUTRO_INVESTIMENTO" &&
          (!appliedQuery.trim() || item.descricao.toLowerCase().includes(appliedQuery.trim().toLowerCase()))
      ),
    [appliedQuery, positions]
  );

  const investmentsTotal = useMemo(
    () => investmentPositions.reduce((sum, item) => sum + item.valor, 0),
    [investmentPositions]
  );

  const movementPagination = usePagination(movements, { screenKey: "patrimony-movements" });
  const investmentPagination = usePagination(investmentPositions, { screenKey: "patrimony-investments" });

  function openMovementCreate(preset: MovementPreset = {}) {
    setMovementPreset(preset);
    setCreatingMovement(true);
    setEditingMovement(null);
  }

  function closeMovementForm() {
    setCreatingMovement(false);
    setMovementPreset({});
    setEditingMovement(null);
  }

  function openInvestmentCreate() {
    setCreatingInvestment(true);
    setEditingInvestment(null);
  }

  function closeInvestmentForm() {
    setCreatingInvestment(false);
    setEditingInvestment(null);
  }

  async function submitMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const toastId = "patrimony-movement-submit";
    notify({ id: toastId, title: editingMovement ? "Atualizando..." : "Salvando...", type: "loading" });

    const payload = {
      ...formToObject(event.currentTarget),
      escopo: "RESERVA_EMERGENCIA",
    };

    const movementLink = editingMovement
      ? {
          href: `${mutationLinks.movements?.href?.replace(/\/$/, "")}/${editingMovement.id}`,
          method: "PUT" as const,
        }
      : mutationLinks.movementsCreate;

    if (!movementLink?.href) {
      notify({
        description: "Reinicie a API e recarregue a página.",
        id: toastId,
        title: "Não foi possível salvar",
        type: "error",
      });
      return;
    }

    try {
      await followLink(movementLink, payload);
      event.currentTarget.reset();
      closeMovementForm();
      await loadData();
      notify({ id: toastId, title: editingMovement ? "Movimento atualizado" : "Movimento registrado", type: "success" });
    } catch {
      notify({
        description: "Revise os campos e tente novamente. Retiradas não podem deixar o saldo negativo.",
        id: toastId,
        title: "Não foi possível salvar",
        type: "error",
      });
    }
  }

  async function submitInvestment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const toastId = "patrimony-investment-submit";
    notify({ id: toastId, title: editingInvestment ? "Atualizando..." : "Salvando...", type: "loading" });

    const payload = {
      ...formToObject(event.currentTarget),
      tipo: "OUTRO_INVESTIMENTO",
    };
    const mutationLink = editingInvestment
      ? itemCrudLinks(mutationLinks, editingInvestment.id).update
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
      closeInvestmentForm();
      await loadData();
      notify({
        id: toastId,
        title: editingInvestment ? "Investimento atualizado" : "Investimento cadastrado",
        type: "success",
      });
    } catch {
      notify({
        description: "Revise os campos e tente novamente.",
        id: toastId,
        title: "Não foi possível salvar",
        type: "error",
      });
    }
  }

  async function removeMovement(id: string) {
    const deleteLink = {
      href: `${mutationLinks.movements?.href?.replace(/\/$/, "")}/${id}`,
      method: "DELETE" as const,
    };

    try {
      await followLink(deleteLink);
      closeMovementForm();
      await loadData();
      notify({ title: "Movimento removido", type: "success" });
    } catch {
      notify({ title: "Não foi possível remover", type: "error" });
    }
  }

  async function removeInvestment(id: string) {
    const deleteLink = itemCrudLinks(mutationLinks, id).delete;
    if (!deleteLink) return;

    try {
      await followLink(deleteLink);
      closeInvestmentForm();
      await loadData();
      notify({ title: "Investimento removido", type: "success" });
    } catch {
      notify({ title: "Não foi possível remover", type: "error" });
    }
  }

  async function migrateLegacy(items: Array<{ posicaoId: string; data: string }>) {
    const migrateLink = mutationLinks.migrateLegacy;
    if (!migrateLink) return;

    try {
      await followLink(migrateLink, { items });
      await loadData();
      notify({ title: "Histórico inicial registrado", type: "success" });
    } catch {
      notify({ title: "Não foi possível migrar o saldo", type: "error" });
    }
  }

  const movementFormEditing =
    editingMovement?.item ?? (creatingMovement ? { tipo: movementPreset.tipo ?? "APORTE" } : null);
  const investmentFormEditing =
    editingInvestment?.item ?? (creatingInvestment ? { tipo: "OUTRO_INVESTIMENTO" } : null);
  const isInitialLoad = loading && !movements.length && !positions.length;

  if (isInitialLoad && !showInvestmentForm && !showMovementForm) {
    return <PatrimonyPageSkeleton />;
  }

  return (
    <div className="grid gap-5">
      <PageHeader
        description="Registre aportes e retiradas da reserva e acompanhe a evolução do patrimônio."
        eyebrow="Patrimônio"
        title="Reserva & investimentos"
      />

      {!canManage ? (
        <div className="rounded-[var(--finansee-radius-lg)] border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
          Não foi possível conectar à API de patrimônio. Reinicie a API (`npm run dev:api`) e recarregue a página.
        </div>
      ) : null}

      {pendingMigration.length ? (
        <ReserveMigrationPanel onMigrate={migrateLegacy} pending={pendingMigration} />
      ) : null}

      <section className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <PiggyBank size={16} />
              Reserva de emergência
            </div>
            <div className="mt-1 text-3xl font-bold tracking-tight">{formatCurrency(reserveBalance)}</div>
          </div>
          {canManage ? (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => openMovementCreate({ tipo: "APORTE" })} type="button">
                <ArrowUpRight size={16} />
                Registrar aporte
              </Button>
              <Button onClick={() => openMovementCreate({ tipo: "RETIRADA" })} type="button" variant="secondary">
                <ArrowDownLeft size={16} />
                Registrar retirada
              </Button>
            </div>
          ) : null}
        </div>

        <Card className="gap-0 border border-border p-0 ring-0">
          <div className="border-b border-border px-5 py-4">
            <h2 className="m-0 text-base font-bold text-foreground">Evolução da reserva</h2>
            <p className="mt-1 text-sm text-muted-foreground">Últimos 12 meses com base nos aportes e retiradas.</p>
          </div>
          <div className="px-5 py-4">
            <ReserveEvolutionChart data={evolution} />
          </div>
        </Card>

        {showMovementForm ? (
          <div ref={movementFormRef}>
            <Card className="gap-0 border border-border p-0 ring-0">
              <div className="flex items-start gap-3 border-b border-border px-5 py-4">
                <div className="min-w-0 flex-1">
                  <h2 className="m-0 text-base font-bold text-foreground">
                    {editingMovement ? "Editar movimento" : "Novo movimento"}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Cada aporte ou retirada atualiza o saldo e o gráfico de evolução.
                  </p>
                </div>
                <IconButton label="Fechar formulário" onClick={closeMovementForm} type="button" variant="secondary">
                  <X size={18} />
                </IconButton>
              </div>
              <div className="px-5 py-4">
                <PatrimonyMovementForm
                  editing={movementFormEditing}
                  onCancel={closeMovementForm}
                  onSubmit={submitMovement}
                />
              </div>
            </Card>
          </div>
        ) : null}

        <CrudPanel
          canCreate={canManage}
          filtering={loading}
          hasActiveFilters={false}
          onClear={() => undefined}
          onCreate={() => openMovementCreate({ tipo: "APORTE" })}
          onFilter={() => undefined}
          onQueryChange={() => undefined}
          pagination={toCrudPagination(movementPagination)}
          query=""
          title="Movimentos da reserva"
        >
          {!movementPagination.pageItems.length ? (
            <EmptyTableState message="Nenhum aporte ou retirada registrado ainda." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableCell>Data</TableCell>
                  <TableCell>Descrição</TableCell>
                  <TableCell>Tipo</TableCell>
                  <TableCell>Valor</TableCell>
                  <TableCell className="w-[1%]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {movementPagination.pageItems.map((item) => (
                  <TableRow key={item.id}>
                    <TextCell>{formatMovementDate(item.data)}</TextCell>
                    <DescriptionCell title={item.descricao} />
                    <TextCell>{patrimonyMovementTypeLabel(item.tipo)}</TextCell>
                    <MoneyCell
                      tone={item.tipo === "RETIRADA" ? "negative" : "positive"}
                      value={item.tipo === "RETIRADA" ? -item.valor : item.valor}
                    />
                    <ActionsCell
                      onDelete={item.tipo === "AJUSTE_INICIAL" ? undefined : () => removeMovement(item.id)}
                      onEdit={
                        item.tipo === "AJUSTE_INICIAL"
                          ? undefined
                          : () => {
                              setCreatingMovement(false);
                              setEditingMovement({ id: item.id, item: item as unknown as Record<string, unknown> });
                            }
                      }
                    />
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CrudPanel>
      </section>

      <section className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <TrendingUp size={16} />
              Outros investimentos
            </div>
            <div className="mt-1 text-2xl font-bold tracking-tight">{formatCurrency(investmentsTotal)}</div>
          </div>
          {canManage ? (
            <Button onClick={openInvestmentCreate} type="button" variant="secondary">
              <Plus size={16} />
              Cadastrar investimento
            </Button>
          ) : null}
        </div>

        {showInvestmentForm ? (
          <div ref={investmentFormRef}>
            <Card className="gap-0 border border-border p-0 ring-0">
              <div className="flex items-start gap-3 border-b border-border px-5 py-4">
                <div className="min-w-0 flex-1">
                  <h2 className="m-0 text-base font-bold text-foreground">
                    {editingInvestment ? "Editar investimento" : "Novo investimento"}
                  </h2>
                </div>
                <IconButton label="Fechar formulário" onClick={closeInvestmentForm} type="button" variant="secondary">
                  <X size={18} />
                </IconButton>
              </div>
              <div className="px-5 py-4">
                <PatrimonyForm
                  editing={investmentFormEditing}
                  onCancel={closeInvestmentForm}
                  onSubmit={submitInvestment}
                />
              </div>
            </Card>
          </div>
        ) : null}

        <CrudPanel
          canCreate={canManage}
          filtering={loading}
          hasActiveFilters={Boolean(appliedQuery)}
          onClear={() => {
            setQuery("");
            setAppliedQuery("");
          }}
          onCreate={openInvestmentCreate}
          onFilter={() => setAppliedQuery(query)}
          onQueryChange={setQuery}
          pagination={toCrudPagination(investmentPagination)}
          query={query}
          title="Posições de investimento"
        >
          {!investmentPagination.pageItems.length ? (
            <EmptyTableState message="Nenhum investimento cadastrado ainda." />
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
                {investmentPagination.pageItems.map((item) => (
                  <TableRow key={item.id}>
                    <DescriptionCell title={item.descricao} />
                    <TextCell>{patrimonyTypeLabel(item.tipo)}</TextCell>
                    <MoneyCell value={item.valor} />
                    <ActionsCell
                      onDelete={() => removeInvestment(item.id)}
                      onEdit={() => {
                        setCreatingInvestment(false);
                        setEditingInvestment({ id: item.id, item: item as unknown as Record<string, unknown> });
                      }}
                    />
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CrudPanel>
      </section>
    </div>
  );
}
