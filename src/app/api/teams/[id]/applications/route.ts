import { NextResponse } from 'next/server';
import { getAuthenticatedUser, handleApiError } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase/server';
import { fail, isUuid } from '@/lib/http';

export const dynamic = 'force-dynamic';

// Daftar lamaran untuk satu tim. Hanya ketua tim yang boleh melihat.
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const requester = await getAuthenticatedUser(req);
    const { id } = params;
    if (!isUuid(id)) return fail('Tim tidak ditemukan.', 404);

    const { data: team } = await supabaseAdmin
      .from('team_requests')
      .select('id, leader_id')
      .eq('id', id)
      .maybeSingle();

    if (!team) return fail('Tim tidak ditemukan.', 404);
    if (team.leader_id !== requester.id) {
      return fail('Hanya ketua tim yang dapat melihat lamaran.', 403);
    }

    const { data: apps, error } = await supabaseAdmin
      .from('team_applications')
      .select('id, applicant_id, selected_role, message, status, created_at')
      .eq('request_id', id)
      .order('created_at', { ascending: true });
    if (error) throw error;

    // Profil pelamar diambil terpisah. contact_info sengaja tidak disertakan:
    // kontak hanya dibuka untuk anggota resmi setelah tim READY.
    const ids = Array.from(new Set((apps ?? []).map((a) => a.applicant_id)));
    const profiles = new Map<string, any>();
    if (ids.length > 0) {
      const { data: users, error: usersErr } = await supabaseAdmin
        .from('users')
        .select('id, full_name, nim, major, semester, skills, portfolio_url')
        .in('id', ids);
      if (usersErr) throw usersErr;
      (users ?? []).forEach((u) => profiles.set(u.id, u));
    }

    return NextResponse.json({
      applications: (apps ?? []).map(({ applicant_id, ...a }) => ({
        ...a,
        applicant: profiles.get(applicant_id) ?? null,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
