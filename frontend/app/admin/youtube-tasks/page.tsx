'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useStore } from '@/lib/store';

type YouTubeTask = {
  id: string;
  title: string;
  description?: string | null;
  youtube_url: string;
  reward_amount: number;
  verification_type: string;
  status: string;
  max_attempts_per_user: number;
  secret_code_admin_value?: string | null;
  claim_count?: number;
  rewarded_count?: number;
  suspicious_count?: number;
};

type AdminClaim = {
  id: string;
  user_id: string;
  username?: string | null;
  email?: string | null;
  status: string;
  attempt_count: number;
  opened_at?: string | null;
  rewarded_at?: string | null;
  revoked_at?: string | null;
  revocation_reason?: string | null;
  submitted_code?: string | null;
  opened_ip?: string | null;
  claim_ip?: string | null;
  heartbeat_count?: number;
  behavior_score?: number | null;
  risk_score?: number | null;
  risk_status?: string | null;
  review_required?: boolean;
  cooling_until?: string | null;
  device_fingerprint_open?: string | null;
  device_fingerprint_claim?: string | null;
  suspicious: boolean;
  risk_level: 'low' | 'medium' | 'high';
  risk_reasons: string[];
};

type AuditPayload = {
  task: YouTubeTask;
  claims: AdminClaim[];
};

