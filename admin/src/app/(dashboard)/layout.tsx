import type { ReactNode } from 'react';
import { Logo } from '@/components/Logo';
import { Sidebar } from '@/components/Sidebar';
import { countOrdersByStatus, countPaymentsToReview } from '@/features/orders/queries';
import { requireAdmin } from '@/lib/auth';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const [counts, payments] = await Promise.all([countOrdersByStatus(), countPaymentsToReview()]);
  const waiting = (counts.pending_review ?? 0) + payments;

  return (
    <div className="shell">
      <Sidebar logo={<Logo />} adminName={admin.full_name} waiting={waiting} />
      <main className="page">{children}</main>
    </div>
  );
}
