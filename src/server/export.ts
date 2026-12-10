import 'server-only';
import { categoryLabel } from '@/features/records/categories';
import { toCsv } from '@/features/export/csv';
import { getProfile } from '@/server/profile';
import { listHoldings, listLiabilities } from '@/server/records';
import {
  getSnapshot,
  listPayments,
  listYears,
  readCalculation,
  type ZakatYearRow,
} from '@/server/years';

/** Version of the JSON export format. Bump on any breaking change (ADR 0009). */
export const EXPORT_FORMAT = 'zakath-app-export/1';

/** Everything stored for a user, decrypted, as one JSON document. */
export async function exportAll(user: { id: string; name: string; email: string }) {
  const [profile, holdings, liabilities, years] = await Promise.all([
    getProfile(user.id),
    listHoldings(user.id, { includeArchived: true }),
    listLiabilities(user.id, { includeArchived: true }),
    listYears(user.id),
  ]);
  return {
    format: EXPORT_FORMAT,
    exportedAt: new Date().toISOString(),
    account: { name: user.name, email: user.email },
    profile: profile
      ? {
          country: profile.country,
          baseCurrency: profile.baseCurrency,
          hawlDate: {
            calendar: 'islamic-umalqura',
            month: profile.hawlMonth,
            day: profile.hawlDay,
          },
          remindersEnabled: profile.remindersEnabled,
        }
      : null,
    holdings,
    liabilities,
    years: await Promise.all(
      years.map(async (year) => ({
        hijriYear: year.hijriYear,
        hawlDate: year.hawlDate,
        baseCurrency: year.baseCurrency,
        status: year.status,
        reviewedAt: year.reviewedAt,
        snapshot: await getSnapshot(user.id, year.id),
        calculation: (await readCalculation(user.id, year)) ?? null,
        payments: await listPayments(user.id, year.id),
      })),
    ),
  };
}

/** One Zakat year as a CSV: confirmed items, then payments. */
export async function exportYearCsv(userId: string, year: ZakatYearRow): Promise<string> {
  const [snapshot, payments] = await Promise.all([
    getSnapshot(userId, year.id),
    listPayments(userId, year.id),
  ]);
  return toCsv([
    ['Zakat year', `${year.hijriYear} AH`, 'Zakat year date', year.hawlDate],
    [],
    ['Section', 'Type', 'Name', 'Amount', 'Unit', 'Change'],
    ...snapshot.map((s) => [
      s.recordType === 'holding' ? 'Owned' : 'Owed',
      categoryLabel(s.category),
      s.label,
      s.kind === 'weight' ? s.grams : s.amount,
      s.kind === 'weight' ? 'g' : s.currency,
      s.change,
    ]),
    [],
    ['Payment date', 'Amount', 'Currency', 'Note'],
    ...payments.map((p) => [p.paidOn, p.amount, p.currency, p.note]),
  ]);
}
