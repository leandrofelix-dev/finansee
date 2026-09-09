export type MinimumWageQuote = {
  valor: number;
  consultadoEm: string;
  vigencia: string | null;
  fonte: string;
  fallback: boolean;
};

const BCB_SGS_URL =
  "https://api.bcb.gov.br/dados/serie/bcdata.sgs.1619/dados/ultimos/1?formato=json";
const SOURCE = "Banco Central do Brasil — SGS 1619 (salário mínimo)";
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
/** Decreto/Lei do salário mínimo de 2026, usado só se a consulta ao BCB falhar. */
export const FALLBACK_MINIMUM_WAGE = 1621;
const FALLBACK_VIGENCIA = "01/01/2026";

type CacheEntry = { quote: MinimumWageQuote; expiresAt: number };

let cache: CacheEntry | null = null;

export function clearMinimumWageCache() {
  cache = null;
}

function parseBcbPayload(payload: unknown, fetchedAt: Date): MinimumWageQuote | null {
  if (!Array.isArray(payload) || payload.length === 0) {
    return null;
  }

  const row = payload[payload.length - 1] as { data?: unknown; valor?: unknown };
  const valor = Number.parseFloat(String(row.valor ?? "").replace(",", "."));
  if (!Number.isFinite(valor) || valor <= 0) {
    return null;
  }

  const vigencia = typeof row.data === "string" && row.data.trim() ? row.data.trim() : null;

  return {
    valor,
    consultadoEm: fetchedAt.toISOString(),
    vigencia,
    fonte: SOURCE,
    fallback: false,
  };
}

function fallbackQuote(fetchedAt: Date): MinimumWageQuote {
  return {
    valor: FALLBACK_MINIMUM_WAGE,
    consultadoEm: fetchedAt.toISOString(),
    vigencia: FALLBACK_VIGENCIA,
    fonte: `${SOURCE} — valor de referência (consulta indisponível)`,
    fallback: true,
  };
}

export async function fetchMinimumWage(
  now = new Date(),
  fetchImpl: typeof fetch = fetch
): Promise<MinimumWageQuote> {
  if (cache && cache.expiresAt > now.getTime()) {
    return cache.quote;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetchImpl(BCB_SGS_URL, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`BCB HTTP ${response.status}`);
    }
    const quote = parseBcbPayload(await response.json(), now);
    if (!quote) {
      throw new Error("BCB payload inválido");
    }
    cache = { quote, expiresAt: now.getTime() + CACHE_TTL_MS };
    return quote;
  } catch {
    const quote = cache?.quote && !cache.quote.fallback ? cache.quote : fallbackQuote(now);
    cache = { quote, expiresAt: now.getTime() + CACHE_TTL_MS };
    return quote;
  } finally {
    clearTimeout(timeout);
  }
}
