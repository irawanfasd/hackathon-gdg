'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiError, apiFetch } from '@/lib/api';
import { supabaseBrowser } from '@/lib/supabase/client';

type Me = { full_name: string; role: 'student' | 'admin' };
type State =
  | { kind: 'loading' }
  | { kind: 'out' }
  | { kind: 'noprofile'; email: string }
  | { kind: 'in'; me: Me };

const link = 'text-sm font-semibold text-brand hover:underline';

export default function AuthNav() {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: 'loading' });

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().auth.getUser();
    if (!data.user) {
      setState({ kind: 'out' });
      return;
    }
    try {
      const r = await apiFetch<{ user: Me }>('/api/me');
      setState({ kind: 'in', me: r.user });
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setState({ kind: 'noprofile', email: data.user.email ?? '' });
      } else {
        setState({ kind: 'out' });
      }
    }
  }, []);

  useEffect(() => {
    load();
    const { data: sub } = supabaseBrowser().auth.onAuthStateChange(() => {
      // jangan await di dalam callback ini: tunda ke tick berikutnya
      setTimeout(load, 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  async function logout() {
    await supabaseBrowser().auth.signOut();
    setState({ kind: 'out' });
    router.push('/');
    router.refresh();
  }

  if (state.kind === 'loading') return <span className="text-sm text-muted">…</span>;

  if (state.kind === 'out') {
    return (
      <span className="flex items-center gap-4">
        <Link href="/login" className={link}>
          Masuk
        </Link>
        <Link href="/register" className={link}>
          Daftar
        </Link>
      </span>
    );
  }

  if (state.kind === 'noprofile') {
    return (
      <span className="flex items-center gap-4">
        <Link href="/register" className={link}>
          Lengkapi profil
        </Link>
        <button type="button" onClick={logout} className="text-sm font-semibold text-muted hover:text-ink">
          Keluar
        </button>
      </span>
    );
  }

  return (
    <span className="flex items-center gap-4">
      <span className="text-sm font-semibold text-ink">{state.me.full_name}</span>
      {state.me.role === 'admin' && <span className="rounded bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-dark">Admin</span>}
      <button type="button" onClick={logout} className="text-sm font-semibold text-muted hover:text-ink">
        Keluar
      </button>
    </span>
  );
}
