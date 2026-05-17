'use client';

import { useEffect, useState } from 'react';
import { getSocket } from '@/lib/socket';
import { useStore } from '@/lib/store';

type LiveFeedItem = {
  id: string;
  type: 'join' | 'tournament_start' | 'winner';
  message: string;
  amount?: number;
  createdAt: string;
};

export default function LiveNotifications() {
  const user = useStore((s) => s.user);
  const hydrated = useStore((s) => s.hydrated);
  const [items, setItems] = useState<LiveFeedItem[]>([]);

  useEffect(() => {
    if (!hydrated || !user) return;

    const socket = getSocket();
    if (!socket.connected) socket.connect();
    const token = localStorage.getItem('gc_token') ?? '';

    const handleFeed = (item: LiveFeedItem) => {
      setItems((prev) => [item, ...prev].slice(0, 3));
      setTimeout(() => {
        setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      }, 3500);
    };

    socket.emit('subscribe_live_dashboard', { token });
    socket.on('live_feed', handleFeed);

    return () => {
      socket.off('live_feed', handleFeed);
    };
  }, [hydrated, user]);

  if (!hydrated || !user || items.length === 0) return null;

  return (
    <div className="fixed top-16 left-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {items.map((item) => (
        <div
          key={item.id}
          className="rounded-2xl px-4 py-3 shadow-lg"
          style={{ background: '#111827F2', border: '1px solid #1E293B', color: '#F8FAFC' }}
        >
          <p className="text-xs mb-1" style={{ color: item.type === 'winner' ? '#10B981' : item.type === 'tournament_start' ? '#F59E0B' : '#60A5FA' }}>
            {item.type === 'winner' ? 'Gain crédité' : item.type === 'tournament_start' ? 'Tournoi dispo' : 'Activité live'}
          </p>
          <p className="text-sm font-semibold">{item.message}</p>
        </div>
      ))}
    </div>
  );
}
