'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useStore } from '@/lib/store';

type AuthResponse = {
  token: string;
  user: {
    id: string;
    username: string;
    email: string;
    role: string;
  };
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Une erreur est survenue';
}

export default function RegisterPage() {
  const router = useRouter();
  const setAuth = useStore((s) => s.setAuth);
  const [form, setForm] = useState({ username: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function field(k: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const body = { ...form, phone: form.phone || undefined };
      const res = await api.auth.register(body) as AuthResponse;
      sessionStorage.setItem('gc_install_prompt_after_login', '1');
      sessionStorage.removeItem('gc_install_prompt_dismissed');
      setAuth(res.user, res.token);
      router.push('/deposit');
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="min-h-screen px-4 py-6 flex items-center justify-center"
      style={{
        background:
          'radial-gradient(circle at top right, rgba(59,130,246,0.18), transparent 24%), radial-gradient(circle at bottom left, rgba(34,197,94,0.14), transparent 28%), #050816',
      }}
    >
      <div className="w-full max-w-sm rounded-[34px] p-3" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(148,163,184,0.15)' }}>
        <section
          className="rounded-[30px] overflow-hidden auth-screen-enter"
          style={{ background: 'linear-gradient(180deg, #08111F 0%, #0F172A 46%, #111827 100%)' }}
        >
          <div className="px-5 pt-4 pb-3 flex items-center justify-between text-[11px] font-semibold" style={{ color: '#CBD5E1' }}>
            <span>9:41</span>
            <span style={{ letterSpacing: '0.18em' }}>4G 100%</span>
          </div>

          <div className="px-5 pt-2 pb-6">
            <div className="auth-float-up" style={{ animationDelay: '80ms' }}>
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center overflow-hidden"
                  style={{ background: 'linear-gradient(135deg, rgba(37,99,235,0.24), rgba(15,23,42,0.95))', border: '1px solid rgba(96,165,250,0.24)' }}
                >
                  <Image src="/icons/icon-192.png" alt="Game Changer" width={34} height={34} />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] font-bold" style={{ color: '#64748B' }}>
                    Société
                  </p>
                  <p className="text-base font-black" style={{ color: '#F8FAFC' }}>
                    GAME CHANGER
                  </p>
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-4 auth-float-up" style={{ background: 'rgba(59,130,246,0.12)', color: '#93C5FD', border: '1px solid rgba(59,130,246,0.22)', animationDelay: '140ms' }}>
              <span className="w-2 h-2 rounded-full" style={{ background: '#3B82F6' }} />
              <span className="text-[11px] font-bold">Création sécurisée</span>
            </div>

            <div className="mb-5 auth-float-up" style={{ animationDelay: '200ms' }}>
              <h1 className="text-[28px] leading-tight font-black mt-2" style={{ color: '#F8FAFC' }}>
                Créer un compte
                <br />
                comme sur une app
              </h1>
              <p className="text-sm mt-3 max-w-[18rem]" style={{ color: '#94A3B8' }}>
                Ouverture rapide, interface simple, accès fiable à ton portefeuille et aux tournois live.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-5 auth-float-up" style={{ animationDelay: '260ms' }}>
              {[
                ['Profil', 'Instant'],
                ['Wallet', 'Protégé'],
                ['Tournois', 'Live'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl px-3 py-3" style={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(30,41,59,0.95)' }}>
                  <p className="text-[10px] uppercase tracking-[0.16em]" style={{ color: '#64748B' }}>{label}</p>
                  <p className="text-sm font-black mt-1" style={{ color: '#F8FAFC' }}>{value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-[28px] p-4 auth-float-up" style={{ background: '#F8FAFC', animationDelay: '320ms' }}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: '#64748B' }}>
                    Nouveau compte
                  </p>
                  <p className="text-lg font-black mt-1" style={{ color: '#0F172A' }}>
                    Inscription
                  </p>
                </div>
                <Link
                  href="/login"
                  className="px-3 py-2 rounded-full text-xs font-bold"
                  style={{ background: '#E2E8F0', color: '#0F172A' }}
                >
                  J&apos;ai déjà un compte
                </Link>
              </div>

              <form onSubmit={submit} className="flex flex-col gap-3">
                {[
                  { key: 'username', label: 'Pseudo', placeholder: "Nom d'utilisateur", type: 'text', required: true },
                  { key: 'email', label: 'Email', placeholder: 'Adresse email', type: 'email', required: true },
                  { key: 'password', label: 'Mot de passe', placeholder: '8 caractères minimum', type: 'password', required: true },
                  { key: 'phone', label: 'Téléphone', placeholder: 'Optionnel', type: 'tel', required: false },
                ].map(({ key, label, placeholder, type, required }) => (
                  <label key={key} className="block">
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: '#64748B' }}>
                      {label}
                    </span>
                    {key === 'password' ? (
                      <div className="relative mt-2">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          placeholder={placeholder}
                          value={form.password}
                          onChange={field('password')}
                          required={required}
                          className="w-full px-4 py-3.5 rounded-2xl text-sm outline-none pr-12"
                          style={{ background: '#E2E8F0', border: '1px solid #CBD5E1', color: '#0F172A' }}
                          suppressHydrationWarning
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1"
                          style={{ color: '#64748B' }}
                          tabIndex={-1}
                        >
                          {showPassword ? (
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                          ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                          )}
                        </button>
                      </div>
                    ) : (
                      <input
                        type={type}
                        placeholder={placeholder}
                        value={form[key as keyof typeof form]}
                        onChange={field(key as keyof typeof form)}
                        required={required}
                        className="w-full mt-2 px-4 py-3.5 rounded-2xl text-sm outline-none"
                        style={{ background: '#E2E8F0', border: '1px solid #CBD5E1', color: '#0F172A' }}
                        suppressHydrationWarning
                      />
                    )}
                  </label>
                ))}

                {error && (
                  <p className="text-sm text-center py-3 px-3 rounded-2xl" style={{ color: '#B91C1C', background: '#FEE2E2' }}>
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="py-4 rounded-2xl font-black text-white transition-opacity"
                  style={{ background: 'linear-gradient(135deg, #0F172A, #2563EB)', opacity: loading ? 0.65 : 1 }}
                >
                  {loading ? 'Création...' : 'Créer mon compte'}
                </button>
              </form>

              <p className="text-xs text-center mt-4" style={{ color: '#64748B' }}>
                Les accès et informations de compte restent sécurisés.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
