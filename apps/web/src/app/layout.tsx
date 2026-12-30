import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { headers } from 'next/headers';
import './globals.css';

// Self-hosted (both under the SIL Open Font License): builds need no network access to a font service.
const main = localFont({ src: '../fonts/hanken-grotesk.woff2', weight: '100 900', variable: '--font-main', display: 'swap' });
const title = localFont({
  src: [
    { path: '../fonts/barlow-condensed-800-italic.woff2', weight: '800', style: 'italic' },
    { path: '../fonts/barlow-condensed-900-italic.woff2', weight: '900', style: 'italic' },
  ],
  variable: '--font-title',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'CloudOps Manager', template: '%s - CloudOps Manager' },
  description: 'Manage projects, servers, applications, monitoring, alerts and incidents.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#171214' };

// Applies the saved theme before first paint to avoid a flash (dark is the default).
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // set per request by proxy.ts; reading it also makes every page dynamic, which the nonce requires
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="en" className={`${main.variable} ${title.variable}`} data-theme="dark" suppressHydrationWarning>
      <head>
        {/* browsers hide the nonce attribute from scripts, hence the hydration difference */}
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
