import type { Metadata } from 'next';
import { Guarantees } from '@/components/home/Guarantees';
import { about } from '@/content/info';
import styles from '../info.module.css';

export const metadata: Metadata = { title: `${about.title} | لوفيرا` };

export default function AboutPage() {
  return (
    <>
      <div className={`container ${styles.heading}`}>
        <h1>{about.title}</h1>
        {about.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <Guarantees />
    </>
  );
}
