import Link from 'next/link';
import { formatAmount } from '@/lib/amount';
import { categoryLabel } from './categories';

export interface RecordRow {
  id: string;
  category: string;
  label: string;
  value: string;
  updatedAt: Date;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

export function RecordTable({ rows, basePath }: { rows: RecordRow[]; basePath: string }) {
  return (
    <div className="overflow-x-auto rounded-card border border-sand bg-white/70">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-sand text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Item
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Recorded
            </th>
            <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">
              Updated
            </th>
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-sand last:border-0">
              <td className="px-4 py-3">
                <span className="font-medium text-ink">
                  {row.label || categoryLabel(row.category)}
                </span>
                {row.label && (
                  <span className="block text-muted">{categoryLabel(row.category)}</span>
                )}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">{row.value}</td>
              <td className="hidden px-4 py-3 text-muted sm:table-cell">
                {dateFormat.format(row.updatedAt)}
              </td>
              <td className="px-4 py-3 text-right">
                <Link href={`${basePath}/${row.id}`} className="text-emerald-700 underline">
                  Edit<span className="sr-only"> {row.label || categoryLabel(row.category)}</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function holdingValue(h: {
  kind: string;
  grams?: string;
  amount?: string;
  currency: string;
}) {
  return h.kind === 'weight'
    ? `${formatAmount(h.grams ?? '0')} g`
    : formatAmount(h.amount ?? '0', h.currency);
}
