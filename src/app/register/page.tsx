'use client';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { apiFetch } from '@/lib/api';

const input =
  'mt-1 w-full rounded-md border border-line bg-white px-3 py-2.5 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-ink">
      {label}
      {children}
    </label>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const [f, setF] = useState({
    email: '',
    password: '',
    nim: '',
    full_name: '',
    faculty: '',
    major: '',
    semester: '1',
    skills: '',
    contact_info: '',
    bio: '',
    portfolio_url: '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const sb = supabaseBrowser();
      const su = await sb.auth.signUp({ email: f.email, password: f.password });
      let session = su.data.session;

      // Akun auth sudah ada (mis. percobaan sebelumnya gagal di tahap profil): coba login saja
      if (su.error || (su.data.user && su.data.user.identities?.length === 0)) {
        const si = await sb.auth.signInWithPassword({ email: f.email, password: f.password });
        if (si.error) throw new Error(su.error?.message ?? 'Email sudah terdaftar. Silakan masuk.');
        session = si.data.session;
      }
      if (!session) {
        throw new Error('Akun dibuat, tetapi perlu konfirmasi email dulu. Cek inbox lalu masuk.');
      }

      await apiFetch('/api/auth/register-profile', {
        method: 'POST',
        body: JSON.stringify({
          nim: f.nim.trim(),
          full_name: f.full_name.trim(),
          faculty: f.faculty.trim(),
          major: f.major.trim(),
          semester: Number(f.semester),
          skills: f.skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          contact_info: f.contact_info.trim(),
          bio: f.bio.trim() || undefined,
          portfolio_url: f.portfolio_url.trim(),
        }),
      });
      router.push('/');
      router.refresh();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Terjadi kesalahan.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="konten" className="mx-auto w-full max-w-md flex-1 px-5 py-12">
      <h1 className="font-display text-3xl font-bold text-ink">Daftar</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="Email">
          <input type="email" required value={f.email} onChange={set('email')} className={input} />
        </Field>
        <Field label="Kata sandi (min. 6 karakter)">
          <input
            type="password"
            required
            minLength={6}
            value={f.password}
            onChange={set('password')}
            className={input}
          />
        </Field>
        <Field label="NIM">
          <input required minLength={5} value={f.nim} onChange={set('nim')} className={input} />
        </Field>
        <Field label="Nama lengkap">
          <input required minLength={2} value={f.full_name} onChange={set('full_name')} className={input} />
        </Field>
        <Field label="Fakultas">
          <input required minLength={2} value={f.faculty} onChange={set('faculty')} className={input} />
        </Field>
        <Field label="Program studi">
          <input required minLength={2} value={f.major} onChange={set('major')} className={input} />
        </Field>
        <Field label="Semester (1–14)">
          <input
            type="number"
            required
            min={1}
            max={14}
            value={f.semester}
            onChange={set('semester')}
            className={input}
          />
        </Field>
        <Field label="Keahlian (pisahkan dengan koma)">
          <input
            value={f.skills}
            onChange={set('skills')}
            placeholder="React, UI/UX, Python"
            className={input}
          />
        </Field>
        <Field label="Kontak (WhatsApp / ID Line)">
          <input
            required
            minLength={5}
            value={f.contact_info}
            onChange={set('contact_info')}
            className={input}
          />
        </Field>
        <Field label="Bio (opsional)">
          <textarea value={f.bio} onChange={set('bio')} rows={3} className={input} />
        </Field>
        <Field label="Link portofolio (opsional)">
          <input
            type="url"
            value={f.portfolio_url}
            onChange={set('portfolio_url')}
            placeholder="https://…"
            className={input}
          />
        </Field>
        {err && (
          <p role="alert" className="text-sm font-semibold text-red-600">
            {err}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {busy ? 'Memproses…' : 'Buat akun'}
        </button>
      </form>
      <p className="mt-4 text-sm text-muted">
        Sudah punya akun?{' '}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Masuk
        </Link>
      </p>
    </main>
  );
}
