import { Faq } from '@/components/home/Faq';
import { Footer } from '@/components/home/Footer';
import { Guarantees } from '@/components/home/Guarantees';
import { Header } from '@/components/home/Header';
import { Hero } from '@/components/home/Hero';
import { HowItWorks } from '@/components/home/HowItWorks';
import { PaymentMethods } from '@/components/home/PaymentMethods';
import { announcement } from '@/content/home';

export default function HomePage() {
  return (
    <>
      <p className="announcement">{announcement}</p>
      <Header showLogo={false} />
      <main>
        <Hero />
        <PaymentMethods />
        <HowItWorks />
        <Guarantees />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
