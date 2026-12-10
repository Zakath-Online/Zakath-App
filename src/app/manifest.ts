import type { MetadataRoute } from 'next';
import { siteConfig } from '@/config/site';

/** Lets people install the app on their phone or desktop. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.name} app`,
    short_name: 'Zakath',
    description: 'Keep your Zakat records year after year.',
    lang: siteConfig.locale,
    dir: 'ltr',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#f3f6f4',
    theme_color: '#003524',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcuts: [
      { name: 'Annual review', url: '/years' },
      { name: 'What you own', url: '/assets' },
    ],
  };
}
