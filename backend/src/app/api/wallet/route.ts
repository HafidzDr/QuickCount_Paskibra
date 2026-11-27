import { NextRequest } from 'next/server';
import { jsonOk, requireAuth } from '@/lib/authGuard';
import { store } from '@/lib/store';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  const wallet = store.getWallet(auth.user.id);
  return jsonOk(wallet);
}