export default function AdminYouTubeTasksPage() {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const hydrated = useStore((s) => s.hydrated);

  const [tasks, setTasks] = useState<YouTubeTask[]>([]);
  const [audits, setAudits] = useState<Record<string, AuditPayload>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    youtube_url: '',
    reward_amount: '',
    secret_code: '',
  });

  async function loadTasks() {
    const data = await api.admin.youtubeTasks() as YouTubeTask[];
    setTasks(data);
  }

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (user.role !== 'admin') {
      router.push('/dashboard');
      return;
    }

    loadTasks()
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Chargement impossible'))
      .finally(() => setLoading(false));
  }, [hydrated, router, user]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.admin.createYouTubeTask({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        youtube_url: form.youtube_url.trim(),
        reward_amount: Number(form.reward_amount),
        secret_code: form.secret_code.trim(),
        status: 'active',
        max_attempts_per_user: 3,
      });
      setForm({
        title: '',
        description: '',
        youtube_url: '',
        reward_amount: '',
        secret_code: '',
      });
      await loadTasks();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Creation impossible');
    } finally {
      setSubmitting(false);
    }
  }

  async function changeStatus(taskId: string, status: 'active' | 'draft' | 'archived') {
    setBusyTaskId(taskId);
    setError(null);
    try {
      await api.admin.updateYouTubeTask(taskId, { status });
      await loadTasks();
      if (audits[taskId]) await loadAudit(taskId);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Mise a jour impossible');
    } finally {
      setBusyTaskId(null);
    }
  }

  async function loadAudit(taskId: string) {
    setBusyTaskId(taskId);
    setError(null);
    try {
      const payload = await api.admin.youtubeTaskAudit(taskId) as AuditPayload;
      setAudits((current) => ({ ...current, [taskId]: payload }));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Audit impossible');
    } finally {
      setBusyTaskId(null);
    }
  }

  async function revokeClaim(taskId: string, claimId: string) {
    const reason = window.prompt('Raison de revocation', 'Suspicious YouTube reward claim');
    if (reason === null) return;
    setBusyTaskId(taskId);
    setError(null);
    try {
      await api.admin.revokeYouTubeTaskClaim(taskId, claimId, { reason });
      await loadTasks();
      await loadAudit(taskId);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Revocation impossible');
      setBusyTaskId(null);
    }
  }

  if (!hydrated || !user) return null;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <div className="corp-stack-card">
        <p className="text-[11px] font-black uppercase tracking-[0.28em] text-[#FDBA74]">
          Admin
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-[-0.05em] text-white">
          Missions YouTube
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-[#CBD5E1]">
          Cree des missions, change leur statut, inspecte les claims, repere les comportements suspects et revoque
          les rewards invalides.
        </p>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <section className="corp-stack-card">
          <h2 className="text-xl font-black text-white">Nouvelle mission</h2>
          <form className="mt-4 space-y-3" onSubmit={submit}>
            <input
              value={form.title}
              onChange={(e) => setForm((current) => ({ ...current, title: e.target.value }))}
              placeholder="Titre"
              className="w-full rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none"
            />
            <textarea
              value={form.description}
              onChange={(e) => setForm((current) => ({ ...current, description: e.target.value }))}
              placeholder="Description"
              className="min-h-28 w-full rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none"
            />
            <input
              value={form.youtube_url}
              onChange={(e) => setForm((current) => ({ ...current, youtube_url: e.target.value }))}
              placeholder="Lien YouTube"
              className="w-full rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={form.reward_amount}
                onChange={(e) => setForm((current) => ({ ...current, reward_amount: e.target.value }))}
                placeholder="Montant XAF"
                className="w-full rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none"
              />
              <input
                value={form.secret_code}
                onChange={(e) => setForm((current) => ({ ...current, secret_code: e.target.value }))}
                placeholder="Code secret"
                className="w-full rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm uppercase text-white outline-none"
              />
            </div>
            {error ? <p className="text-sm text-[#FCA5A5]">{error}</p> : null}
            <button
              type="submit"
              disabled={submitting}
              className="rounded-2xl bg-[#C26040] px-5 py-3 text-sm font-black text-white disabled:opacity-70"
            >
              {submitting ? 'Creation...' : 'Creer la mission'}
            </button>
          </form>
        </section>

        <section className="corp-stack-card">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black text-white">Controle et audit</h2>
            <a href="/admin" className="corp-inline-link">
              Retour admin
            </a>
          </div>

          <div className="mt-4 space-y-4">
            {loading ? <p className="text-sm text-[#94A3B8]">Chargement...</p> : null}
            {!loading && tasks.length === 0 ? (
              <p className="text-sm text-[#94A3B8]">Aucune mission disponible.</p>
            ) : null}
            {tasks.map((task) => {
              const audit = audits[task.id];
              return (
                <article key={task.id} className="rounded-[24px] border border-white/10 bg-white/[0.04] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="max-w-2xl">
                      <h3 className="text-base font-extrabold text-white">{task.title}</h3>
                      <p className="mt-1 text-xs font-black uppercase tracking-[0.18em] text-[#FDBA74]">
                        {task.status} · {task.verification_type}
                      </p>
                      <p className="mt-3 break-all text-sm leading-6 text-[#CBD5E1]">{task.youtube_url}</p>
                      <p className="mt-2 text-xs font-black uppercase tracking-[0.16em] text-[#FDE68A]">
                        Code secret admin: {task.secret_code_admin_value || 'non disponible'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-black text-[#FDE68A]">
                        {Number(task.reward_amount).toLocaleString()} XAF
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-black text-white">
                        Claims {task.claim_count ?? 0}
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-black text-white">
                        Rewarded {task.rewarded_count ?? 0}
                      </span>
                      <span className="rounded-full border border-[#7F1D1D] bg-[#7F1D1D]/30 px-3 py-1 text-xs font-black text-[#FCA5A5]">
                        Suspicious {task.suspicious_count ?? 0}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => changeStatus(task.id, 'active')}
                      disabled={busyTaskId === task.id}
                      className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-black text-emerald-200"
                    >
                      Activer
                    </button>
                    <button
                      type="button"
                      onClick={() => changeStatus(task.id, 'draft')}
                      disabled={busyTaskId === task.id}
                      className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-black text-amber-200"
                    >
                      Pause
                    </button>
                    <button
                      type="button"
                      onClick={() => changeStatus(task.id, 'archived')}
                      disabled={busyTaskId === task.id}
                      className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-black text-white"
                    >
                      Archiver
                    </button>
                    <button
                      type="button"
                      onClick={() => loadAudit(task.id)}
                      disabled={busyTaskId === task.id}
                      className="rounded-xl bg-[#C26040] px-3 py-2 text-xs font-black text-white"
                    >
                      {busyTaskId === task.id ? 'Chargement...' : 'Inspecter les claims'}
                    </button>
                  </div>

                  {audit ? (
                    <div className="mt-4 space-y-3 rounded-[20px] border border-white/10 bg-black/20 p-3">
                      {audit.claims.length === 0 ? (
                        <p className="text-sm text-[#94A3B8]">Aucune tentative enregistree pour cette mission.</p>
                      ) : null}
                      {audit.claims.map((claim) => (
                        <div key={claim.id} className="rounded-[18px] border border-white/10 bg-white/[0.04] p-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-extrabold text-white">
                                {claim.username || 'Utilisateur inconnu'}
                              </p>
                              <p className="text-xs text-[#94A3B8]">{claim.email || claim.user_id}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] font-black text-white">
                                {claim.status}
                              </span>
                              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] font-black text-white">
                                Attempts {claim.attempt_count}
                              </span>
                              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] font-black text-white">
                                HB {claim.heartbeat_count ?? 0}
                              </span>
                              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] font-black text-white">
                                Risk {claim.risk_score ?? 'n/a'}
                              </span>
                              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] font-black text-white">
                                Behavior {claim.behavior_score ?? 'n/a'}
                              </span>
                              {claim.suspicious ? (
                                <span className="rounded-full border border-[#7F1D1D] bg-[#7F1D1D]/30 px-2 py-1 text-[11px] font-black text-[#FCA5A5]">
                                  {claim.risk_level}
                                </span>
                              ) : null}
                            </div>
                          </div>
                          <div className="mt-3 space-y-1 text-xs text-[#CBD5E1]">
                            <p>Opened: {claim.opened_at ?? 'n/a'}</p>
                            <p>Rewarded: {claim.rewarded_at ?? 'n/a'}</p>
                            <p>Code submitted: {claim.submitted_code ?? 'n/a'}</p>
                            <p>Risk status: {claim.risk_status ?? 'n/a'}</p>
                            <p>Review required: {claim.review_required ? 'yes' : 'no'}</p>
                            {claim.cooling_until ? <p>Cooling until: {claim.cooling_until}</p> : null}
                            <p>IP open: {claim.opened_ip ?? 'n/a'}</p>
                            <p>IP claim: {claim.claim_ip ?? 'n/a'}</p>
                            <p className="break-all">FP open: {claim.device_fingerprint_open ?? 'n/a'}</p>
                            <p className="break-all">FP claim: {claim.device_fingerprint_claim ?? 'n/a'}</p>
                            {claim.revoked_at ? <p>Revoked: {claim.revoked_at}</p> : null}
                            {claim.revocation_reason ? <p>Reason: {claim.revocation_reason}</p> : null}
                            {claim.risk_reasons.map((reason) => (
                              <p key={reason} className="text-[#FCA5A5]">
                                Risk: {reason}
                              </p>
                            ))}
                          </div>
                          {claim.status === 'rewarded' ? (
                            <button
                              type="button"
                              onClick={() => revokeClaim(task.id, claim.id)}
                              className="mt-3 rounded-xl border border-[#7F1D1D] bg-[#7F1D1D]/30 px-3 py-2 text-xs font-black text-[#FCA5A5]"
                            >
                              Revoquer la reward
                            </button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
