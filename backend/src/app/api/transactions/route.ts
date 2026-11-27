import { NextRequest } from 'next/server';
import { jsonOk, requireAuth } from '@/lib/authGuard';
import { store } from '@/lib/store';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  const txs =
    auth.user.role === 'ADMIN'
      ? store.listTransactions()
      : store.listTransactions(auth.user.id);

  return jsonOk(txs);
}
