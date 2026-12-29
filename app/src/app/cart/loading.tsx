import styles from './cart.module.css';

export default function LoadingCart() {
  return (
    <main className={styles.loading} role="status">
      <span className={`spinner ${styles.largeSpinner}`} aria-hidden="true" />
      <h1>بنقرا منتجات سلتك من شي إن</h1>
      <p className="muted">ممكن تاخد لحد دقيقة. سيبي الصفحة مفتوحة.</p>
    </main>
  );
}
