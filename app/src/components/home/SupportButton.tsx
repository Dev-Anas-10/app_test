'use client';

import { useRef } from 'react';
import type { Support } from '@/lib/support';
import styles from './SupportButton.module.css';

/** WhatsApp links need the country code, which local numbers leave out. */
function whatsappUrl(number: string): string {
  const digits = number.replace(/\D/g, '').replace(/^00/, '');
  return `https://wa.me/${/^01\d{9}$/.test(digits) ? `2${digits}` : digits}`;
}

export function SupportButton({ support }: { support: Support }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { phone, whatsapp, email, hours } = support;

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
          {!phone && !whatsapp && !email && <p>بيانات التواصل هتكون متاحة هنا قريب.</p>}
          {whatsapp && (
            <a
              className="primaryButton"
              href={whatsappUrl(whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
            >
              تواصلي معانا على واتساب
            </a>
          )}
          <dl className={styles.details}>
            {phone && (
              <div>
                <dt>الهاتف</dt>
                <dd>
                  <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} dir="ltr">
                    {phone}
                  </a>
                </dd>
              </div>
            )}
            {email && (
              <div>
                <dt>البريد الإلكتروني</dt>
                <dd>
                  <a href={`mailto:${email}`} dir="ltr">
                    {email}
                  </a>
                </dd>
              </div>
            )}
            {hours && (
              <div>
                <dt>مواعيد العمل</dt>
                <dd>{hours}</dd>
              </div>
            )}
          </dl>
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
