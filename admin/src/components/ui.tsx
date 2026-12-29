import type { ReactNode } from 'react';
import type { Tone } from '@/lib/labels';

export function Badge({ label, tone }: { label: string; tone: Tone }) {
  return (
    <span className="badge" data-tone={tone}>
      {label}
    </span>
  );
}

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <header className="pageHeader">
      <div>
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {children && <div className="actions">{children}</div>}
    </header>
  );
}

interface CardProps {
  title: string;
  hint?: ReactNode;
  children: ReactNode;
}

export function Card({ title, hint, children }: CardProps) {
  return (
    <section className="card">
      <div className="cardHeader">
        <h2>{title}</h2>
        {hint && <p className="muted small">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

interface FieldProps {
  label: string;
  hint?: string;
  children: ReactNode;
}

export function Field({ label, hint, children }: FieldProps) {
  return (
    <label className="field">
      <span className="fieldLabel">{label}</span>
      {children}
      {hint && <span className="muted small">{hint}</span>}
    </label>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd>{value}</dd>
      {hint && <dd className="muted small">{hint}</dd>}
    </div>
  );
}

/** Label and value pairs. Rows without a value are left out. */
export function Details({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="details">
      {rows
        .filter(([, value]) => value !== null && value !== undefined && value !== '')
        .map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}

/** Text that always reads left to right, such as phone and tracking numbers. */
export function Ltr({ children }: { children: ReactNode }) {
  return <bdi dir="ltr">{children}</bdi>;
}

export function Meter({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div className="meter">
      <span>
        {label}: {value} من {max}
      </span>
      <progress value={Math.min(value, max)} max={max} aria-label={label} />
    </div>
  );
}
