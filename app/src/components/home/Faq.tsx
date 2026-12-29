import { faq } from '@/content/home';
import styles from './Faq.module.css';

export function Faq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className={`container ${styles.section}`}
    >
      <h2 id="faq-title">{faq.title}</h2>
      <div className={styles.list}>
        {faq.items.map((item, index) => (
          <details key={item.question} className={styles.item} open={index === 0}>
            <summary>
              <span>{item.question}</span>
              <span className={styles.icon} aria-hidden="true" />
            </summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
