'use client';
import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

const input =
  'mt-1 w-full rounded-md border border-line bg-white px-3 py-2.5 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setErr('Email atau kata sandi salah.');
      return;
    }
    router.push('/');
    router.refresh();
  }

  return (
    <main id="konten" className="mx-auto w-full max-w-md flex-1 px-5 py-12">
      <h1 className="font-display text-3xl font-bold text-ink">Masuk</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block text-sm font-semibold text-ink">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={input}
          />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Kata sandi
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
          />
        </label>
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
          {busy ? 'Memproses…' : 'Masuk'}
        </button>
      </form>
      <p className="mt-4 text-sm text-muted">
        Belum punya akun?{' '}
        <Link href="/register" className="font-semibold text-brand hover:underline">
          Daftar
        </Link>
      </p>
    </main>
  );
}
