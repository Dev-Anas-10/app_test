import Link from 'next/link';
import type { Policy } from '@/content/info';
import styles from './info.module.css';

export function PolicyPage({ policy }: { policy: Policy }) {
  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.heading}>
        <h1>{policy.title}</h1>
        <p>{policy.intro}</p>
      </div>
      {policy.sections.map((section) => (
        <section key={section.title} className={styles.card}>
          <h2>{section.title}</h2>
          <ul className={styles.points}>
            {section.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
      ))}
      <Link href="/contact" className="pillButton">
        عندك سؤال؟ تواصلي معانا
      </Link>
    </div>
  );
}
