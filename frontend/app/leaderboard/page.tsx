'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

type Entry = {
  rank: number;
  username: string;
  total_score: number;
  matches: number;
  wins: number;
};

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    api.wallet.leaderboard().then((data) => setEntries(data as Entry[])).catch(() => {});
  }, []);

  return (
    <main className="flex flex-col min-h-screen px-4 pt-20 pb-24">
      <div className="mb-6">
        <h1 className="text-2xl font-black" style={{ color: '#F1F5F9' }}>Classement</h1>
        <p className="text-sm" style={{ color: '#64748B' }}>Top joueurs par score cumulé</p>
      </div>

      <div className="flex flex-col gap-3">
        {entries.map((entry) => (
          <div key={entry.username} className="rounded-3xl p-4 flex items-center justify-between" style={{ background: '#111827', border: '1px solid #1E293B' }}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center font-black" style={{ background: entry.rank <= 3 ? 'rgba(245,158,11,0.15)' : '#0A0F1E', color: entry.rank <= 3 ? '#F59E0B' : '#94A3B8' }}>
                #{entry.rank}
              </div>
              <div>
                <p className="font-bold" style={{ color: '#F1F5F9' }}>{entry.username}</p>
                <p className="text-xs" style={{ color: '#64748B' }}>{entry.matches} parties · {entry.wins} victoires</p>
              </div>
            </div>
            <p className="font-black" style={{ color: '#3B82F6' }}>{entry.total_score}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
