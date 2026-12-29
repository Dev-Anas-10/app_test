import { notFound } from 'next/navigation';
import { getShipment, listShipmentOrders } from '@/features/shipments/queries';
import { requireAdmin } from '@/lib/auth';
import { csvResponse } from '@/lib/csv';
import { isUuid } from '@/lib/form';
import { ORDER_STATUS, PAYMENT_PLAN, SHIPMENT_STATUS } from '@/lib/labels';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  await requireAdmin();
  const { id } = await params;
  const shipment = isUuid(id) ? await getShipment(id) : null;
  if (!shipment) notFound();

  const orders = await listShipmentOrders(id);
  return csvResponse(
    `luvera-${shipment.shipment_number}`,
    [
      'الشحنة',
      'حالة الشحنة',
      'شركة الشحن',
      'رقم التتبع الدولي',
      'تاريخ الوصول المتوقع',
      'رقم الطلب',
      'حالة الطلب',
      'اسم العميل',
      'رقم الهاتف',
      'المحافظة',
      'عنوان التوصيل',
      'ملاحظات العميل',
      'عدد القطع',
      'المنتجات',
      'روابط المنتجات',
      'رابط السلة',
      'الإجمالي (ج.م)',
      'نوع الدفع',
      'مطلوب تحصيله عند الاستلام (ج.م)',
    ],
    orders.map((order) => [
      shipment.name,
      SHIPMENT_STATUS[shipment.status].label,
      shipment.carrier,
      shipment.tracking_number,
      shipment.estimated_arrival_date,
      order.order_number,
      ORDER_STATUS[order.status].label,
      order.customer_name,
      order.customer_phone,
      order.shipping_governorate,
      order.shipping_address,
      order.customer_notes,
      order.pieces,
      order.items
        .map((item) => `${item.name}${item.size ? ` [${item.size}]` : ''} ×${item.quantity}`)
        .join(' ; '),
      order.items.map((item) => item.url).filter(Boolean).join(' ; '),
      order.source_url,
      order.total_egp,
      order.payment_plan && PAYMENT_PLAN[order.payment_plan].label,
      order.left_egp,
    ]),
  );
}
