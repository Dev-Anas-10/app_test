import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { Badge, Field, Ltr, PageHeader } from '@/components/ui';
import { AutoRefresh } from '@/features/orders/AutoRefresh';
import { SelectionBar } from '@/features/orders/SelectionBar';
import {
  ORDER_TABS,
  type OrderTab,
  type SearchParams,
  ordersHref,
  parseOrderFilters,
} from '@/features/orders/filters';
import {
  PAGE_SIZE,
  countOrdersByStatus,
  countPaymentsToReview,
  listOrders,
} from '@/features/orders/queries';
import { assignOrders } from '@/features/shipments/actions';
import { listShipmentOptions } from '@/features/shipments/queries';
import { requireAdmin } from '@/lib/auth';
import { DATE_RANGES, formatDateTime } from '@/lib/dates';
import { safeUrl } from '@/lib/form';
import { formatEgp, formatNumber } from '@/lib/format';
import { ORDER_STATUS, PAYMENT_PLAN } from '@/lib/labels';

export const metadata: Metadata = { title: 'الطلبات' };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const filters = parseOrderFilters(await searchParams);
  const [{ orders, total }, counts, payments, shipments] = await Promise.all([
    listOrders(filters),
    countOrdersByStatus(),
    countPaymentsToReview(),
    listShipmentOptions(),
  ]);

  const tabs = Object.entries(ORDER_TABS).map(([key, tab]) => {
    const included = tab.statuses ?? Object.keys(ORDER_STATUS);
    const count = Object.entries(counts)
      .filter(([status]) => (included as readonly string[]).includes(status))
      .reduce((sum, [, value]) => sum + (value ?? 0), 0);
    return { key: key as OrderTab, label: tab.label, count: key === 'payment' ? payments : count };
  });
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // The last page empties when its orders move to another tab.
  if (filters.page > lastPage) redirect(ordersHref(filters, { page: lastPage }));

  return (
    <>
      <AutoRefresh seconds={30} />
      <PageHeader title="الطلبات" description={`${formatNumber(total)} طلب في القائمة الحالية`}>
        <a className="button" href={ordersHref(filters, { page: 1 }, '/orders/export')}>
          تصدير القائمة CSV
        </a>
      </PageHeader>

      <nav className="tabs" aria-label="حالة الطلبات">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={ordersHref(filters, { tab: tab.key, page: 1 })}
            aria-current={tab.key === filters.tab ? 'page' : undefined}
          >
            {tab.label}
            <span className="badge">{formatNumber(tab.count)}</span>
          </Link>
        ))}
      </nav>

      {/* The key resets the fields when the filters change from outside the form. */}
      <form key={`filters:${ordersHref(filters, { page: 1 })}`} action="/orders" className="filters">
        {filters.tab !== 'all' && <input type="hidden" name="tab" value={filters.tab} />}
        <Field label="بحث">
          <input
            type="search"
            name="q"
            defaultValue={filters.search}
            placeholder="رقم الطلب أو الاسم أو الهاتف"
          />
        </Field>
        <Field label="التاريخ">
          <select name="range" defaultValue={filters.range}>
            {Object.entries(DATE_RANGES).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="من (للفترة المحددة)">
          <input type="date" name="from" defaultValue={filters.from ?? ''} />
        </Field>
        <Field label="إلى (للفترة المحددة)">
          <input type="date" name="to" defaultValue={filters.to ?? ''} />
        </Field>
        <Field label="الشحنة">
          <select name="shipment" defaultValue={filters.shipment ?? ''}>
            <option value="">كل الشحنات</option>
            <option value="none">بدون شحنة</option>
            {shipments.map((shipment) => (
              <option key={shipment.id} value={shipment.id}>
                {shipment.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="نوع الدفع">
          <select name="plan" defaultValue={filters.plan ?? ''}>
            <option value="">الكل</option>
            {Object.entries(PAYMENT_PLAN).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <div className="actions">
          <button type="submit" className="button primary">
            عرض
          </button>
          <Link href="/orders">مسح</Link>
        </div>
      </form>

      <ActionForm key={`list:${ordersHref(filters)}`} action={assignOrders} className="stack">
        <SelectionBar>
          <select name="targetShipment" defaultValue="" aria-label="الشحنة" style={{ width: 'auto' }}>
            <option value="">اختار شحنة…</option>
            {shipments.map((shipment) => (
              <option key={shipment.id} value={shipment.id}>
                {shipment.name}
              </option>
            ))}
            <option value="none">إزالة من الشحنة</option>
          </select>
          <button type="submit" className="button">
            تطبيق على المختار
          </button>
          <button type="submit" className="button" formAction="/orders/export" formMethod="get">
            تصدير المختار CSV
          </button>
        </SelectionBar>

        <div className="tableWrap">
          {orders.length === 0 ? (
            <p className="empty">مفيش طلبات مطابقة. غيّر البحث أو اختار حالة تانية.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>اختيار</th>
                  <th>الطلب</th>
                  <th>العميل</th>
                  <th>المنتجات</th>
                  <th>الإجمالي</th>
                  <th>نوع الدفع</th>
                  <th>الشحنة</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <input
                        type="checkbox"
                        name="ids"
                        value={order.id}
                        aria-label={`اختيار الطلب ${order.order_number}`}
                      />
                    </td>
                    <td className="number">
                      <Link
                        href={ordersHref(filters, { page: 1 }, `/orders/${order.id}`)}
                        className="strong"
                      >
                        <Ltr>{order.order_number}</Ltr>
                      </Link>
                      <div className="muted small">{formatDateTime(order.created_at)}</div>
                    </td>
                    <td>
                      {order.customer_name}
                      <div className="muted small">
                        {order.customer_phone && <Ltr>{order.customer_phone}</Ltr>}
                      </div>
                    </td>
                    <td>
                      <div className="thumbs">
                        {order.images?.map((image, index) => (
                          <img
                            key={index}
                            src={safeUrl(image)}
                            alt=""
                            className="thumb"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                          />
                        ))}
                      </div>
                      <span className="muted small">{formatNumber(order.pieces)} قطعة متاحة</span>
                    </td>
                    <td className="number">
                      <span className="strong">{formatEgp(order.total_egp)}</span>
                    </td>
                    <td className="number">
                      {order.payment_plan ? (
                        <Badge {...PAYMENT_PLAN[order.payment_plan]} />
                      ) : (
                        <span className="muted">لسه ما دفعش</span>
                      )}
                      {order.payment_plan === 'deposit' && order.paid_egp > 0 && (
                        <div className="small">
                          {order.paid_egp < order.total_egp
                            ? `الباقي ${formatEgp(order.total_egp - order.paid_egp)} عند الاستلام`
                            : 'الباقي اتحصّل'}
                        </div>
                      )}
                    </td>
                    <td>
                      {order.shipment_id ? (
                        <Link href={`/shipments/${order.shipment_id}`}>{order.shipment_name}</Link>
                      ) : (
                        <span className="muted">بدون</span>
                      )}
                    </td>
                    <td>
                      <Badge {...ORDER_STATUS[order.status]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </ActionForm>

      {lastPage > 1 && (
        <nav className="actions" aria-label="صفحات الطلبات">
          {filters.page > 1 && (
            <Link className="button" href={ordersHref(filters, { page: filters.page - 1 })}>
              السابق
            </Link>
          )}
          <span>
            صفحة {filters.page} من {lastPage}
          </span>
          {filters.page < lastPage && (
            <Link className="button" href={ordersHref(filters, { page: filters.page + 1 })}>
              التالي
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
