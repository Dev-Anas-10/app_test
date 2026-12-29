import Image from 'next/image';
import logoOnDark from '../../../logo/blackVariations.png';
import styles from './Logo.module.css';

/** The Luvera logo for the dark surfaces of the dashboard. */
export function Logo() {
  return (
    <span className={styles.crop}>
      <Image src={logoOnDark} alt="Luvera لوفيرا" className={styles.image} priority unoptimized />
    </span>
  );
}
