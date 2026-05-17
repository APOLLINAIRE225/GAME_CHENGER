import { useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { io, Socket } from 'socket.io-client';
import { BASE_URL } from '../api/client';
import { useAuthStore } from '../store/authStore';

let sharedSocket: Socket | null = null;

export function getGameSocket(): Socket {
  if (!sharedSocket) {
    sharedSocket = io(`${BASE_URL}/game`, {
      transports: ['websocket'],
      autoConnect: false,
    });
  }
  return sharedSocket;
}

export function disconnectGameSocket() {
  if (sharedSocket) {
    sharedSocket.disconnect();
    sharedSocket = null;
  }
}

interface UseGameSocketOptions {
  onSessionReplaced?: () => void;
}

export function useGameSocket(options?: UseGameSocketOptions) {
  const token = useAuthStore((s) => s.token);
  const socketRef = useRef<Socket>(getGameSocket());

  useEffect(() => {
    const socket = socketRef.current;

    const handleSessionReplaced = () => {
      Alert.alert('Session remplacée', 'Tu as été connecté(e) depuis un autre appareil.');
      options?.onSessionReplaced?.();
    };

    socket.on('session_replaced', handleSessionReplaced);
    return () => {
      socket.off('session_replaced', handleSessionReplaced);
    };
  }, [options?.onSessionReplaced]);

  function joinTournament(level: string) {
    socketRef.current.emit('join_tournament', { token, level });
  }

  function resumeTournament(tournamentId: string) {
    socketRef.current.emit('resume_tournament', { token, tournamentId });
  }

  function subscribeLiveDashboard() {
    socketRef.current.emit('subscribe_live_dashboard', { token });
  }

  function connect() {
    if (!socketRef.current.connected) {
      socketRef.current.connect();
    }
  }

  function disconnect() {
    socketRef.current.disconnect();
  }

  return {
    socket: socketRef.current,
    connect,
    disconnect,
    joinTournament,
    resumeTournament,
    subscribeLiveDashboard,
  };
}
