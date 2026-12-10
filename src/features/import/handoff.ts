import {
  ASSET_CATEGORIES,
  LIABILITY_CATEGORIES,
  type AssetCategory,
  type LiabilityCategory,
} from '@zakath-online/engine';
import { normalizeAmount } from '@/lib/amount';

/**
 * The hand-off from the account-free calculator on zakath.online. Zakath-Web puts this
 * payload, base64url-encoded JSON, in the URL fragment of /import. Fragments are never sent
 * to a server, so the figures stay in the browser until the user confirms the import.
 */
export const HANDOFF_VERSION = 1;
export const MAX_HANDOFF_ENTRIES = 100;

export interface HandoffEntry {
  category: string;
  label?: string;
  amount: string;
}

export interface HandoffPayload {
  v: number;
  currency: string;
  assets: HandoffEntry[];
  liabilities: HandoffEntry[];
}

export interface ImportedRecords {
  currency: string;
  holdings: { category: AssetCategory; label: string; amount: string }[];
  liabilities: { category: LiabilityCategory; label: string; amount: string }[];
}

export function encodeHandoff(payload: HandoffPayload): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeHandoff(encoded: string): unknown {
  try {
    const normalised = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(normalised + '='.repeat((4 - (normalised.length % 4)) % 4));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return undefined;
  }
}

function entries(value: unknown): HandoffEntry[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.every(
    (e) =>
      typeof e === 'object' &&
      e !== null &&
      typeof e.category === 'string' &&
      typeof e.amount === 'string' &&
      (e.label === undefined || typeof e.label === 'string'),
  )
    ? (value as HandoffEntry[])
    : undefined;
}

/** Validates a decoded payload. Returns undefined if anything in it is not acceptable. */
export function parseHandoff(
  value: unknown,
  currencies: readonly string[],
): ImportedRecords | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const p = value as Record<string, unknown>;
  const assets = entries(p.assets);
  const liabilities = entries(p.liabilities);
  if (p.v !== HANDOFF_VERSION || typeof p.currency !== 'string' || !assets || !liabilities) {
    return undefined;
  }
  if (
    !currencies.includes(p.currency) ||
    assets.length + liabilities.length > MAX_HANDOFF_ENTRIES
  ) {
    return undefined;
  }

  const holdings: ImportedRecords['holdings'] = [];
  for (const e of assets) {
    const amount = normalizeAmount(e.amount);
    if (!(ASSET_CATEGORIES as readonly string[]).includes(e.category) || !amount) return undefined;
    holdings.push({
      category: e.category as AssetCategory,
      label: (e.label ?? '').trim().slice(0, 80),
      amount,
    });
  }
  const debts: ImportedRecords['liabilities'] = [];
  for (const e of liabilities) {
    const amount = normalizeAmount(e.amount);
    if (!(LIABILITY_CATEGORIES as readonly string[]).includes(e.category) || !amount) {
      return undefined;
    }
    debts.push({
      category: e.category as LiabilityCategory,
      label: (e.label ?? '').trim().slice(0, 80),
      amount,
    });
  }
  return { currency: p.currency, holdings, liabilities: debts };
}
