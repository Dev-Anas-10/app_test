import type { Metadata } from 'next';
import Link from 'next/link';
import { Card, Ltr, PageHeader, Stat } from '@/components/ui';
import { getAnalytics, listRecentCustomers } from '@/features/analytics/queries';
import { type SearchParams, first } from '@/features/orders/filters';
import { requireAdmin } from '@/lib/auth';
import { DATE_RANGES, formatDate, formatDateTime } from '@/lib/dates';
import { formatEgp, formatNumber } from '@/lib/format';
import { ORDER_STATUS, type OrderStatus, PAYMENT_METHOD } from '@/lib/labels';

export const metadata: Metadata = { title: 'التحليلات' };

const RANGES = ['all', '30d', '7d'] as const;

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const requested = first((await searchParams).range);
  const range = RANGES.find((option) => option === requested) ?? 'all';
  const [data, customers] = await Promise.all([getAnalytics(range), listRecentCustomers()]);

  const conversion = data.orders ? Math.round((data.paid_orders / data.orders) * 100) : 0;
  const average = data.paid_orders ? data.paid_total / data.paid_orders : 0;
  const piecesPerOrder = data.paid_orders ? data.pieces / data.paid_orders : 0;

  return (
    <>
      <PageHeader title="التحليلات" />
      <nav className="tabs" aria-label="الفترة">
        {RANGES.map((option) => (
          <Link
            key={option}
            href={`/analytics?range=${option}`}
            aria-current={option === range ? 'page' : undefined}
          >
            {DATE_RANGES[option]}
          </Link>
        ))}
      </nav>

      <dl className="stats">
        <Stat
          label="المبلغ المحصّل"
          value={formatEgp(data.collected)}
          hint={`باقي ${formatEgp(Math.max(0, data.paid_total - data.collected))} على طلبات مدفوع جزء منها، و${formatEgp(data.open_total)} في طلبات لم تُدفع`}
        />
        <Stat
          label="الربح التقديري"
          value={formatEgp(data.profit)}
          hint="هامش المنتجات ورسوم الخدمة، قبل تكلفة الشحن والجمارك"
        />
        <Stat
          label="كل الطلبات"
          value={formatNumber(data.orders)}
          hint={`${conversion}% منها مدفوعة`}
        />
        <Stat
          label="متوسط الطلب المدفوع"
          value={formatEgp(average)}
          hint={`${formatNumber(Math.round(piecesPerOrder * 10) / 10)} قطعة في الطلب`}
        />
      </dl>

      <div className="columns">
        <Card title="الطلبات حسب الحالة">
          <table>
            <tbody>
              {Object.entries(ORDER_STATUS).map(([status, { label }]) => {
                const count = data.statuses[status as OrderStatus] ?? 0;
                return (
                  <tr key={status}>
                    <th scope="row">{label}</th>
                    <td style={{ width: '60%' }}>
                      <progress value={count} max={Math.max(data.orders, 1)} aria-label={label} />
                    </td>
                    <td className="number strong">{formatNumber(count)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>

        <Card title="طرق الدفع" hint="المدفوعات المؤكدة فقط.">
          {data.methods.length === 0 ? (
            <p className="empty">مفيش مدفوعات مؤكدة في الفترة دي.</p>
          ) : (
            <table>
              <tbody>
                {data.methods.map((method) => (
                  <tr key={method.method}>
                    <th scope="row">{PAYMENT_METHOD[method.method]}</th>
                    <td className="number">{formatNumber(method.count)} دفعة</td>
                    <td className="number strong">{formatEgp(method.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <Card title="أكتر العملاء شراءً" hint="حسب الطلبات المدفوعة.">
        {data.customers.length === 0 ? (
          <p className="empty">مفيش طلبات مدفوعة في الفترة دي.</p>
        ) : (
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>العميل</th>
                  <th>الطلبات</th>
                  <th>إجمالي الشراء</th>
                  <th>آخر طلب</th>
                </tr>
              </thead>
              <tbody>
                {data.customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      {customer.full_name}
                      <div className="muted small">
                        <Ltr>{customer.email}</Ltr>
                      </div>
                    </td>
                    <td className="number">{formatNumber(customer.orders)}</td>
                    <td className="number strong">{formatEgp(customer.total)}</td>
                    <td className="number">{formatDate(customer.last_order)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="نشاط العملاء" hint="آخر 50 عميل حسب تسجيل الدخول.">
        {customers.length === 0 ? (
          <p className="empty">مفيش عملاء مسجلين لسه.</p>
        ) : (
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>العميل</th>
                  <th>الهاتف</th>
                  <th>تاريخ التسجيل</th>
                  <th>آخر دخول</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      {customer.full_name}
                      <div className="muted small">
                        <Ltr>{customer.email}</Ltr>
                      </div>
                    </td>
                    <td className="number">{customer.phone && <Ltr>{customer.phone}</Ltr>}</td>
                    <td className="number">{formatDate(customer.created_at)}</td>
                    <td className="number">
                      {customer.last_login_at ? formatDateTime(customer.last_login_at) : 'لم يسجل دخول'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
