'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/lib/store';

const NAV = [
  { href: '/',           icon: '🏠', label: 'Accueil'  },
  { href: '/deposit',    icon: '💰', label: 'Dépôt'    },
  { href: '/withdraw',   icon: '📤', label: 'Retrait'  },
  { href: '/tournament', icon: '🏆', label: 'Tournois' },
  { href: '/leaderboard', icon: '🥇', label: 'Classement' },
  { href: '/dashboard',  icon: '📊', label: 'Profil'   },
];

export default function Navbar() {
  const pathname = usePathname();
  const user     = useStore((s) => s.user);
  const balance  = useStore((s) => s.balance);
  const logout   = useStore((s) => s.logout);
  const hydrated = useStore((s) => s.hydrated);

  if (!hydrated || !user) return null;

  const links = user.role === 'admin'
    ? [...NAV, { href: '/admin', icon: '⚙️', label: 'Admin' }]
    : NAV;

  return (
    <>
      {/* Top bar */}
      <header
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3"
        style={{ background: '#0A0F1E', borderBottom: '1px solid #1E293B' }}
      >
        <span className="font-black text-sm tracking-widest" style={{ color: '#3B82F6' }}>
          GAME CHANGER
        </span>
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold" style={{ color: '#F59E0B' }}>
            {balance.toLocaleString()} XAF
          </span>
          <button
            onClick={logout}
            className="text-xs px-3 py-1 rounded-lg"
            style={{ background: '#1E293B', color: '#94A3B8' }}
          >
            Quitter
          </button>
        </div>
      </header>

      {/* Bottom navigation (mobile first) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 flex"
        style={{
          background: '#0A0F1E',
          borderTop: '1px solid #1E293B',
          paddingBottom: 'env(safe-area-inset-bottom)',
          minHeight: 'var(--gc-bottom-nav-height)',
        }}
      >
        {links.map(({ href, icon, label }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className="flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors"
              style={{ color: active ? '#3B82F6' : '#475569' }}
            >
              <span className="text-xl leading-none">{icon}</span>
              <span className="text-[10px] font-semibold">{label}</span>
              {active && (
                <span
                  className="absolute bottom-0 h-[2px] w-8 rounded-full"
                  style={{ background: '#3B82F6' }}
                />
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
