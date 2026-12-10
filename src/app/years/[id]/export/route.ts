import { exportYearCsv } from '@/server/export';
import { requireUser } from '@/server/session';
import { getYear } from '@/server/years';

export async function GET(_request: Request, { params }: RouteContext<'/years/[id]/export'>) {
  const user = await requireUser();
  const year = await getYear(user.id, (await params).id);
  if (!year) return new Response('Not found', { status: 404 });
  return new Response(await exportYearCsv(user.id, year), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="zakat-${year.hijriYear}-AH.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
