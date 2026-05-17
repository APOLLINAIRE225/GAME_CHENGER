'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

export default function InstallAppPrompt() {
  const user     = useStore((s) => s.user);
  const hydrated = useStore((s) => s.hydrated);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalling, setIsInstalling]     = useState(false);
  const [isInstalled, setIsInstalled]       = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches,
  );

  useEffect(() => {
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  if (!hydrated || !user || isInstalled || !deferredPrompt) return null;

  async function install() {
    if (!deferredPrompt) return;
    setIsInstalling(true);
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } finally {
      setIsInstalling(false);
    }
  }

  return (
    <button
      type="button"
      onClick={install}
      disabled={isInstalling}
      className="fixed right-4 z-40 px-4 py-3 rounded-2xl text-sm font-black text-white shadow-lg active:scale-95 transition-transform"
      style={{
        bottom: 'calc(var(--gc-bottom-nav-height) + env(safe-area-inset-bottom) + 16px)',
        background: 'linear-gradient(135deg, #2563EB, #0F172A)',
        boxShadow: '0 14px 30px rgba(37,99,235,0.28)',
        opacity: isInstalling ? 0.65 : 1,
      }}
    >
      {isInstalling ? 'Installation…' : 'Installer l\'app'}
    </button>
  );
}
