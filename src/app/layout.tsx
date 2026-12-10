import type { Metadata, Viewport } from 'next';
import { Inter, Source_Serif_4 } from 'next/font/google';
import { AppHeader } from '@/components/layout/AppHeader';
import { siteConfig } from '@/config/site';
import '@/styles/globals.css';

// next/font self-hosts these at build time: browsers never contact Google.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-source-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s | ${siteConfig.name}` },
  description: 'Keep your Zakat records year after year.',
  applicationName: siteConfig.name,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#003524' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang={siteConfig.locale} className={`${inter.variable} ${sourceSerif.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-emerald-900 focus:px-4 focus:py-2 focus:text-ivory"
        >
          Skip to main content
        </a>
        <AppHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="border-t border-sand py-6 text-center text-sm text-muted">
          <a href={siteConfig.websiteUrl}>zakath.online</a> ·{' '}
          <a href={siteConfig.links.privacy}>Privacy</a> ·{' '}
          <a href={siteConfig.links.terms}>Terms</a>
        </footer>
      </body>
    </html>
  );
}
