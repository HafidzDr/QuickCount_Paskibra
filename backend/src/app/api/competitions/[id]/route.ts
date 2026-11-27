import { NextRequest } from 'next/server';
import { jsonError, jsonOk, parseJsonBody, requireAdmin } from '@/lib/authGuard';
import { store } from '@/lib/store';
import type { CompetitionStatus, StoredUser } from '@/types';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const comp = store.findCompetitionByIdOrSlug(id);
  if (!comp) return jsonError('Kompetisi tidak ditemukan.', 404);
  return jsonOk(comp);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = requireAdmin(req);
  if (admin.error) return admin.error;

  const { id } = await params;
  const { data: body, error } = await parseJsonBody<{ status?: unknown }>(req);
  if (error || !body) return error!;

  const validStatuses: CompetitionStatus[] = ['DRAFT', 'OPEN', 'CLOSED', 'FINAL'];
  const status = body.status as CompetitionStatus;
  if (!validStatuses.includes(status)) {
    return jsonError('Status kompetisi tidak valid.');
  }

  const updated = store.updateCompetitionStatus(id, status, admin.user as StoredUser);
  if (!updated) return jsonError('Kompetisi tidak ditemukan.', 404);
  return jsonOk(updated);
}
