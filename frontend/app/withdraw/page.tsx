'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useStore } from '@/lib/store';

const OPERATORS = [
  { key: 'mtn', label: 'MTN Mobile Money' },
  { key: 'moov', label: 'MOOV Money' },
  { key: 'orange', label: 'Orange Money' },
];

type Withdrawal = {
  id: string;
  amount: number;
  method: string;
  payout_number: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
};

type WithdrawResponse = {
  message: string;
  withdrawal: Withdrawal;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Une erreur est survenue';
}

const STATUS_STYLE: Record<string, { color: string; bg: string; label: string }> = {
  pending: { color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', label: 'En attente' },
  approved: { color: '#10B981', bg: 'rgba(16,185,129,0.1)', label: 'Approuvé' },
  rejected: { color: '#EF4444', bg: 'rgba(239,68,68,0.1)', label: 'Rejeté' },
};

export default function WithdrawPage() {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const hydrated = useStore((s) => s.hydrated);
  const balance = useStore((s) => s.balance);
  const setBalance = useStore((s) => s.setBalance);

  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('mtn');
  const [payoutNumber, setPayoutNumber] = useState('');
  const [history, setHistory] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ ok?: string; err?: string } | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { router.push('/login'); return; }

    Promise.all([
      api.wallet.balance() as Promise<{ balance: number }>,
      api.wallet.withdrawals() as Promise<Withdrawal[]>,
    ]).then(([wallet, withdrawals]) => {
      setBalance(wallet.balance);
      setHistory(withdrawals);
    });
  }, [hydrated, user, router, setBalance]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      await api.wallet.withdraw({
        amount: Number(amount),
        method,
        payout_number: payoutNumber,
      }) as WithdrawResponse;

      const [wallet, withdrawals] = await Promise.all([
        api.wallet.balance() as Promise<{ balance: number }>,
        api.wallet.withdrawals() as Promise<Withdrawal[]>,
      ]);
      setBalance(wallet.balance);
      setHistory(withdrawals);
      setAmount('');
      setPayoutNumber('');
      setMessage({ ok: 'Retrait soumis avec succès' });
    } catch (error: unknown) {
      setMessage({ err: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }

  if (!hydrated || !user) return null;

  return (
    <main className="flex flex-col min-h-screen px-4 pt-20 pb-24">
      <div className="rounded-3xl p-5 mb-6" style={{ background: '#111827', border: '1px solid #1E293B' }}>
        <p className="text-sm" style={{ color: '#94A3B8' }}>Solde retirable</p>
        <p className="text-3xl font-black" style={{ color: '#F59E0B' }}>{balance.toLocaleString()} XAF</p>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4 mb-8">
        <input
          type="number"
          min={100}
          max={balance}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Montant à retirer"
          className="px-4 py-3 rounded-xl text-sm outline-none"
          style={{ background: '#111827', border: '1px solid #1E293B', color: '#F1F5F9' }}
          required
        />

        <div className="grid grid-cols-3 gap-3">
          {OPERATORS.map((operator) => (
            <button
              key={operator.key}
              type="button"
              onClick={() => setMethod(operator.key)}
              className="rounded-xl p-3 text-xs font-semibold border"
              style={{
                background: method === operator.key ? 'rgba(245,158,11,0.1)' : '#111827',
                borderColor: method === operator.key ? '#F59E0B' : '#1E293B',
                color: '#F1F5F9',
              }}
            >
              {operator.label}
            </button>
          ))}
        </div>

        <input
          type="tel"
          value={payoutNumber}
          onChange={(e) => setPayoutNumber(e.target.value)}
          placeholder="Numéro à créditer"
          className="px-4 py-3 rounded-xl text-sm outline-none"
          style={{ background: '#111827', border: '1px solid #1E293B', color: '#F1F5F9' }}
          required
        />

        {message?.ok && <p className="text-sm text-center py-2 rounded-lg" style={{ color: '#10B981', background: 'rgba(16,185,129,0.1)' }}>{message.ok}</p>}
        {message?.err && <p className="text-sm text-center py-2 rounded-lg" style={{ color: '#EF4444', background: 'rgba(239,68,68,0.1)' }}>{message.err}</p>}

        <button
          type="submit"
          disabled={loading}
          className="py-4 rounded-2xl font-bold text-white text-lg transition-opacity"
          style={{ background: 'linear-gradient(135deg, #F59E0B, #D97706)', opacity: loading ? 0.6 : 1 }}
        >
          {loading ? 'Traitement...' : 'Demander un retrait'}
        </button>
      </form>

      <h2 className="font-bold mb-3" style={{ color: '#94A3B8' }}>Historique des retraits</h2>
      <div className="flex flex-col gap-3">
        {history.map((item) => {
          const status = STATUS_STYLE[item.status];
          return (
            <div key={item.id} className="rounded-2xl p-4 flex items-center justify-between" style={{ background: '#111827', border: '1px solid #1E293B' }}>
              <div>
                <p className="font-bold" style={{ color: '#F1F5F9' }}>{Number(item.amount).toLocaleString()} XAF</p>
                <p className="text-xs" style={{ color: '#64748B' }}>
                  {item.method.toUpperCase()} · {item.payout_number} · {new Date(item.created_at).toLocaleDateString('fr-FR')}
                </p>
              </div>
              <span className="text-xs px-2 py-1 rounded-full font-bold" style={{ color: status.color, background: status.bg }}>
                {status.label}
              </span>
            </div>
          );
        })}
      </div>
    </main>
  );
}
