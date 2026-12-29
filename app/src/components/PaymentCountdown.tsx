'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import styles from './PaymentCountdown.module.css';

const LABEL = 'باقي على انتهاء مدة الدفع';
const URGENT_SECONDS = 10 * 60;

interface PaymentCountdownProps {
  /** Counted by the server, so a wrong clock on the phone does not matter. */
  secondsLeft: number;
  /** One line, for the order list. */
  compact?: boolean;
}

/** Counts down the time to pay, then reloads the page data to show it has ended. */
export function PaymentCountdown({ secondsLeft, compact = false }: PaymentCountdownProps) {
  const router = useRouter();
  const [left, setLeft] = useState(Math.max(0, secondsLeft));

  useEffect(() => {
    const end = Date.now() + secondsLeft * 1000;
    const timer = setInterval(() => {
      const next = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(next);
      if (next > 0) return;
      clearInterval(timer);
      router.refresh();
    }, 1000);
    return () => clearInterval(timer);
  }, [router, secondsLeft]);

  const days = Math.floor(left / 86_400);
  const parts = [
    { label: 'يوم', value: days, shown: days > 0 },
    { label: 'ساعة', value: Math.floor(left / 3600) % 24, shown: left >= 3600 },
    { label: 'دقيقة', value: Math.floor(left / 60) % 60, shown: true },
    { label: 'ثانية', value: left % 60, shown: true },
  ]
    .filter((part) => part.shown)
    .map((part) => ({ label: part.label, text: String(part.value).padStart(2, '0') }));
  const urgent = left < URGENT_SECONDS;

  if (compact) {
    return (
      <span className={styles.compact} data-urgent={urgent}>
        <span>{LABEL}</span>
        <bdi dir="ltr">{parts.map((part) => part.text).join(':')}</bdi>
      </span>
    );
  }
  return (
    <div className={styles.countdown} data-urgent={urgent}>
      <p>{LABEL}</p>
      {/* Left to right, like a clock. */}
      <div className={styles.clock} role="timer" dir="ltr">
        {parts.map((part) => (
          <span key={part.label} className={styles.unit}>
            <strong>{part.text}</strong>
            <span>{part.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
