import Image from 'next/image';
import Link from 'next/link';

/** Brand lockup exported from the Figma "Logo Main / Lockup" component (170×56). */
export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link href="/dashboard" className="inline-flex items-center no-underline">
      <Image
        src={inverted ? '/brand/lockup-dark.svg' : '/brand/lockup-light.svg'}
        alt="Zakath Online"
        width={170}
        height={56}
        priority={!inverted}
        className="h-10 w-auto"
      />
    </Link>
  );
}
