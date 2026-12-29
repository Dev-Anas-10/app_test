import { howItWorks } from '@/content/home';
import styles from './HowItWorks.module.css';

export function HowItWorks() {
  const { title, steps, guide } = howItWorks;

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className={`container ${styles.section}`}
    >
      <h2 id="how-it-works-title">{title}</h2>

      <ol className={styles.steps}>
        {steps.map((step) => (
          <li key={step.number} className={styles.step}>
            <span className={styles.number} aria-hidden="true">
              {step.number}
            </span>
            <div>
              <h3>{step.title}</h3>
              <p className={styles.description}>{step.description}</p>
            </div>
          </li>
        ))}
      </ol>

      <details className={styles.guide}>
        <summary>{guide.question}</summary>
        <ol className={styles.guideSteps}>
          {guide.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </details>
    </section>
  );
}
