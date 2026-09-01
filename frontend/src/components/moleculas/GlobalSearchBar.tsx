import { useApiDiscovery } from "@/context/ApiDiscoveryContext";
import { type SearchItem } from "@/context/DashboardNavigationContext";
import { apiGetCollection } from "@/lib/api-client";
import { linkWithQuery } from "@/lib/hateoas-helpers";
import {
  chartsLink,
  hrefForTab,
  incomeLinks,
  mainLinks,
  managementLinks,
  navSections,
  tabToHref,
  timelineLink,
  type DashboardTab,
  type NavLinkItem,
} from "@/lib/navigation";
import type { SearchResultMeta } from "@/lib/search-types";
import {
  applyGlobalSearchQuery,
  buildGlobalSearchUrl,
  clearGlobalSearchParams,
  readGlobalSearchParams,
} from "@/lib/global-search";
import { getCategoryIcon } from "@/lib/category-icons";
import { formatMonthYear } from "@/lib/format";
import {
  MetaBadge,
  SearchResultItemContent,
  searchResultItemClassName,
} from "@/components/moleculas/search-result-item";
import { cn } from "@/lib/utils";
import {
  CardTag,
  CategoryTag,
  debtStatusTone,
  invoiceStatusLabel,
  invoiceStatusTone,
} from "@/components/moleculas/TableColumns";
import {
  AlertCircle,
  ArrowDownLeft,
  BadgeDollarSign,
  CreditCard,
  LayoutDashboard,
  Loader2,
  Receipt,
  Search,
  ShoppingBag,
  Tag,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

type ApiSearchItem = {
  id: string;
  label: string;
  sublabel?: string;
  resource: string;
  resourceId: string;
  meta?: SearchResultMeta;
  _links: { self: { href: string } };
};

const resourceToTab: Record<string, DashboardTab> = {
  transactions: "transactions",
  categories: "categories",
  incomes: "incomes",
  cards: "cards",
  fixed: "fixed",
  installments: "installments",
  invoices: "invoices",
  debts: "debts",
};

const RESOURCE_TYPE_LABELS: Record<string, string> = {
  transactions: "Gasto avulso",
  categories: "Categoria",
  incomes: "Entrada",
  cards: "Cartão",
  fixed: "Gasto fixo",
  installments: "Parcelamento",
  invoices: "Fatura",
  debts: "Dívida",
  page: "Página",
};

const RESOURCE_ICONS: Record<string, LucideIcon> = {
  transactions: Receipt,
  categories: Tag,
  incomes: BadgeDollarSign,
  cards: CreditCard,
  fixed: WalletCards,
  installments: ShoppingBag,
  invoices: CreditCard,
  debts: AlertCircle,
  page: LayoutDashboard,
};

function hrefToTab(href: string): DashboardTab {
  const entry = Object.entries(tabToHref).find(([, path]) => path === href);
  if (entry) {
    return entry[0] as DashboardTab;
  }

  if (href.startsWith("/installments")) return "installments";
  if (href.startsWith("/calendar")) return "overview";
  if (href.startsWith("/charts")) return "overview";
  if (href.startsWith("/patrimony")) return "overview";
  if (href.startsWith("/profile")) return "overview";

  return "transactions";
}

function mapNavLink(item: NavLinkItem): SearchItem {
  return {
    id: `page-${item.href}`,
    label: item.label,
    resource: "page",
    tab: hrefToTab(item.href),
    href: item.href,
  };
}

const staticSearchItems: SearchItem[] = [
  ...mainLinks.map(mapNavLink),
  mapNavLink(chartsLink),
  mapNavLink(timelineLink),
  ...incomeLinks.map(mapNavLink),
  ...navSections.outcome.links.map(mapNavLink),
  ...navSections.creditCards.links.map(mapNavLink),
  ...managementLinks.map(mapNavLink),
];

function mapSearchItem(item: ApiSearchItem): SearchItem {
  const tab = resourceToTab[item.resource] ?? "transactions";

  return {
    id: item.id,
    label: item.label,
    sublabel: item.sublabel,
    tab,
    href: hrefForTab(tab),
    resourceId: item.resourceId,
    resource: item.resource,
    meta: item.meta,
  };
}

function filterStaticItems(query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  return staticSearchItems.filter((item) => item.label.toLowerCase().includes(normalized));
}

function mergeResults(apiResults: SearchItem[], staticResults: SearchItem[]) {
  const seen = new Set<string>();
  const merged: SearchItem[] = [];

  for (const item of [...staticResults, ...apiResults]) {
    const key = `${item.href}:${item.label}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }

  return merged.slice(0, 12);
}

function resolveSearchIcon(item: SearchItem): LucideIcon {
  if (item.resource === "transactions" && item.meta?.transactionType === "ENTRADA") {
    return ArrowDownLeft;
  }

  if (item.resource) {
    return RESOURCE_ICONS[item.resource] ?? Search;
  }

  return Search;
}

function resolveTypeLabel(item: SearchItem) {
  if (item.resource === "transactions" && item.meta?.transactionType === "ENTRADA") {
    return "Entrada";
  }

  if (item.resource) {
    return RESOURCE_TYPE_LABELS[item.resource] ?? item.sublabel ?? "Resultado";
  }

  return item.sublabel ?? "Resultado";
}

function SearchResultOption({ item }: { item: SearchItem }) {
  const Icon = resolveSearchIcon(item);
  const typeLabel = resolveTypeLabel(item);
  const showCategoryTag =
    item.meta?.category &&
    item.resource !== "categories" &&
    item.resource !== "cards";

  return (
    <SearchResultItemContent
      icon={Icon}
      title={item.label}
      meta={
        <>
          <MetaBadge>{typeLabel}</MetaBadge>

          {item.resource === "categories" && item.meta?.category ? (
            <CategoryTag
              color={item.meta.category.color}
              icon={getCategoryIcon(item.meta.category.icon)}
              name={item.meta.category.name}
            />
          ) : null}

          {showCategoryTag ? (
            <CategoryTag
              color={item.meta?.category?.color}
              icon={getCategoryIcon(item.meta?.category?.icon)}
              name={item.meta?.category?.name ?? ""}
            />
          ) : null}

          {item.meta?.card ? (
            <CardTag color={item.meta.card.color} name={item.meta.card.name} />
          ) : item.meta?.paymentMethod ? (
            <MetaBadge>{item.meta.paymentMethod}</MetaBadge>
          ) : null}

          {item.meta?.invoiceMonth ? (
            <MetaBadge>{formatMonthYear(item.meta.invoiceMonth.month, item.meta.invoiceMonth.year)}</MetaBadge>
          ) : null}

          {item.meta?.invoiceStatus ? (
            <MetaBadge tone={invoiceStatusTone(item.meta.invoiceStatus)}>
              {invoiceStatusLabel(item.meta.invoiceStatus)}
            </MetaBadge>
          ) : null}

          {item.meta?.debtPaid !== undefined ? (
            <MetaBadge tone={debtStatusTone(item.meta.debtPaid)}>
              {item.meta.debtPaid ? "Paga" : "Pendente"}
            </MetaBadge>
          ) : null}
        </>
      }
    />
  );
}

export function GlobalSearchBar({ autoFocus = false }: { autoFocus?: boolean } = {}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { links } = useApiDiscovery();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<number | null>(null);
  const skipUrlSyncRef = useRef(false);

  const urlSearch = readGlobalSearchParams(searchParams);
  const [query, setQuery] = useState(urlSearch.query);
  const [open, setOpen] = useState(false);
  const [apiResults, setApiResults] = useState<SearchItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const staticResults = useMemo(() => filterStaticItems(query), [query]);
  const results = useMemo(() => mergeResults(apiResults, staticResults), [apiResults, staticResults]);

  const runSearch = useCallback(
    async (normalized: string) => {
      const searchLink = links?.search;
      if (!searchLink?.href || !normalized) {
        setApiResults([]);
        return;
      }

      setSearching(true);
      try {
        const response = await apiGetCollection<ApiSearchItem>(
          linkWithQuery(searchLink, { q: normalized }).href
        );
        setApiResults(response.data.map(mapSearchItem));
      } catch {
        setApiResults([]);
      } finally {
        setSearching(false);
      }
    },
    [links?.search]
  );

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setOpen(true);
    setActiveIndex(-1);

    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }

    const normalized = value.trim();

    skipUrlSyncRef.current = true;
    setSearchParams(applyGlobalSearchQuery(searchParams, value), { replace: true });

    if (!normalized) {
      setApiResults([]);
      setSearching(false);
      return;
    }

    debounceRef.current = window.setTimeout(() => {
      void runSearch(normalized);
    }, 250);
  };

  const selectResult = useCallback(
    (item: SearchItem) => {
      skipUrlSyncRef.current = true;

      if (item.resourceId) {
        navigate(buildGlobalSearchUrl(item.href, item.label, item.resourceId));
        setQuery(item.label);
      } else {
        setSearchParams(clearGlobalSearchParams(searchParams), { replace: true });
        navigate(item.href);
        setQuery("");
      }

      setApiResults([]);
      setOpen(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
    },
    [navigate, searchParams, setSearchParams]
  );

  useEffect(() => {
    if (skipUrlSyncRef.current) {
      skipUrlSyncRef.current = false;
      return;
    }

    setQuery(urlSearch.query);
    if (urlSearch.query) {
      setOpen(false);
    }
  }, [urlSearch.query]);

  useEffect(() => {
    if (!autoFocus) {
      return;
    }

    inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const showPanel = open && (query.trim().length > 0 || searching);

  return (
    <div ref={containerRef} className="relative flex min-w-0 flex-1 items-center">
      <Search
        aria-hidden
        className="pointer-events-none absolute left-4 z-10 text-muted-foreground md:text-foreground/70"
        size={18}
      />
      <input
        ref={inputRef}
        aria-autocomplete="list"
        aria-controls="global-search-results"
        aria-expanded={showPanel}
        autoComplete="off"
        className={cn(
          "flex h-11 w-full min-w-0 cursor-text rounded-full border-0 bg-[var(--finansee-surface-elevated)] py-2 pl-11 pr-14 text-sm outline-none",
          "placeholder:font-normal placeholder:text-muted-foreground",
          "transition-colors duration-150",
          "focus-visible:ring-2 focus-visible:ring-primary/30",
          "md:bg-[color-mix(in_srgb,var(--finansee-surface-elevated)_90%,var(--finansee-text)_10%)]",
          "md:ring-1 md:ring-inset md:ring-[color-mix(in_srgb,var(--finansee-text)_14%,transparent)]",
          "md:hover:bg-[color-mix(in_srgb,var(--finansee-surface-elevated)_84%,var(--finansee-text)_16%)]",
          "md:focus-visible:ring-primary/35"
        )}
        id="global-search-input"
        placeholder="Buscar transações, categorias..."
        role="combobox"
        type="search"
        value={query}
        onChange={(event) => handleQueryChange(event.target.value)}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
            setActiveIndex(-1);
            inputRef.current?.blur();
            return;
          }

          if (!showPanel || results.length === 0) return;

          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((current) => (current + 1) % results.length);
          }

          if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((current) => (current <= 0 ? results.length - 1 : current - 1));
          }

          if (event.key === "Enter" && activeIndex >= 0) {
            event.preventDefault();
            const item = results[activeIndex];
            if (item) selectResult(item);
          }
        }}
      />
      <kbd className="pointer-events-none absolute right-4 hidden rounded-md border border-[color-mix(in_srgb,var(--finansee-text)_16%,transparent)] bg-[var(--finansee-surface)] px-1.5 py-0.5 text-[0.65rem] font-medium text-muted-foreground md:inline">
        Ctrl K
      </kbd>

      {showPanel ? (
        <div
          className="absolute top-[calc(100%+8px)] z-50 max-h-80 w-full overflow-hidden rounded-[var(--finansee-radius-lg)] border border-[var(--finansee-border)] bg-popover shadow-lg"
          id="global-search-results"
          role="listbox"
        >
          <div className="max-h-80 overflow-y-auto p-1">
            {searching ? (
              <div className="flex items-center gap-2 px-3 py-4 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Buscando...
              </div>
            ) : null}

            {!searching && results.length === 0 ? (
              <p className="m-0 px-3 py-4 text-sm text-muted-foreground">Nenhum resultado encontrado.</p>
            ) : null}

            {!searching && results.length > 0
              ? results.map((item, index) => (
                  <button
                    key={item.id}
                    aria-selected={index === activeIndex}
                    className={searchResultItemClassName(index === activeIndex)}
                    role="option"
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => selectResult(item)}
                  >
                    <SearchResultOption item={item} />
                  </button>
                ))
              : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
