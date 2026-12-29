import { footer } from '@/content/home';
import styles from './Footer.module.css';
import { FooterLogo } from './Logo';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="container">
        <FooterLogo />
        <p className={styles.description}>{footer.description}</p>
      </div>
    </footer>
  );
}
