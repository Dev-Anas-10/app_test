'use client';

import { type FormEvent, type ReactNode, startTransition, useActionState } from 'react';
import type { ActionState } from '@/lib/action';
import styles from './ActionForm.module.css';

interface ActionFormProps {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  submitLabel: string;
  children: ReactNode;
}

/** A form that runs a server action and keeps what was typed if it fails. */
export function ActionForm({ action, submitLabel, children }: ActionFormProps) {
  const [state, dispatch, pending] = useActionState(action, null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      {children}
      <p role="alert" className={styles.error}>
        {!pending && state?.error}
      </p>
      <p role="status" className={styles.success}>
        {!pending && state?.success}
      </p>
      <button type="submit" className="primaryButton" aria-disabled={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}
        {submitLabel}
      </button>
    </form>
  );
}
