import { useCallback, useEffect, useState } from "react";
import { notify } from "@/components/organismos/AppToast";
import {
  COLLECTION_REL,
  fetchCollection,
  fetchResource,
  linkWithQuery,
} from "@/lib/hateoas-helpers";
import {
  emptyResourceFilters,
  filtersToQuery,
  type ResourceFilters,
} from "@/lib/collection-filters";
import type { Link } from "@/types/hateoas";
import {
  emptyCollectionLinks,
  emptyDashboardData,
  type Advice,
  type Cartao,
  type Categoria,
  type CollectionLinksState,
  type CompraParcelada,
  type CrudResource,
  type DashboardDataState,
  type DespesaFixa,
  type Divida,
  type Entrada,
  type Fatura,
  type Movimentacao,
  type MovimentoPatrimonial,
} from "@/types/domain";

export function useDashboardData(
  meLinks: Record<string, Link> | null,
  dashboardReferenceDate?: string
) {
  const [data, setData] = useState<DashboardDataState>(emptyDashboardData);
  const [collectionLinks, setCollectionLinks] = useState<CollectionLinksState>(emptyCollectionLinks);
  const [loading, setLoading] = useState(true);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [filteringResource, setFilteringResource] = useState<CrudResource | null>(null);
  const [appliedFilters, setAppliedFilters] = useState<Partial<Record<CrudResource, ResourceFilters>>>({});

  const loadResource = useCallback(
    async (resource: CrudResource, filter: ResourceFilters = emptyResourceFilters) => {
      if (!meLinks) return;

      setFilteringResource(resource);
      try {
        const collectionLink = meLinks[COLLECTION_REL[resource]];
        const query = filtersToQuery(resource, filter);
        const link =
          Object.keys(query).length > 0 ? linkWithQuery(collectionLink, query) : collectionLink;
        const result = await fetchCollection(link);

        setData((current) => {
          const next = { ...current };
          switch (resource) {
            case "cards":
              next.cards = result.data as Cartao[];
              break;
            case "categories":
              next.categories = result.data as Categoria[];
              break;
            case "incomes":
              next.incomes = result.data as Entrada[];
              break;
            case "fixed":
              next.fixedExpenses = result.data as DespesaFixa[];
              break;
            case "installments":
              next.installments = result.data as CompraParcelada[];
              break;
            case "transactions":
              next.transactions = result.data as Movimentacao[];
              break;
            case "debts":
              next.debts = result.data as Divida[];
              break;
            case "invoices":
              next.invoices = result.data as Fatura[];
              break;
          }
          return next;
        });
        setCollectionLinks((current) => ({ ...current, [resource]: result.links }));
        setAppliedFilters((current) => ({ ...current, [resource]: filter }));
      } catch {
        notify({
          description: "Verifique os filtros e tente novamente.",
          title: "Não foi possível filtrar os registros",
          type: "error",
        });
      } finally {
        setFilteringResource(null);
      }
    },
    [meLinks]
  );

  const loadAdvice = useCallback(
    async (referenceDate?: string) => {
      if (!meLinks?.dashboard) return;

      setAdviceLoading(true);
      try {
        const dashboardLink = referenceDate
          ? linkWithQuery(meLinks.dashboard, { referenceDate })
          : meLinks.dashboard;
        const adviceResponse = await fetchResource<Advice>(dashboardLink);
        setData((current) => ({
          ...current,
          advice: adviceResponse?.data ?? null,
        }));
      } catch {
        notify({
          description: "Não foi possível carregar o período selecionado.",
          title: "Erro ao atualizar o dashboard",
          type: "error",
        });
      } finally {
        setAdviceLoading(false);
      }
    },
    [meLinks]
  );

  const loadCollections = useCallback(async () => {
    if (!meLinks) return;

    const patrimonyLink = meLinks[COLLECTION_REL.patrimony];
    const movementsLink = patrimonyLink
      ? ({
          ...patrimonyLink,
          href: `${patrimonyLink.href.replace(/\/$/, "")}/movements`,
        } as Link)
      : null;

    const [cards, categories, incomes, fixedExpenses, installments, transactions, debts, invoices, reserveScope, investmentScope] =
      await Promise.all([
        fetchCollection<Cartao>(meLinks[COLLECTION_REL.cards]),
        fetchCollection<Categoria>(meLinks[COLLECTION_REL.categories]),
        fetchCollection<Entrada>(meLinks[COLLECTION_REL.incomes]),
        fetchCollection<DespesaFixa>(meLinks[COLLECTION_REL.fixed]),
        fetchCollection<CompraParcelada>(meLinks[COLLECTION_REL.installments]),
        fetchCollection<Movimentacao>(
          linkWithQuery(meLinks[COLLECTION_REL.transactions], { miscOnly: "true" })
        ),
        fetchCollection<Divida>(meLinks[COLLECTION_REL.debts]),
        fetchCollection<Fatura>(meLinks[COLLECTION_REL.invoices]),
        movementsLink
          ? fetchCollection<MovimentoPatrimonial>(
              linkWithQuery(movementsLink, { escopo: "RESERVA_EMERGENCIA" })
            ).catch(() => ({
              data: [] as MovimentoPatrimonial[],
              links: {},
            }))
          : Promise.resolve({ data: [] as MovimentoPatrimonial[], links: {} }),
        movementsLink
          ? fetchCollection<MovimentoPatrimonial>(
              linkWithQuery(movementsLink, { escopo: "OUTRO_INVESTIMENTO" })
            ).catch(() => ({
              data: [] as MovimentoPatrimonial[],
              links: {},
            }))
          : Promise.resolve({ data: [] as MovimentoPatrimonial[], links: {} }),
      ]);

    const reserveMovements = {
      data: [...reserveScope.data, ...investmentScope.data],
      links: reserveScope.links,
    };

    setData((current) => ({
      ...current,
      cards: cards.data,
      categories: categories.data,
      incomes: incomes.data,
      fixedExpenses: fixedExpenses.data,
      installments: installments.data,
      transactions: transactions.data,
      debts: debts.data,
      invoices: invoices.data,
      reserveMovements: reserveMovements.data,
    }));
    setCollectionLinks({
      cards: cards.links,
      categories: categories.links,
      incomes: incomes.links,
      fixed: fixedExpenses.links,
      installments: installments.links,
      transactions: transactions.links,
      debts: debts.links,
      invoices: invoices.links,
      patrimony: movementsLink ? reserveMovements.links : {},
    });
  }, [meLinks]);

  const loadData = useCallback(async () => {
    if (!meLinks) return;

    setLoading(true);
    try {
      await Promise.all([loadCollections(), loadAdvice(dashboardReferenceDate)]);
    } catch {
      notify({
        description: "Se o schema mudou, rode `npx prisma db push` na API (não use db:setup — ele apaga os dados). Depois recarregue a página.",
        title: "Não foi possível carregar os dados",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [dashboardReferenceDate, loadAdvice, loadCollections, meLinks]);

  useEffect(() => {
    if (!meLinks) return;

    setLoading(true);
    void loadCollections()
      .catch(() => {
        notify({
          description: "Se o schema mudou, rode `npx prisma db push` na API (não use db:setup — ele apaga os dados). Depois recarregue a página.",
          title: "Não foi possível carregar os dados",
          type: "error",
        });
      })
      .finally(() => setLoading(false));
  }, [loadCollections, meLinks]);

  useEffect(() => {
    if (!meLinks) return;
    void loadAdvice(dashboardReferenceDate);
  }, [dashboardReferenceDate, loadAdvice, meLinks]);

  return {
    adviceLoading,
    appliedFilters,
    collectionLinks,
    data,
    filteringResource,
    loadAdvice,
    loadData,
    loadResource,
    loading,
    setData,
    setCollectionLinks,
  };
}
