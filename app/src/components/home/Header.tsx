import Link from 'next/link';
import { getUser } from '@/lib/session';
import { getSupport } from '@/lib/support';
import { AccountMenu } from './AccountMenu';
import styles from './Header.module.css';
import { MainLogo } from './Logo';
import { SupportButton } from './SupportButton';

/** The bar at the top of every page. The homepage has its own large logo. */
export async function Header({ showLogo = true }: { showLogo?: boolean }) {
  const [user, support] = await Promise.all([getUser(), getSupport()]);

  return (
    <header className={`container ${styles.header}`}>
      {showLogo && (
        <Link href="/" className={styles.logo}>
          <MainLogo />
        </Link>
      )}
      {user ? (
        <nav className={`${styles.actions} ${styles.member}`} aria-label="القائمة الرئيسية">
          <AccountMenu name={user.full_name} />
          <Link href="/orders" className="pillButton">
            <Icon path="M5 8h14l1 12H4zM9 8a3 3 0 0 1 6 0" />
            طلباتي
          </Link>
          <SupportButton support={support} />
          {/* A plain link, because Link does not scroll again when the address already ends with it. */}
          <a href="/#new-order" className="pillButton accent">
            <Icon path="M12 5v14M5 12h14" />
            طلب جديد
          </a>
        </nav>
      ) : (
        <div className={styles.actions}>
          <Link href="/login" className="pillButton">
            تسجيل الدخول
          </Link>
          <Link href="/signup" className="pillButton dark">
            حساب جديد
          </Link>
          <SupportButton support={support} />
        </div>
      )}
    </header>
  );
}

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className={styles.icon}>
      <path d={path} />
    </svg>
  );
}
