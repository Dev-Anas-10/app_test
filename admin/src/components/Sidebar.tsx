'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { logout } from '@/features/auth/actions';
import styles from './Sidebar.module.css';

const LINKS = [
  { href: '/orders', label: 'الطلبات' },
  { href: '/shipments', label: 'الشحنات' },
  { href: '/analytics', label: 'التحليلات' },
  { href: '/settings', label: 'الإعدادات' },
];

interface SidebarProps {
  logo: ReactNode;
  adminName: string;
  /** Orders and payments waiting for an admin. */
  waiting: number;
}

export function Sidebar({ logo, adminName, waiting }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>{logo}</div>
      <nav aria-label="أقسام لوحة التحكم">
        <ul className={styles.links}>
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className={styles.link}
                aria-current={pathname.startsWith(link.href) ? 'page' : undefined}
              >
                {link.label}
                {link.href === '/orders' && waiting > 0 && (
                  <span className={styles.count} aria-label={`${waiting} بانتظار المراجعة`}>
                    {waiting}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <form action={logout} className={styles.account}>
        <span className={styles.name}>{adminName}</span>
        <button type="submit" className={styles.logout}>
          تسجيل الخروج
        </button>
      </form>
    </aside>
  );
}
