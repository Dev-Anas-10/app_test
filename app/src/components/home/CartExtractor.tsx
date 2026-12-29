'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useRef, useState, useTransition } from 'react';
import { cartForm } from '@/content/home';
import { findSheinLink } from '@/features/cart/shein-link';
import styles from './CartExtractor.module.css';

/** Checks the pasted link, then opens the page that shows its products. */
export function CartExtractor() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const link = findSheinLink(value);
    if (!link) {
      setError(value.trim() ? cartForm.errors.invalid : cartForm.errors.empty);
      inputRef.current?.focus();
      return;
    }
    startTransition(() => router.push(`/cart?link=${encodeURIComponent(link)}`));
  }

  return (
    <form id="new-order" className={styles.form} onSubmit={handleSubmit} noValidate>
      <label className={styles.label} htmlFor="cart-link">
        {cartForm.label}
      </label>
      <div className={styles.field}>
        <input
          ref={inputRef}
          id="cart-link"
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          dir={value ? 'auto' : 'rtl'}
          className={styles.input}
          placeholder={cartForm.placeholder}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError('');
          }}
          aria-invalid={error !== ''}
          aria-describedby="cart-link-hint cart-link-error"
        />
        <button
          type="submit"
          className={`primaryButton ${styles.button}`}
          aria-disabled={pending}
        >
          {pending && <span className="spinner" aria-hidden="true" />}
          {cartForm.submit}
        </button>
      </div>
      <p id="cart-link-hint" className={styles.hint}>
        {cartForm.hint}
      </p>
      <p id="cart-link-error" role="alert" className={styles.error}>
        {error}
      </p>
    </form>
  );
}
