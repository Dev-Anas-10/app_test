import type { Metadata } from 'next';
import { Faq } from '@/components/home/Faq';
import { HowItWorks } from '@/components/home/HowItWorks';
import { PaymentMethods } from '@/components/home/PaymentMethods';
import { howToOrder } from '@/content/info';
import styles from '../info.module.css';

export const metadata: Metadata = { title: `${howToOrder.title} | لوفيرا` };

export default function HowToOrderPage() {
  return (
    <>
      <div className={`container ${styles.heading}`}>
        <h1>{howToOrder.title}</h1>
        <p>{howToOrder.intro}</p>
      </div>
      <HowItWorks />
      <PaymentMethods />
      <Faq />
    </>
  );
}
