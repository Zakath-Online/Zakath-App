import { siteConfig } from '@/config/site';

export function PreviewNotice() {
  return (
    <p className="rounded-lg border border-gold-400 bg-cream px-4 py-3 text-sm text-gold-900">
      <strong>Preview.</strong> No calculation methodology has completed{' '}
      <a href={siteConfig.links.reviewProcess} className="underline">
        scholarly review
      </a>{' '}
      yet, so Zakath Online does not show an amount due. You can set up your account and records
      now.
    </p>
  );
}
