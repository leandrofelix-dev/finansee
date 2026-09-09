import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, Plus } from "lucide-react";
import { followLink, ApiError } from "@/lib/api-client";
import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { notify } from "@/components/organismos/AppToast";
import { Button } from "@/components/atoms/Button";
import { CrudPanel, type CrudPanelPagination } from "@/components/moleculas/CrudPanel";
import { FormScreen } from "@/components/moleculas/FormScreen";
import { PatrimonyForm } from "@/components/moleculas/forms/PatrimonyForm";
import { PatrimonyMovementForm } from "@/components/moleculas/forms/PatrimonyMovementForm";
import { PageHeader } from "@/components/moleculas/PageHeader";
import { MonthlyPatrimonyAporteCard } from "@/components/moleculas/MonthlyPatrimonyAporteCard";
import { PatrimonyMovementTypeCell } from "@/components/moleculas/PatrimonyMovementTypeBadge";
import { PatrimonyPageSkeleton } from "@/components/moleculas/PageSkeletons";
import {
  ActionsCell,
  DescriptionCell,
  EmptyTableState,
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
import { InvestmentsCompositionChart } from "@/components/organismos/dashboard/InvestmentsCompositionChart";
import { ReserveEvolutionChart } from "@/components/organismos/dashboard/ReserveEvolutionChart";
import { PatrimonyOverviewHeader } from "@/components/organismos/dashboard/PatrimonyOverviewHeader";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";
import {
  COLLECTION_REL,
  fetchCollection,
  fetchResource,
  itemCrudLinks,
  linkWithQuery,
} from "@/lib/hateoas-helpers";
import { patrimonyTypeLabel } from "@/lib/patrimony-labels";
import type { PatrimonyView } from "@/lib/patrimony-views";
import { formatDate } from "@/lib/format";
import { usePagination } from "@/hooks/usePagination";
import type {
  MovimentoPatrimonial,
  PosicaoPatrimonial,
  ReserveEvolutionPoint,
} from "@/types/domain";
import type { Link } from "@/types/hateoas";

function initialPatrimonyView(): PatrimonyView {
  const view = new URLSearchParams(window.location.search).get("view");
  return view === "investments" ? "investments" : "reserve";
}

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

function formatSubmitError(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    const fieldMessages = error.problem.errors?.map((item) => item.message).filter(Boolean);
    if (fieldMessages?.length) {
      return fieldMessages.join(" ");
    }
    return error.message || fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function buildMovementPayload(form: HTMLFormElement) {
  const raw = formToObject(form);
  const valor = Number.parseFloat(String(raw.valor ?? "").replace(",", "."));
  const descricao = String(raw.descricao ?? "").trim();
  const data = String(raw.data ?? "");
  const tipo = String(raw.tipo ?? "APORTE");

  if (!data) {
    throw new Error("Informe a data do movimento.");
  }

  if (!Number.isFinite(valor) || valor <= 0) {
    throw new Error("Informe um valor maior que zero.");
  }

  if (!descricao) {
    throw new Error("Informe uma descrição.");
  }

  if (tipo !== "APORTE" && tipo !== "RETIRADA") {
    throw new Error("Tipo de movimento inválido.");
  }

  return {
    escopo: "RESERVA_EMERGENCIA",
    tipo,
    valor,
    data,
    descricao,
  };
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
  };
}

function formatMovementDate(value: string) {
  return formatDate(value);
}

export function PatrimonyManager() {
  const { links: meLinks } = useApiDiscovery();
  const [searchParams, setSearchParams] = useSearchParams();
  const patrimonyMeLink = meLinks?.[COLLECTION_REL.patrimony];
  const [positions, setPositions] = useState<PosicaoPatrimonial[]>([]);
  const [movements, setMovements] = useState<MovimentoPatrimonial[]>([]);
  const [evolution, setEvolution] = useState<ReserveEvolutionPoint[]>([]);
  const [reserveBalance, setReserveBalance] = useState(0);
  const [collectionLinks, setCollectionLinks] = useState<Record<string, Link>>({});
  const [loading, setLoading] = useState(true);
  const [creatingInvestment, setCreatingInvestment] = useState(false);
  const [creatingMovement, setCreatingMovement] = useState(false);
  const [movementPreset, setMovementPreset] = useState<MovementPreset>({});
  const [editingInvestment, setEditingInvestment] = useState<Editing>(null);
  const [editingMovement, setEditingMovement] = useState<Editing>(null);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [activeView, setActiveView] = useState<PatrimonyView>(initialPatrimonyView);

  const mutationLinks = useMemo(
    () => bootstrapPatrimonyLinks(patrimonyMeLink, collectionLinks),
    [collectionLinks, patrimonyMeLink]
  );

  const canManage = Boolean(patrimonyMeLink?.href);
  const showInvestmentForm = creatingInvestment || Boolean(editingInvestment);
  const showMovementForm = creatingMovement || Boolean(editingMovement);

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

      const [positionsResult, movementsResult, evolutionResult] = await Promise.all([
        fetchCollection<PosicaoPatrimonial>({ ...patrimonyMeLink, href }),
        fetchCollection<MovimentoPatrimonial>(
          linkWithQuery({ href: `${base}/movements`, method: "GET" }, { escopo: "RESERVA_EMERGENCIA" })
        ),
        fetchResource<{ saldoAtual: number; pontos: ReserveEvolutionPoint[] }>({ href: `${base}/reserve/evolution` }),
      ]);

      setPositions(positionsResult.data);
      setCollectionLinks(positionsResult.links);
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

  useEffect(() => {
    if (searchParams.get("create") !== "1") {
      return;
    }

    if (activeView === "investments") {
      setCreatingInvestment(true);
      setEditingInvestment(null);
    } else {
      setMovementPreset({ tipo: "APORTE" });
      setCreatingMovement(true);
      setEditingMovement(null);
    }

    const next = new URLSearchParams(searchParams);
    next.delete("create");
    setSearchParams(next, { replace: true });
  }, [activeView, searchParams, setSearchParams]);

  function switchView(view: PatrimonyView) {
    setActiveView(view);
    if (view === "reserve") {
      closeInvestmentForm();
    } else {
      closeMovementForm();
    }
  }

  async function submitMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const toastId = "patrimony-movement-submit";
    notify({ id: toastId, title: editingMovement ? "Atualizando..." : "Salvando...", type: "loading" });

    const payload = buildMovementPayload(form);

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
      form.reset();
      closeMovementForm();
      await loadData();
      notify({ id: toastId, title: editingMovement ? "Movimento atualizado" : "Movimento registrado", type: "success" });
    } catch (error) {
      notify({
        description: formatSubmitError(
          error,
          "Não foi possível salvar o movimento. Revise os campos e tente novamente."
        ),
        id: toastId,
        title: "Não foi possível salvar",
        type: "error",
      });
    }
  }

  async function submitInvestment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const toastId = "patrimony-investment-submit";
    notify({ id: toastId, title: editingInvestment ? "Atualizando..." : "Salvando...", type: "loading" });

    const payload = {
      ...formToObject(form),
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
      form.reset();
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
        description={
          activeView === "reserve"
            ? "Quanto já está guardado, quanto sai da conta todo mês e o histórico de movimentos."
            : "Quanto já está aplicado, quanto sai da conta todo mês e as posições cadastradas."
        }
        eyebrow="Patrimônio"
        title="Reserva & investimentos"
      />

      {!canManage ? (
        <div className="rounded-[var(--finansee-radius-lg)] border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
          Não foi possível conectar à API de patrimônio. Reinicie a API (`npm run dev:api`) e recarregue a página.
        </div>
      ) : null}

      <PatrimonyOverviewHeader
        actions={
          canManage
            ? (slide) =>
                slide === "reserve" ? (
                  <>
                    <Button
                      className={dashboardStyles.balanceActionPrimary}
                      onClick={() => openMovementCreate({ tipo: "APORTE" })}
                      type="button"
                    >
                      <ArrowUpRight size={16} />
                      Registrar aporte
                    </Button>
                    <Button
                      className={dashboardStyles.balanceActionSecondary}
                      onClick={() => openMovementCreate({ tipo: "RETIRADA" })}
                      type="button"
                    >
                      <ArrowDownLeft size={16} />
                      Registrar retirada
                    </Button>
                  </>
                ) : (
                  <Button className={dashboardStyles.balanceActionPrimary} onClick={openInvestmentCreate} type="button">
                    <Plus size={16} />
                    Cadastrar investimento
                  </Button>
                )
            : undefined
        }
        investmentsAmount={investmentsTotal}
        onViewChange={switchView}
        reserveAmount={reserveBalance}
        view={activeView}
      />

      <MonthlyPatrimonyAporteCard />

      {activeView === "reserve" ? (
      <section className="grid gap-4">
        <article className={dashboardStyles.card}>
          <div className={dashboardStyles.cardHeader}>
            <h2 className={dashboardStyles.cardTitle}>Evolução da reserva</h2>
            <span className={dashboardStyles.cardMeta}>Por movimento · últimos 12 meses</span>
          </div>
          <div className={dashboardStyles.cardBody}>
            <ReserveEvolutionChart data={evolution} />
          </div>
        </article>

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
                    <PatrimonyMovementTypeCell tipo={item.tipo} />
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
      ) : (
      <section className="grid gap-4">
        <article className={dashboardStyles.card}>
          <div className={dashboardStyles.cardHeader}>
            <h2 className={dashboardStyles.cardTitle}>Composição dos investimentos</h2>
            <span className={dashboardStyles.cardMeta}>Por posição cadastrada</span>
          </div>
          <div className={dashboardStyles.cardBody}>
            <InvestmentsCompositionChart data={investmentPositions} />
          </div>
        </article>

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
      )}

      {showMovementForm ? (
        <FormScreen
          onBack={closeMovementForm}
          sheetMobile
          title={movementFormEditing ? "Editar movimento" : "Novo movimento"}
        >
          <PatrimonyMovementForm
            editing={movementFormEditing}
            onCancel={closeMovementForm}
            onSubmit={submitMovement}
          />
        </FormScreen>
      ) : null}

      {showInvestmentForm ? (
        <FormScreen
          onBack={closeInvestmentForm}
          sheetMobile
          title={investmentFormEditing ? "Editar investimento" : "Novo investimento"}
        >
          <PatrimonyForm
            editing={investmentFormEditing}
            onCancel={closeInvestmentForm}
            onSubmit={submitInvestment}
          />
        </FormScreen>
      ) : null}
    </div>
  );
}
