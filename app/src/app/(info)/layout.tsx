import type { ReactNode } from 'react';
import { Footer } from '@/components/home/Footer';
import { Header } from '@/components/home/Header';

// The header shows the account and the support details.
export const dynamic = 'force-dynamic';

export default function InfoLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}
