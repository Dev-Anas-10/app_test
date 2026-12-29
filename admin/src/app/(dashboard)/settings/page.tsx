import type { Metadata } from 'next';
import { ActionForm } from '@/components/ActionForm';
import { Badge, Card, Field, PageHeader } from '@/components/ui';
import {
  savePaymentAccount,
  updatePricing,
  updateShipmentNotice,
  updateSupport,
} from '@/features/settings/actions';
import {
  type PaymentAccount,
  getSettings,
  listPaymentAccounts,
} from '@/features/settings/queries';
import { requireAdmin } from '@/lib/auth';
import { ACCOUNT_METHOD } from '@/lib/labels';

export const metadata: Metadata = { title: 'الإعدادات' };

export default async function SettingsPage() {
  await requireAdmin();
  const [settings, accounts] = await Promise.all([getSettings(), listPaymentAccounts()]);

  return (
    <>
      <PageHeader title="الإعدادات" />

      <Card
        title="التسعير"
        hint="تغيير السعر بيحدّث الطلبات اللي بانتظار المراجعة فقط، وبيستبدل أي سعر عدّلته فيها يدوياً لمنتج له سعر بالريال. الطلبات المعتمدة مش بتتغير."
      >
        <ActionForm action={updatePricing}>
          <div className="formGrid">
            <Field label="سعر الريال السعودي (ج.م)">
              <input
                name="rate"
                type="number"
                min={0.01}
                step={0.0001}
                required
                defaultValue={settings.sar_to_egp_rate}
              />
            </Field>
            <Field label="هامش الربح (%)" hint="داخل في سعر المنتج، ولا يظهر للعميل كرسوم.">
              <input
                name="margin"
                type="number"
                min={0}
                step={0.01}
                required
                defaultValue={settings.profit_margin_percent}
              />
            </Field>
            <Field label="رسوم الخدمة (%)" hint="تظهر للعميل في ملخص الحساب.">
              <input
                name="serviceFee"
                type="number"
                min={0}
                max={100}
                step={0.01}
                required
                defaultValue={settings.service_fee_percent}
              />
            </Field>
            <Field label="رسوم الشحن الثابتة (ج.م)">
              <input
                name="shippingFee"
                type="number"
                min={0}
                step={0.01}
                required
                defaultValue={settings.shipping_fee_egp}
              />
            </Field>
            <Field label="مهلة الدفع (بالدقائق)" hint="تبدأ من اعتماد الطلب.">
              <input
                name="paymentWindow"
                type="number"
                min={5}
                required
                defaultValue={settings.payment_window_minutes}
              />
            </Field>
          </div>
          <div className="actions" style={{ marginTop: 16 }}>
            <button
              type="submit"
              className="button primary"
              data-confirm="حفظ التسعير وتحديث الطلبات بانتظار المراجعة؟"
            >
              حفظ التسعير
            </button>
          </div>
        </ActionForm>
      </Card>

      <Card title="حسابات الدفع" hint="الحسابات اللي العملاء بيحوّلوا عليها.">
        <div className="stack">
          {accounts.map((account) => (
            <details key={account.id} className="card">
              <summary>
                {ACCOUNT_METHOD[account.method]}: <bdi>{account.account_identifier}</bdi>{' '}
                <Badge
                  label={account.is_active ? 'مفعّل' : 'متوقف'}
                  tone={account.is_active ? 'success' : 'neutral'}
                />
              </summary>
              <PaymentAccountForm account={account} />
            </details>
          ))}
          <details className="card">
            <summary>إضافة حساب جديد</summary>
            <PaymentAccountForm />
          </details>
        </div>
      </Card>

      <Card
        title="شريط الشحنة في الصفحة الرئيسية"
        hint="بيعرّف العملاء إن في شحنة قربت تقفل. سيب النسبة أو التاريخ فاضي لو مش عايزه يظهر."
      >
        <ActionForm action={updateShipmentNotice}>
          <label className="check">
            <input
              type="checkbox"
              name="enabled"
              defaultChecked={settings.shipment_notice_enabled}
            />
            إظهار الشريط للعملاء
          </label>
          <div className="formGrid">
            <Field label="النص">
              <input
                name="text"
                maxLength={120}
                placeholder="مثال: شحنة يناير قربت تقفل، الحقي اطلبي"
                defaultValue={settings.shipment_notice_text ?? ''}
              />
            </Field>
            <Field label="الشحنة اكتملت بنسبة (%)" hint="لو كتبت 80، العميل هيشوف «باقي 20%».">
              <input
                name="percent"
                type="number"
                min={0}
                max={100}
                defaultValue={settings.shipment_notice_percent ?? ''}
              />
            </Field>
            <Field label="تاريخ قفل الشحنة" hint="الأيام الباقية بتتحسب لوحدها، والشريط بيختفي بعده.">
              <input
                name="closesOn"
                type="date"
                defaultValue={settings.shipment_notice_closes_on ?? ''}
              />
            </Field>
          </div>
          <div className="actions" style={{ marginTop: 16 }}>
            <button type="submit" className="button primary">
              حفظ الشريط
            </button>
          </div>
        </ActionForm>
      </Card>

      <Card title="بيانات الدعم">
        <ActionForm action={updateSupport}>
          <div className="formGrid">
            <Field label="رقم الهاتف">
              <input name="phone" type="tel" dir="ltr" defaultValue={settings.support_phone ?? ''} />
            </Field>
            <Field label="رقم واتساب">
              <input
                name="whatsapp"
                type="tel"
                dir="ltr"
                defaultValue={settings.support_whatsapp ?? ''}
              />
            </Field>
            <Field label="البريد الإلكتروني">
              <input name="email" type="email" dir="ltr" defaultValue={settings.support_email ?? ''} />
            </Field>
            <Field label="مواعيد العمل">
              <input name="hours" defaultValue={settings.support_hours ?? ''} />
            </Field>
          </div>
          <div className="actions" style={{ marginTop: 16 }}>
            <button type="submit" className="button primary">
              حفظ بيانات الدعم
            </button>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}

function PaymentAccountForm({ account }: { account?: PaymentAccount }) {
  return (
    <ActionForm action={savePaymentAccount.bind(null, account?.id ?? null)}>
      <div className="formGrid">
        <Field label="طريقة الدفع">
          <select name="method" defaultValue={account?.method ?? 'instapay'}>
            {Object.entries(ACCOUNT_METHOD).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="رقم المحفظة أو عنوان إنستاباي">
          <input name="identifier" dir="ltr" required defaultValue={account?.account_identifier} />
        </Field>
        <Field label="اسم صاحب الحساب أو المحفظة">
          <input name="name" defaultValue={account?.account_name ?? ''} />
        </Field>
        <Field label="رابط الدفع المباشر">
          <input name="paymentUrl" type="url" dir="ltr" defaultValue={account?.payment_url ?? ''} />
        </Field>
        <div className="wide">
          <Field label="تعليمات للعميل">
            <textarea name="instructions" defaultValue={account?.instructions ?? ''} />
          </Field>
        </div>
        <label className="check">
          <input type="checkbox" name="isActive" defaultChecked={account?.is_active ?? true} />
          متاح للعملاء
        </label>
      </div>
      <div className="actions" style={{ marginTop: 16 }}>
        <button type="submit" className="button primary">
          {account ? 'حفظ الحساب' : 'إضافة الحساب'}
        </button>
      </div>
    </ActionForm>
  );
}
