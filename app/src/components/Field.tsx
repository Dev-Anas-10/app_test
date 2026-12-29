import type { ReactNode } from 'react';
import styles from './Field.module.css';

/** A label with its input, select or textarea. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      {children}
    </label>
  );
}
