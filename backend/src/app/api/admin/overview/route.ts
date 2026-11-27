import { NextRequest } from 'next/server';
import { jsonOk, requireAdmin } from '@/lib/authGuard';
import { store } from '@/lib/store';

export async function GET(req: NextRequest) {
  const admin = requireAdmin(req);
  if (admin.error) return admin.error;

  return jsonOk({
    stats: store.getAdminStats(),
    auditLogs: store.listAuditLogs(),
    regions: store.listRegions(),
    paymentOptions: store.listPaymentOptions(),
  });
}
