import { Footer } from '@/components/home/Footer';
import { Header } from '@/components/home/Header';
import { Hero } from '@/components/home/Hero';
import { ShipmentNotice } from '@/components/home/ShipmentNotice';
import { announcement } from '@/content/home';

// The shipment bar, account and support details are read on every visit.
export const dynamic = 'force-dynamic';

export default function HomePage() {
  return (
    <>
      <p className="announcement">{announcement}</p>
      <Header showLogo={false} />
      <ShipmentNotice />
      <main>
        <Hero />
      </main>
      <Footer />
    </>
  );
}
