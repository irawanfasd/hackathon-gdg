'use client';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { supabaseBrowser } from '@/lib/supabase/client';

const split = (v: string) =>
  v
    .split(',')
    .map((s) => s.trim())
    .filter((s, i, a) => s !== '' && a.indexOf(s) === i);

const input =
  'mt-1 w-full rounded-md border border-line bg-white px-3 py-2.5 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

export default function CreateTeamForm({
  competitionId,
  closed,
  onCreated,
}: {
  competitionId: string;
  closed: boolean;
  onCreated: () => void;
}) {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [leaderRole, setLeaderRole] = useState('');
  const [roles, setRoles] = useState('');
  const [skills, setSkills] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabaseBrowser()
      .auth.getUser()
      .then(({ data }) => setLoggedIn(!!data.user));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const required_roles = split(roles);
    if (required_roles.length === 0) {
      setErr('Isi minimal satu peran yang dicari.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      await apiFetch(`/api/competitions/${competitionId}/teams`, {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          leader_role: leaderRole.trim(),
          required_roles,
          required_skills: split(skills),
        }),
      });
      setOpen(false);
      setTitle('');
      setLeaderRole('');
      setRoles('');
      setSkills('');
      onCreated();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Gagal membuat tim.');
    } finally {
      setBusy(false);
    }
  }

  if (closed || loggedIn === null) return null;

  if (!loggedIn) {
    return (
      <p className="mt-4 text-sm text-muted">
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Masuk
        </Link>{' '}
        atau{' '}
        <Link href="/register" className="font-semibold text-brand hover:underline">
          daftar
        </Link>{' '}
        untuk membuat tim.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 rounded-md bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand-dark"
      >
        Buat tim baru
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-4 rounded-lg border border-line bg-white p-5">
      <label className="block text-sm font-semibold text-ink">
        Nama tim
        <input required value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
      </label>
      <label className="block text-sm font-semibold text-ink">
        Peran kamu di tim
        <input
          required
          value={leaderRole}
          onChange={(e) => setLeaderRole(e.target.value)}
          placeholder="Frontend Developer"
          className={input}
        />
      </label>
      <label className="block text-sm font-semibold text-ink">
        Peran yang dicari (pisahkan dengan koma)
        <input
          value={roles}
          onChange={(e) => setRoles(e.target.value)}
          placeholder="Backend Developer, UI/UX Designer"
          className={input}
        />
      </label>
      <label className="block text-sm font-semibold text-ink">
        Keahlian yang dibutuhkan (opsional, pisahkan dengan koma)
        <input
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
          placeholder="Node.js, Figma"
          className={input}
        />
      </label>
      {err && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {err}
        </p>
      )}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {busy ? 'Menyimpan…' : 'Simpan tim'}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-md px-5 py-2.5 font-semibold text-muted hover:text-ink"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
