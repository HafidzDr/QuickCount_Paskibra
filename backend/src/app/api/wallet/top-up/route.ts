import { NextRequest } from 'next/server';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  requireAuth,
} from '@/lib/authGuard';
import {
  isSafePositiveInt,
  MAX_TOP_UP_RUPIAH,
  MIN_TOP_UP_RUPIAH,
} from '@/lib/security';
import { store } from '@/lib/store';

export async function POST(req: NextRequest) {
  const rateLimited = enforceRateLimit(req, 'wallet:topup', 15, 60_000);
  if (rateLimited) return rateLimited;

  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  const { data: body, error } = await parseJsonBody<{
    amountRupiah?: unknown;
    paymentMethodId?: unknown;
    nonRefundableAccepted?: unknown;
  }>(req);
  if (error || !body) return error!;

  if (body.nonRefundableAccepted !== true) {
    return jsonError('Anda wajib menyetujui pernyataan saldo non-refundable sebelum melanjutkan.', 400);
  }

  if (!isSafePositiveInt(body.amountRupiah)) {
    return jsonError('Nominal top up harus berupa bilangan bulat positif.', 400);
  }

  if (body.amountRupiah < MIN_TOP_UP_RUPIAH) {
    return jsonError(`Minimal top up adalah Rp${MIN_TOP_UP_RUPIAH.toLocaleString('id-ID')}.`, 400);
  }

  if (body.amountRupiah > MAX_TOP_UP_RUPIAH) {
    return jsonError(`Maksimal top up per transaksi adalah Rp${MAX_TOP_UP_RUPIAH.toLocaleString('id-ID')}.`, 400);
  }

  const paymentOptions = store.listPaymentOptions();
  const method = paymentOptions.find(
    (m) => m.id === body.paymentMethodId || m.name === body.paymentMethodId
  );
  if (!method) {
    return jsonError('Metode pembayaran tidak valid.', 400);
  }

  const result = await store.topUpWallet(
    auth.user.id,
    body.amountRupiah,
    method.feeRupiah,
    method.name
  );

  return jsonOk(result, 201);
}
