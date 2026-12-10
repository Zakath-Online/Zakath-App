import type { AssetCategory, LiabilityCategory } from '@zakath-online/engine';

/**
 * Presentation metadata for engine categories. Descriptions say what a category *contains*,
 * never how it is treated. Treatment comes only from a reviewed methodology.
 */
export interface CategoryInfo<C extends string> {
  id: C;
  label: string;
  description: string;
  /** Example placeholder for the entry label field. */
  example: string;
}

export const ASSET_CATEGORY_INFO: readonly CategoryInfo<AssetCategory>[] = [
  {
    id: 'cash_and_savings',
    label: 'Cash and savings',
    description: 'Cash at home and balances in current, savings and deposit accounts.',
    example: 'e.g. Savings account',
  },
  {
    id: 'gold',
    label: 'Gold',
    description: 'Gold you own, entered at its current market value.',
    example: 'e.g. Gold bangles',
  },
  {
    id: 'silver',
    label: 'Silver',
    description: 'Silver you own, entered at its current market value.',
    example: 'e.g. Silver coins',
  },
  {
    id: 'shares_and_investments',
    label: 'Shares and investments',
    description: 'Listed shares, unit trusts, funds and similar holdings, at current value.',
    example: 'e.g. CSE share portfolio',
  },
  {
    id: 'cryptocurrency',
    label: 'Cryptocurrency',
    description: 'Digital assets you hold, at current market value.',
    example: 'e.g. Exchange wallet',
  },
  {
    id: 'business_assets',
    label: 'Business assets',
    description: 'Stock in trade and other assets held by a business you own.',
    example: 'e.g. Shop inventory',
  },
  {
    id: 'receivables',
    label: 'Money owed to you',
    description: 'Loans you have given or payments you expect to receive.',
    example: 'e.g. Loan to a relative',
  },
];

export const LIABILITY_CATEGORY_INFO: readonly CategoryInfo<LiabilityCategory>[] = [
  {
    id: 'debt_due_now',
    label: 'Debts due now',
    description: 'Amounts you currently owe and must repay now.',
    example: 'e.g. Personal loan',
  },
  {
    id: 'debt_instalment_upcoming',
    label: 'Upcoming instalments',
    description: 'Instalments on longer-term debts, such as a home or vehicle loan.',
    example: 'e.g. Next 12 months of a home loan',
  },
  {
    id: 'business_payables',
    label: 'Business payables',
    description: 'Amounts your business owes to suppliers and others.',
    example: 'e.g. Supplier invoices',
  },
  {
    id: 'unpaid_bills',
    label: 'Unpaid bills',
    description: 'Utility, tax or other bills that are due and unpaid.',
    example: 'e.g. Electricity bill',
  },
  {
    id: 'other',
    label: 'Other liabilities',
    description: 'Anything you owe that does not fit above.',
    example: 'e.g. Unpaid wages',
  },
];

/** Currencies offered in the preview. ISO 4217 codes the engine knows minor units for. */
export const SUPPORTED_CURRENCIES = [
  'LKR',
  'USD',
  'GBP',
  'EUR',
  'INR',
  'PKR',
  'BDT',
  'MYR',
  'AED',
  'SAR',
  'QAR',
  'KWD',
] as const;

export function categoryLabel(id: string): string {
  return [...ASSET_CATEGORY_INFO, ...LIABILITY_CATEGORY_INFO].find((c) => c.id === id)?.label ?? id;
}
