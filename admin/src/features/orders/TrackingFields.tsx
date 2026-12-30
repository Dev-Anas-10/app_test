import { Field } from '@/components/ui';
import { ORDER_STATUS, type OrderStatus, PAID_STATUSES } from '@/lib/labels';

const SUGGESTIONS = [
  'تم طلب المنتجات من شي إن',
  'الطلب خرج من مخزن شي إن',
  'الطلب وصل مصر',
  'الطلب في التخليص الجمركي',
  'الطلب وصل مخزننا في القاهرة',
  'الطلب خرج مع المندوب للتوصيل',
];

/** The stage and message of one order, or of several when there is no `status` to start from. */
export function TrackingFields({ status }: { status?: OrderStatus }) {
  return (
    <>
      <Field label="المرحلة">
        <select name="status" defaultValue={status ?? ''}>
          {!status && <option value="">من غير تغيير</option>}
          {PAID_STATUSES.map((key) => (
            <option key={key} value={key}>
              {ORDER_STATUS[key].label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="رسالة للعميل (اختياري)">
        <input
          name="message"
          list="tracking-suggestions"
          autoComplete="off"
          maxLength={300}
          placeholder="مثال: الطلب وصل مخزننا في القاهرة"
        />
      </Field>
      <datalist id="tracking-suggestions">
        {SUGGESTIONS.map((suggestion) => (
          <option key={suggestion} value={suggestion} />
        ))}
      </datalist>
    </>
  );
}
