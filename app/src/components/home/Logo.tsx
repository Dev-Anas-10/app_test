import Image from 'next/image';
import mainLogo from '../../../../logo/Main Logo.png';
import logoOnDark from '../../../../logo/blackVariations.png';
import styles from './Logo.module.css';

/** The large logo at the top of the page. */
export function MainLogo() {
  return (
    <span className={`${styles.crop} ${styles.main}`}>
      <Image src={mainLogo} alt="Luvera لوفيرا" className={styles.image} priority unoptimized />
    </span>
  );
}

/** The small logo for the black footer. */
export function FooterLogo() {
  return (
    <span className={`${styles.crop} ${styles.footer}`}>
      <Image src={logoOnDark} alt="Luvera لوفيرا" className={styles.image} unoptimized />
    </span>
  );
}
