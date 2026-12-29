import { guarantees } from '@/content/home';
import { photoUrl } from '@/lib/photos';
import styles from './Guarantees.module.css';

export function Guarantees() {
  return (
    <section
      id="guarantees"
      aria-labelledby="guarantees-title"
      className={`container ${styles.section}`}
    >
      <div className={styles.photo}>
        <img src={photoUrl(guarantees.photo, 1000)} alt="" loading="lazy" />
        <div className={styles.overlay}>
          <h2 id="guarantees-title">{guarantees.title}</h2>
          <p>{guarantees.subtitle}</p>
        </div>
      </div>
      <ul className={styles.list}>
        {guarantees.items.map((item) => (
          <li key={item.title}>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
