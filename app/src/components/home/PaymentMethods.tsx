import Image from 'next/image';
import instapay from '@/assets/instapay.png';
import vodafoneCash from '@/assets/vodafone-cash.png';
import { paymentMethods } from '@/content/home';
import styles from './PaymentMethods.module.css';

const LOGOS = { instapay, vodafoneCash };

export function PaymentMethods() {
  return (
    <section aria-labelledby="payment-title" className={`container ${styles.section}`}>
      <div className={styles.heading}>
        <h2 id="payment-title">{paymentMethods.title}</h2>
        <p>{paymentMethods.subtitle}</p>
      </div>
      <ul className={styles.methods}>
        {paymentMethods.items.map((method) => (
          <li key={method.logo}>
            <Image src={LOGOS[method.logo]} alt="" className={styles.logo} sizes="150px" />
            <div>
              <h3>{method.name}</h3>
              <p>{method.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
