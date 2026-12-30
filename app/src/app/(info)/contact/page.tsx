import type { Metadata } from 'next';
import { SupportDetails } from '@/components/home/SupportDetails';
import { contact } from '@/content/info';
import { getSupport } from '@/lib/support';
import styles from '../info.module.css';

export const metadata: Metadata = { title: `${contact.title} | لوفيرا` };

export default async function ContactPage() {
  const support = await getSupport();
  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.heading}>
        <h1>{contact.title}</h1>
        <p>{contact.intro}</p>
      </div>
      <div className={styles.card}>
        <SupportDetails support={support} />
      </div>
    </div>
  );
}
