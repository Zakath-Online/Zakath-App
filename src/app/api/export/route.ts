import { exportAll } from '@/server/export';
import { auditWrite } from '@/server/audit';
import { getFirebase } from '@/server/firebase';
import { requireUser } from '@/server/session';

export async function GET() {
  const user = await requireUser();
  const data = await exportAll(user);
  const { firestore } = await getFirebase();
  await firestore.commit([auditWrite(firestore, user.id, 'data.exported')]);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="zakath-online-export-${data.exportedAt.slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
