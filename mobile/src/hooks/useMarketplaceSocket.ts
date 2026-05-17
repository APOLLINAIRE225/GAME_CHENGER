import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { BASE_URL } from '../api/client';
import { useAuthStore } from '../store/authStore';

let sharedMarketplaceSocket: Socket | null = null;

export function getMarketplaceSocket(): Socket {
  if (!sharedMarketplaceSocket) {
    sharedMarketplaceSocket = io(`${BASE_URL}/marketplace`, {
      transports: ['websocket'],
      autoConnect: false,
    });
  }
  return sharedMarketplaceSocket;
}

export function useMarketplaceSocket() {
  const token = useAuthStore((s) => s.token);
  const socketRef = useRef<Socket>(getMarketplaceSocket());

  useEffect(() => {
    const socket = socketRef.current;
    if (!token) return;

    if (!socket.connected) {
      socket.connect();
    }

    socket.emit('subscribe_marketplace_orders', { token });
  }, [token]);

  return {
    socket: socketRef.current,
  };
}
