import type { Metadata } from 'next';
import { Card } from '@/components/ui/Card';
import { listCurrencies } from '@/features/profile/profile';
import { ImportPanel } from '@/features/import/ImportPanel';
import { getSession } from '@/server/session';

export const metadata: Metadata = { title: 'Save your calculator figures' };

export default async function ImportPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Card className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl">Save your calculator figures</h1>
          <p className="text-muted">
            These came from the calculator on zakath.online. Nothing has been sent or saved yet.
            Check them, then save them to your account to review them each year.
          </p>
        </div>
        <ImportPanel
          currencies={listCurrencies().map((c) => c.code)}
          signedIn={Boolean(await getSession())}
        />
      </Card>
    </div>
  );
}
