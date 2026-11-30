'use client';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type Applicant = {
  full_name: string;
  nim: string;
  major: string;
  semester: number;
  skills: string[] | null;
  portfolio_url: string | null;
};

type Application = {
  id: string;
  selected_role: string;
  message: string | null;
  status: string;
  created_at: string;
  applicant: Applicant | null;
};

const STATUS_LABEL: Record<string, string> = {
  ACCEPTED: 'Diterima',
  REJECTED: 'Ditolak',
};

export default function LeaderApplications({
  teamId,
  onChanged,
}: {
  teamId: string;
  onChanged?: () => void;
}) {
  // null = belum tahu / bukan ketua → panel tidak ditampilkan
  const [apps, setApps] = useState<Application[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ applications: Application[] }>(`/api/teams/${teamId}/applications`);
      setApps(r.applications);
    } catch {
      // 401 (belum login) atau 403 (bukan ketua): panel disembunyikan
      setApps(null);
    }
  }, [teamId]);

  useEffect(() => {
    load();
  }, [load]);

  async function decide(id: string, action: 'ACCEPTED' | 'REJECTED') {
    setBusyId(id);
    setErr('');
    try {
      await apiFetch(`/api/applications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      await load();
      onChanged?.();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Gagal memproses lamaran.');
    } finally {
      setBusyId(null);
    }
  }

  if (apps === null) return null;

  const pending = apps.filter((a) => a.status === 'PENDING');
  const done = apps.filter((a) => a.status !== 'PENDING');

  return (
    <section
      aria-label="Lamaran untuk timmu"
      className="mb-6 rounded-lg border border-line bg-white p-5"
    >
      <h4 className="font-display text-lg font-bold text-ink">Lamaran untuk timmu</h4>

      {apps.length === 0 && <p className="mt-2 text-sm text-muted">Belum ada lamaran masuk.</p>}

      {pending.length > 0 && (
        <ul className="mt-3 space-y-4">
          {pending.map((a) => (
            <li key={a.id} className="border-t border-line pt-4 first:border-t-0 first:pt-0">
              <p className="font-semibold text-ink">
                {a.applicant?.full_name ?? 'Pelamar'}{' '}
                <span className="font-normal text-muted">melamar sebagai {a.selected_role}</span>
              </p>
              {a.applicant && (
                <p className="mt-1 text-sm text-muted">
                  {a.applicant.major}, semester {a.applicant.semester} · NIM {a.applicant.nim}
                </p>
              )}
              {a.applicant?.skills && a.applicant.skills.length > 0 && (
                <p className="mt-1 text-sm font-medium text-brand">{a.applicant.skills.join(' · ')}</p>
              )}
              {a.applicant?.portfolio_url && /^https?:\/\//i.test(a.applicant.portfolio_url) && (
                <p className="mt-1 text-sm">
                  <a
                    href={a.applicant.portfolio_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-brand hover:underline"
                  >
                    Lihat portofolio
                  </a>
                </p>
              )}
              {a.message && <p className="mt-2 text-sm text-ink">“{a.message}”</p>}
              <div className="mt-3 flex gap-3">
                <button
                  type="button"
                  disabled={busyId === a.id}
                  onClick={() => decide(a.id, 'ACCEPTED')}
                  className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
                >
                  Terima
                </button>
                <button
                  type="button"
                  disabled={busyId === a.id}
                  onClick={() => decide(a.id, 'REJECTED')}
                  className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-brand-soft disabled:opacity-60"
                >
                  Tolak
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <ul className="mt-4 space-y-1 border-t border-line pt-3 text-sm text-muted">
          {done.map((a) => (
            <li key={a.id}>
              {a.applicant?.full_name ?? 'Pelamar'} · {a.selected_role} ·{' '}
              <span className="font-semibold">{STATUS_LABEL[a.status] ?? a.status}</span>
            </li>
          ))}
        </ul>
      )}

      {err && (
        <p role="alert" className="mt-3 text-sm font-semibold text-red-600">
          {err}
        </p>
      )}
    </section>
  );
}
