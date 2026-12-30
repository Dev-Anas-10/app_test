'use client';

import { useRef } from 'react';
import type { Support } from '@/lib/support';
import styles from './SupportButton.module.css';
import { SupportDetails } from './SupportDetails';

export function SupportButton({ support }: { support: Support }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" className="pillButton" onClick={() => dialogRef.current?.showModal()}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className={styles.icon}>
          <path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14v2a2 2 0 0 0 2 2h1v-6H6a2 2 0 0 0-2 2Zm16 0v2a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2Zm-3 4c0 2-2 3-4 3" />
        </svg>
        الدعم
      </button>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby="support-title"
        onClick={(event) => {
          // A click on the dialog element itself is a click outside its content.
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className={styles.content}>
          <h2 id="support-title">محتاجة مساعدة؟</h2>
          <SupportDetails support={support} />
          <button
            type="button"
            className="pillButton"
            onClick={() => dialogRef.current?.close()}
          >
            إغلاق
          </button>
        </div>
      </dialog>
    </>
  );
}
