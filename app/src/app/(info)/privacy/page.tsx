import type { Metadata } from 'next';
import { privacy } from '@/content/info';
import { PolicyPage } from '../PolicyPage';

export const metadata: Metadata = { title: `${privacy.title} | لوفيرا` };

export default function PrivacyPage() {
  return <PolicyPage policy={privacy} />;
}
