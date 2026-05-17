'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useStore } from '@/lib/store';
import { useRouter } from 'next/navigation';

const TIERS = [
  { key: 'V1', amount: 500,   gain: '2 500'  },
  { key: 'V2', amount: 2000,  gain: '10 000' },
  { key: 'V3', amount: 5000,  gain: '25 000' },
  { key: 'V4', amount: 10000, gain: '60 000' },
];

type DepositResponse = {
  message: string;
  payment_url?: string;
  transaction_id?: string;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Une erreur est survenue';
}

export default function DepositPage() {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const hydrated = useStore((s) => s.hydrated);

  const [tier, setTier] = useState('V1');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok?: string; err?: string } | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) { router.push('/login'); return; }
  }, [hydrated, user, router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const transactionId = params.get('transaction_id');
    const status = params.get('status');
    if (!transactionId || status === 'failed') {
      if (status === 'failed') setResult({ err: 'Paiement annulé ou échoué.' });
      return;
    }
    setResult({ ok: 'Vérification du paiement en cours...' });

    let attempts = 0;
    const poll = async () => {
      attempts++;
      try {
        const res = await api.deposit.verify(transactionId) as { status: string };
        if (res.status === 'approved') {
          const balance = await api.wallet.balance() as { balance: number };
          useStore.getState().setBalance(balance.balance);
          setResult({ ok: 'Paiement confirmé ! Ton wallet a été crédité.' });
          return;
        }
        if (res.status === 'rejected') {
          setResult({ err: 'Paiement rejeté par CinetPay.' });
          return;
        }
      } catch {
        // silently retry
      }
      if (attempts < 6) setTimeout(poll, 3000);
      else setResult({ ok: 'Paiement reçu. Ton wallet sera crédité sous peu.' });
    };
    poll();
  }, []);

  const selectedTier = TIERS.find((t) => t.key === tier)!;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    setLoading(true);
    try {
      const res = await api.deposit.create({ amount: selectedTier.amount, method: 'cinetpay', tier }) as DepositResponse;
      if (res.payment_url) {
        window.location.href = res.payment_url;
        return;
      }
      setResult({ ok: res.message });
    } catch (err: unknown) {
      setResult({ err: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }

  if (!hydrated || !user) return null;

  return (
    <main className="flex flex-col items-center min-h-screen px-4 py-10">
      <h2 className="text-2xl font-black mb-1" style={{ color: '#F1F5F9' }}>
        Faire un dépôt
      </h2>
      <p className="text-sm mb-8" style={{ color: '#94A3B8' }}>Choisissez un niveau et un opérateur</p>

      {/* Sélection niveau */}
      <div className="grid grid-cols-4 gap-2 w-full max-w-sm mb-6">
        {TIERS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTier(t.key)}
            className="rounded-xl py-3 flex flex-col items-center gap-1 border transition-all"
            style={{
              background:   tier === t.key ? 'rgba(59,130,246,0.15)' : '#111827',
              borderColor:  tier === t.key ? '#3B82F6' : '#1E293B',
              boxShadow:    tier === t.key ? '0 0 14px rgba(59,130,246,0.25)' : 'none',
            }}
          >
            <span className="text-xs font-bold" style={{ color: tier === t.key ? '#60A5FA' : '#64748B' }}>
              {t.key}
            </span>
            <span className="text-xs" style={{ color: '#F1F5F9' }}>{t.amount} XAF</span>
          </button>
        ))}
      </div>

      {/* Gain potentiel */}
      <div className="w-full max-w-sm mb-6 rounded-2xl p-4 flex justify-between items-center"
        style={{ background: '#111827', border: '1px solid #1E293B' }}>
        <span style={{ color: '#94A3B8' }}>Gain potentiel</span>
        <span className="font-bold text-lg" style={{ color: '#F59E0B' }}>
          {selectedTier.gain} XAF
        </span>
      </div>

      {/* Paiement CinetPay */}
      <div className="w-full max-w-sm mb-4 rounded-2xl p-4"
        style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
        <p className="text-xs mb-1" style={{ color: '#94A3B8' }}>Paiement securise via CinetPay</p>
        <p className="text-xl font-black" style={{ color: '#F59E0B' }}>{selectedTier.amount} XAF</p>
        <p className="text-xs mt-1" style={{ color: '#64748B' }}>Mobile Money et autres moyens actives sur ton compte marchand</p>
      </div>

      <form onSubmit={submit} className="w-full max-w-sm flex flex-col gap-4">
        {result?.ok && (
          <p className="text-sm text-center py-2 rounded-lg" style={{ color: '#10B981', background: 'rgba(16,185,129,0.1)' }}>
            {result.ok}
          </p>
        )}
        {result?.err && (
          <p className="text-sm text-center py-2 rounded-lg" style={{ color: '#EF4444', background: 'rgba(239,68,68,0.1)' }}>
            {result.err}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="py-4 rounded-2xl font-bold text-white text-lg transition-opacity"
          style={{
            background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)',
            boxShadow: '0 0 24px rgba(59,130,246,0.35)',
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? 'Ouverture CinetPay...' : `Payer ${selectedTier.amount} XAF`}
        </button>
      </form>
    </main>
  );
}
