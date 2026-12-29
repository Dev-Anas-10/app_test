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
      <div className={styles.actions}>
        {user ? (
          <>
            <AccountMenu name={user.full_name} />
            <Link href="/orders" className="pillButton dark">
              طلباتي
            </Link>
          </>
        ) : (
          <>
            <Link href="/login" className="pillButton">
              تسجيل الدخول
            </Link>
            <Link href="/signup" className="pillButton dark">
              حساب جديد
            </Link>
          </>
        )}
        <SupportButton support={support} />
      </div>
    </header>
  );
}
