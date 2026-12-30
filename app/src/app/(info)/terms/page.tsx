import type { Metadata } from 'next';
import { terms } from '@/content/info';
import { PolicyPage } from '../PolicyPage';

export const metadata: Metadata = { title: `${terms.title} | لوفيرا` };

export default function TermsPage() {
  return <PolicyPage policy={terms} />;
}
