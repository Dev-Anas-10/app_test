import { parseOrderFilters } from '@/features/orders/filters';
import { listOrdersForExport } from '@/features/orders/queries';
import { requireAdmin } from '@/lib/auth';
import { csvResponse } from '@/lib/csv';
import { formatDateTime } from '@/lib/dates';
import { isUuid } from '@/lib/form';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_PLAN } from '@/lib/labels';

export async function GET(request: Request): Promise<Response> {
  await requireAdmin();
  const { searchParams } = new URL(request.url);
  const orders = await listOrdersForExport(
    parseOrderFilters(Object.fromEntries(searchParams)),
    searchParams.getAll('ids').filter(isUuid),
  );

  return csvResponse(
    'luvera-orders',
    [
      'رقم الطلب',
      'تاريخ الطلب',
      'اسم العميل',
      'رقم الهاتف',
      'البريد الإلكتروني',
      'المحافظة',
      'عنوان التوصيل',
      'ملاحظات العميل',
      'حالة الطلب',
      'الشحنة',
      'عدد القطع',
      'المنتجات',
      'إجمالي المنتجات (ج.م)',
      'رسوم الخدمة (ج.م)',
      'الشحن (ج.م)',
      'رسوم فودافون كاش (ج.م)',
      'الإجمالي (ج.م)',
      'نوع الدفع',
      'المدفوع (ج.م)',
      'الباقي (ج.م)',
      'طريقة الدفع',
      'رقم العملية',
      'رابط شي إن',
    ],
    orders.map((order) => [
      order.order_number,
      formatDateTime(order.created_at),
      order.customer_name,
      order.customer_phone,
      order.email,
      order.shipping_governorate,
      order.shipping_address,
      order.customer_notes,
      ORDER_STATUS[order.status].label,
      order.shipment_name,
      order.pieces,
      order.items,
      order.items_subtotal_egp,
      order.service_fee_egp,
      order.shipping_fee_egp,
      order.payment_fee_egp,
      order.total_egp,
      order.payment_plan && PAYMENT_PLAN[order.payment_plan].label,
      order.paid_egp,
      Math.max(0, order.total_egp - order.paid_egp),
      order.payment_methods?.map((method) => PAYMENT_METHOD[method]).join('، ') ?? null,
      order.transaction_references,
      order.source_url,
    ]),
  );
}
