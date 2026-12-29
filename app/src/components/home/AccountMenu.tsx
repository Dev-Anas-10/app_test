'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { logOut } from '@/features/account/actions';
import styles from './AccountMenu.module.css';

/** The customer's name, which opens links to their pages. */
export function AccountMenu({ name }: { name: string }) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function handleClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={menuRef} className={styles.menu}>
      <button
        type="button"
        className="pillButton"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className={styles.icon}>
          <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" />
        </svg>
        <span className={styles.name}>{name}</span>
        <svg
          viewBox="0 0 24 24"
          width="14"
          height="14"
          aria-hidden="true"
          className={`${styles.icon} ${styles.arrow}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div id="account-menu" className={styles.list} hidden={!open}>
        <Link href="/orders" onClick={() => setOpen(false)}>
          طلباتي
        </Link>
        <Link href="/account" onClick={() => setOpen(false)}>
          إعدادات الحساب
        </Link>
        <form action={logOut}>
          <button type="submit">تسجيل الخروج</button>
        </form>
      </div>
    </div>
  );
}
