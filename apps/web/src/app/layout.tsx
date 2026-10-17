import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import './globals.css';

const font = Manrope({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-main', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'CloudOps Manager', template: '%s - CloudOps Manager' },
  description: 'Manage projects, servers, applications, monitoring, alerts and incidents.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

// Applies the saved theme before first paint to avoid a flash (dark is the default).
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable} data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
