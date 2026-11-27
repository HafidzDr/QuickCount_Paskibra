import { NextRequest } from 'next/server';
import { jsonError, jsonOk, parseJsonBody, requireAdmin } from '@/lib/authGuard';
import { sanitizeText } from '@/lib/security';
import { store } from '@/lib/store';
import type { StoredUser } from '@/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const competitionId = searchParams.get('competitionId') || undefined;
  const list = store.listTeams(competitionId);
  return jsonOk(list);
}

export async function POST(req: NextRequest) {
  const admin = requireAdmin(req);
  if (admin.error) return admin.error;

  const { data: body, error } = await parseJsonBody<{
    competitionId?: unknown;
    contingentNumber?: unknown;
    name?: unknown;
    school?: unknown;
    region?: unknown;
    province?: unknown;
    tagline?: unknown;
    leaderName?: unknown;
    coachName?: unknown;
  }>(req);
  if (error || !body) return error!;

  if (typeof body.competitionId !== 'string' || !body.competitionId) {
    return jsonError('competitionId wajib diisi.');
  }
  const comp = store.findCompetitionByIdOrSlug(body.competitionId);
  if (!comp) return jsonError('Kompetisi target tidak ditemukan.', 404);

  const name = sanitizeText(body.name, 100);
  const school = sanitizeText(body.school, 100);
  const contingentNumber = sanitizeText(body.contingentNumber, 20).toUpperCase();

  if (!name || name.length < 2) return jsonError('Nama kontingen minimal 2 karakter.');
  if (!school) return jsonError('Nama sekolah/organisasi wajib diisi.');
  if (!contingentNumber) return jsonError('Nomor kontingen (misal: PLT-01) wajib diisi.');

  const created = store.createTeam(
    {
      competitionId: comp.id,
      contingentNumber,
      name,
      school,
      region: sanitizeText(body.region, 60) || 'Kota',
      province: sanitizeText(body.province, 60) || 'Provinsi',
      tagline: sanitizeText(body.tagline, 140),
      leaderName: sanitizeText(body.leaderName, 80),
      coachName: sanitizeText(body.coachName, 80),
    },
    admin.user as StoredUser
  );

  return jsonOk(created, 201);
}
