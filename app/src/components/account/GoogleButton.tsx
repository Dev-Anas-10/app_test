'use client';

import Script from 'next/script';
import { useRef, useState, useTransition } from 'react';
import { continueWithGoogle } from '@/features/account/actions';
import styles from './GoogleButton.module.css';

interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

export function GoogleButton({ clientId }: { clientId: string }) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  function handleReady() {
    const identity = window.google?.accounts.id;
    if (!identity || !buttonRef.current) return;

    identity.initialize({
      client_id: clientId,
      callback: ({ credential }) =>
        startTransition(async () => {
          const result = await continueWithGoogle(credential);
          setError(result?.error ?? '');
        }),
    });
    identity.renderButton(buttonRef.current, {
      theme: 'outline',
      size: 'large',
      shape: 'pill',
      text: 'continue_with',
      locale: 'ar',
      width: 300,
    });
  }

  return (
    <div className={styles.google}>
      <Script src="https://accounts.google.com/gsi/client" onReady={handleReady} />
      <div ref={buttonRef} className={styles.button} />
      <p role="alert">{pending ? 'جاري تسجيل الدخول…' : error}</p>
      <p className={styles.divider}>أو بالبريد الإلكتروني</p>
    </div>
  );
}
