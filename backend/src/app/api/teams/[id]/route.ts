import { NextRequest } from 'next/server';
import { jsonError, jsonOk } from '@/lib/authGuard';
import { store } from '@/lib/store';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const team = store.findTeamById(id);
  if (!team) return jsonError('Kontingen tidak ditemukan.', 404);
  return jsonOk(team);
}
