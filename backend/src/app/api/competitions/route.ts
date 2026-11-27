import { NextRequest } from 'next/server';
import { jsonError, jsonOk, parseJsonBody, requireAdmin } from '@/lib/authGuard';
import { sanitizeText } from '@/lib/security';
import { store } from '@/lib/store';
import type { CompetitionScope, StoredUser } from '@/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const scope = searchParams.get('scope') || undefined;
  const status = searchParams.get('status') || undefined;
  const list = store.listCompetitions(scope, status);
  return jsonOk(list);
}

export async function POST(req: NextRequest) {
  const admin = requireAdmin(req);
  if (admin.error) return admin.error;

  const { data: body, error } = await parseJsonBody<{
    name?: unknown;
    slug?: unknown;
    scope?: unknown;
    region?: unknown;
    description?: unknown;
    startsAt?: unknown;
    endsAt?: unknown;
  }>(req);
  if (error || !body) return error!;

  const name = sanitizeText(body.name, 120);
  const slug = sanitizeText(body.slug, 80).toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const region = sanitizeText(body.region, 80);
  const description = sanitizeText(body.description, 500);

  if (!name || name.length < 3) return jsonError('Nama kompetisi minimal 3 karakter.');
  if (!slug) return jsonError('Slug kompetisi wajib diisi.');
  const validScopes: CompetitionScope[] = ['NATIONAL', 'PROVINCE', 'REGENCY_CITY'];
  const scope = body.scope as CompetitionScope;
  if (!validScopes.includes(scope)) return jsonError('Scope kompetisi tidak valid.');

  const created = store.createCompetition(
    {
      name,
      slug,
      scope,
      region: region || 'Nasional',
      description,
      status: 'OPEN',
      startsAt: typeof body.startsAt === 'string' ? body.startsAt : new Date().toISOString(),
      endsAt: typeof body.endsAt === 'string' ? body.endsAt : new Date().toISOString(),
    },
    admin.user as StoredUser
  );

  return jsonOk(created, 201);
}
