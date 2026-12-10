import type { CalculationResult, CategorySummary } from '@zakath-online/engine';
import { categoryLabel } from '@/features/records/categories';
import { describeIssue } from '@/features/records/issue-messages';
import { formatAmount } from '@/lib/amount';

const STATUS_TEXT: Record<CalculationResult['status'], string> = {
  computed: 'Calculated',
  below_nisab: 'Below the nisab threshold',
  hawl_not_complete: 'A full Zakat year has not passed',
  blocked: 'Cannot calculate yet',
};

export function CalculationResultView({
  result,
  summaries,
}: {
  result: CalculationResult;
  summaries: CategorySummary[];
}) {
  const currency = result.baseCurrency;
  const total = (value?: string) => (value ? formatAmount(value, currency) : 'Not available');
  return (
    <section aria-labelledby="result-heading" className="space-y-4" aria-live="polite">
      <h2 id="result-heading" className="text-2xl">
        {STATUS_TEXT[result.status]}
      </h2>
      {!result.authoritative && (
        <p className="text-sm text-gold-900">
          Not authoritative: this methodology has not completed scholarly review.
        </p>
      )}
      {result.issues.length > 0 && (
        <ul className="list-disc space-y-1 pl-6 text-sm">
          {[...new Set(result.issues.map(describeIssue))].map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
      {result.status === 'computed' && result.totals.zakatDue && (
        <p className="text-3xl font-semibold text-emerald-900">{total(result.totals.zakatDue)}</p>
      )}
      {summaries.length > 0 && (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {summaries.map((s) => (
            <div key={`${s.kind}:${s.category}`} className="flex justify-between gap-4">
              <dt className="text-muted">
                {categoryLabel(s.category)} ({s.entries})
              </dt>
              <dd className="tabular-nums">
                {s.converted ? formatAmount(s.converted, currency) : '–'}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <dl className="grid gap-2 border-t border-sand pt-4 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Net zakatable wealth</dt>
          <dd className="tabular-nums">{total(result.totals.netZakatable)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Nisab threshold</dt>
          <dd className="tabular-nums">{total(result.totals.nisabThreshold)}</dd>
        </div>
      </dl>
      <p className="text-xs text-muted">
        Engine {result.engineVersion}
        {result.methodology
          ? `, methodology ${result.methodology.id} v${result.methodology.version}`
          : ''}
      </p>
    </section>
  );
}
