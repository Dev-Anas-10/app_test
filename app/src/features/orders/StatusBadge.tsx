import { ORDER_STATUS, type OrderStatus } from './status';
import styles from './StatusBadge.module.css';

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { label, group } = ORDER_STATUS[status];
  return (
    <span className={styles.badge} data-group={group}>
      {label}
    </span>
  );
}
