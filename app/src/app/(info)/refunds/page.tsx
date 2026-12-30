import type { Metadata } from 'next';
import { refunds } from '@/content/info';
import { PolicyPage } from '../PolicyPage';

export const metadata: Metadata = { title: `${refunds.title} | لوفيرا` };

export default function RefundsPage() {
  return <PolicyPage policy={refunds} />;
}
