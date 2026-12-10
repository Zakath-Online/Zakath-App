import { exportAll } from '@/server/export';
import { getDb } from '@/server/db';
import { auditEvent } from '@/db/schema';
import { requireUser } from '@/server/session';

export async function GET() {
  const user = await requireUser();
  const data = await exportAll(user);
  const db = await getDb();
  await db
    .insert(auditEvent)
    .values({ id: crypto.randomUUID(), userId: user.id, type: 'data.exported' });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="zakath-online-export-${data.exportedAt.slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
