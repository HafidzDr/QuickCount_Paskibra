import { NextRequest } from 'next/server';
import { jsonError, jsonOk, parseJsonBody, requireAuth } from '@/lib/authGuard';
import { isSafePositiveInt, MAX_VOTES_PER_TX, RUPIAH_PER_VOTE } from '@/lib/security';
import { store } from '@/lib/store';

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  const { data: body, error } = await parseJsonBody<{ votesCount?: unknown }>(req);
  if (error || !body) return error!;

  if (!isSafePositiveInt(body.votesCount) || body.votesCount > MAX_VOTES_PER_TX) {
    return jsonError(`Jumlah suara harus bilangan bulat antara 1 hingga ${MAX_VOTES_PER_TX.toLocaleString('id-ID')}.`, 400);
  }

  const costRupiah = body.votesCount * RUPIAH_PER_VOTE;
  const wallet = store.getWallet(auth.user.id);

  return jsonOk({
    votesCount: body.votesCount,
    costRupiah,
    sufficientBalance: wallet.balanceRupiah >= costRupiah,
    currentBalanceRupiah: wallet.balanceRupiah,
  });
}
