import Link from 'next/link';
import { footer } from '@/content/home';
import { infoLinks } from '@/content/info';
import styles from './Footer.module.css';
import { FooterLogo } from './Logo';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.content}`}>
        <div>
          <FooterLogo />
          <p className={styles.description}>{footer.description}</p>
        </div>
        <nav aria-label="معلومات لوفيرا">
          <ul className={styles.links}>
            {infoLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
