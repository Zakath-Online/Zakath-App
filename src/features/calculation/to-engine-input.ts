import type {
  AssetEntry,
  CalculationInput,
  ExchangeRate,
  LiabilityEntry,
  MetalPrice,
} from '@zakath-online/engine';
import type { Holding, Liability } from '@/features/records/records';

/** Prices the user types in until a live price provider is integrated. */
export interface ManualPrices {
  /** Price of one gram of gold, in the base currency. */
  goldPerGram?: string;
  silverPerGram?: string;
  /** For each other currency: how much one unit is worth in the base currency. */
  rates: Record<string, string>;
}

export type HawlAnswer = 'yes' | 'no' | 'unsure';

export interface CalculationRequestInput {
  assessmentDate: string;
  baseCurrency: string;
  holdings: Holding[];
  liabilities: Liability[];
  prices: ManualPrices;
  hawl: HawlAnswer;
  /** When the prices were entered. */
  now: Date;
}

const MANUAL = 'manual-entry';

/**
 * Maps stored records and typed prices to the engine's input. Pure data mapping: no
 * arithmetic and no religious assumptions; the engine decides everything else.
 */
export function toEngineInput(req: CalculationRequestInput): CalculationInput {
  const asOf = req.now.toISOString();
  const source = { provider: MANUAL, retrievedAt: asOf };

  const assets: AssetEntry[] = req.holdings.map((h) => {
    const base = { id: h.id, category: h.category, ...(h.label ? { label: h.label } : {}) };
    if (h.kind === 'weight' && (h.category === 'gold' || h.category === 'silver')) {
      return { ...base, weight: { metal: h.category, grams: h.grams ?? '0' } };
    }
    return { ...base, value: { amount: h.amount ?? '0', currency: h.currency } };
  });

  const liabilities: LiabilityEntry[] = req.liabilities.map((l) => ({
    id: l.id,
    category: l.category,
    ...(l.label ? { label: l.label } : {}),
    value: { amount: l.amount, currency: l.currency },
  }));

  const metalPrices: MetalPrice[] = [];
  if (req.prices.goldPerGram) {
    metalPrices.push({
      metal: 'gold',
      pricePerGram: req.prices.goldPerGram,
      currency: req.baseCurrency,
      asOf,
      source,
    });
  }
  if (req.prices.silverPerGram) {
    metalPrices.push({
      metal: 'silver',
      pricePerGram: req.prices.silverPerGram,
      currency: req.baseCurrency,
      asOf,
      source,
    });
  }

  const exchangeRates: ExchangeRate[] = Object.entries(req.prices.rates)
    .filter(([currency, rate]) => currency !== req.baseCurrency && rate)
    .map(([currency, rate]) => ({ base: currency, quote: req.baseCurrency, rate, asOf, source }));

  return {
    assessmentDate: req.assessmentDate,
    baseCurrency: req.baseCurrency,
    assets,
    liabilities,
    metalPrices,
    exchangeRates,
    // "Not sure" is passed as undeclared: the engine reports that hawl is needed.
    ...(req.hawl === 'unsure' ? {} : { hawl: { userAttestsComplete: req.hawl === 'yes' } }),
  };
}

/** Currencies, other than the base, that need an exchange rate. */
export function foreignCurrencies(
  baseCurrency: string,
  holdings: Holding[],
  liabilities: Liability[],
): string[] {
  const all = [
    ...holdings.filter((h) => h.kind === 'value').map((h) => h.currency),
    ...liabilities.map((l) => l.currency),
  ];
  return [...new Set(all)].filter((c) => c !== baseCurrency).sort();
}

export function needsMetalPrice(holdings: Holding[], metal: 'gold' | 'silver'): boolean {
  return holdings.some((h) => h.category === metal && h.kind === 'weight');
}
