import { NextRequest } from 'next/server';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  requireAuth,
} from '@/lib/authGuard';
import { isSafePositiveInt, MAX_VOTES_PER_TX } from '@/lib/security';
import { store } from '@/lib/store';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  const votes =
    auth.user.role === 'ADMIN'
      ? store.listVotes()
      : store.listVotes(auth.user.id);

  return jsonOk(votes);
}

export async function POST(req: NextRequest) {
  const rateLimited = enforceRateLimit(req, 'votes:submit', 30, 60_000);
  if (rateLimited) return rateLimited;

  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  const { data: body, error } = await parseJsonBody<{
    competitionId?: unknown;
    teamId?: unknown;
    votesCount?: unknown;
  }>(req);
  if (error || !body) return error!;

  if (typeof body.teamId !== 'string' || !body.teamId) {
    return jsonError('teamId wajib diisi.', 400);
  }
  if (typeof body.competitionId !== 'string' || !body.competitionId) {
    return jsonError('competitionId wajib diisi.', 400);
  }
  if (!isSafePositiveInt(body.votesCount) || body.votesCount > MAX_VOTES_PER_TX) {
    return jsonError(`Jumlah suara harus bilangan bulat antara 1 hingga ${MAX_VOTES_PER_TX.toLocaleString('id-ID')}.`, 400);
  }

  try {
    const result = await store.submitVote(
      auth.user.id,
      body.competitionId,
      body.teamId,
      body.votesCount
    );
    return jsonOk(result, 201);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal memproses suara.';
    const status = msg.includes('tidak ditemukan') ? 404 : 400;
    return jsonError(msg, status);
  }
}
