import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import type { ReactNode } from 'react';
import icon from '../../../logo/icon.png';
import './globals.css';

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-arabic',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'لوفيرا | تسوقي من شي إن وادفعي بالجنيه المصري',
  description:
    'الصقي رابط سلتك من شي إن، واعرفي الإجمالي بالجنيه المصري، وادفعي بإنستاباي أو فودافون كاش مع توصيل لكل محافظات مصر.',
  icons: { icon: icon.src },
};

export const viewport: Viewport = {
  themeColor: '#f2f4f5',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={plexArabic.variable}>
      <body>{children}</body>
    </html>
  );
}
