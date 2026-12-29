import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="empty">
      <h1>الصفحة غير موجودة</h1>
      <p>
        <Link href="/orders">الرجوع إلى الطلبات</Link>
      </p>
    </main>
  );
}
