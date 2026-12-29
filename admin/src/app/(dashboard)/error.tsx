'use client';

export default function DashboardError() {
  return (
    <div className="empty">
      <h1>تعذر تحميل الصفحة</h1>
      <p>اتأكد إن قاعدة البيانات شغالة، وبعدين جرّب تاني.</p>
      <button type="button" className="button" onClick={() => window.location.reload()}>
        إعادة المحاولة
      </button>
    </div>
  );
}
