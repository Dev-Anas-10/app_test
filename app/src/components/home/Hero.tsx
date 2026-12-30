import Link from 'next/link';
import { hero, navLinks } from '@/content/home';
import { photoUrl } from '@/lib/photos';
import { getUser } from '@/lib/session';
import { CartExtractor } from './CartExtractor';
import styles from './Hero.module.css';
import { MainLogo } from './Logo';

export async function Hero() {
  const user = await getUser();

  return (
    <section className={styles.hero}>
      <div className={styles.photos} aria-hidden="true">
        {hero.photos.map((photo) => (
          <div key={photo} className={styles.photo}>
            <img src={photoUrl(photo, 480)} alt="" />
          </div>
        ))}
      </div>
      <div className={`container ${styles.content}`}>
        <div className={styles.intro}>
          <MainLogo />
          <h1>{hero.title}</h1>
          <p>{hero.subtitle}</p>
        </div>

        {user ? (
          <CartExtractor />
        ) : (
          <div className={styles.join}>
            <h2>اعملي حساب الأول عشان تستخرجي سلتك</h2>
            <p>الحساب مجاني، وبيه تبعتي طلبك للمشرف للمراجعة.</p>
            <Link href="/signup" className="primaryButton">
              إنشاء حساب
            </Link>
            <p>
              عندك حساب؟ <Link href="/login">سجّلي دخول</Link>
            </p>
          </div>
        )}

        <nav aria-label="معلومات عن الطلب">
          <ul className={styles.links}>
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
