import { useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import * as adminApi from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { AdminYouTubeTaskClaim, YouTubeTask, YouTubeTaskAudit } from '../../types';
import { useAppTheme } from '../../theme/appTheme';

type FormState = {
  title: string;
  description: string;
  youtube_url: string;
  reward_amount: string;
  secret_code: string;
};

const INITIAL_FORM: FormState = {
  title: '',
  description: '',
  youtube_url: '',
  reward_amount: '',
  secret_code: '',
};

export default function YouTubeTasksAdminScreen({ navigation }: any) {
  const theme = useAppTheme();
  const [tasks, setTasks] = useState<YouTubeTask[]>([]);
  const [audits, setAudits] = useState<Record<string, YouTubeTaskAudit>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);

  async function loadTasks() {
    const response = await adminApi.getYouTubeTasksAdmin();
    setTasks(response.data);
  }

  useEffect(() => {
    loadTasks()
      .catch((error) => {
        Alert.alert('Missions YouTube', getApiErrorMessage(error, 'Chargement impossible.'));
      })
      .finally(() => setLoading(false));
  }, []);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await loadTasks();
    } catch (error) {
      Alert.alert('Missions YouTube', getApiErrorMessage(error, 'Actualisation impossible.'));
    } finally {
      setRefreshing(false);
    }
  }

  async function submit() {
    if (!form.title.trim() || !form.youtube_url.trim() || !form.reward_amount.trim() || !form.secret_code.trim()) {
      Alert.alert('Mission YouTube', 'Titre, lien YouTube, montant et code sont requis.');
      return;
    }

    setSubmitting(true);
    try {
      await adminApi.createYouTubeTask({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        youtube_url: form.youtube_url.trim(),
        reward_amount: Number(form.reward_amount),
        secret_code: form.secret_code.trim(),
        status: 'active',
        max_attempts_per_user: 3,
      });
      setForm(INITIAL_FORM);
      await loadTasks();
      Alert.alert('Mission YouTube', 'Mission creee et activee.');
    } catch (error) {
      Alert.alert('Mission YouTube', getApiErrorMessage(error, 'Creation impossible.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function changeStatus(taskId: string, status: 'active' | 'draft' | 'archived') {
    setBusyTaskId(taskId);
    try {
      await adminApi.updateYouTubeTask(taskId, { status });
      await loadTasks();
      if (audits[taskId]) await loadAudit(taskId);
    } catch (error) {
      Alert.alert('Mission YouTube', getApiErrorMessage(error, 'Mise a jour impossible.'));
    } finally {
      setBusyTaskId(null);
    }
  }

  async function loadAudit(taskId: string) {
    setBusyTaskId(taskId);
    try {
      const response = await adminApi.getYouTubeTaskAudit(taskId);
      setAudits((current) => ({ ...current, [taskId]: response.data }));
    } catch (error) {
      Alert.alert('Mission YouTube', getApiErrorMessage(error, 'Audit impossible.'));
    } finally {
      setBusyTaskId(null);
    }
  }

  async function revokeClaim(taskId: string, claim: AdminYouTubeTaskClaim) {
    setBusyTaskId(taskId);
    try {
      await adminApi.revokeYouTubeTaskClaim(taskId, claim.id, 'Revoked by mobile admin after suspicious review');
      await loadTasks();
      await loadAudit(taskId);
      Alert.alert('Mission YouTube', 'Reward revoquee.');
    } catch (error) {
      Alert.alert('Mission YouTube', getApiErrorMessage(error, 'Revocation impossible.'));
      setBusyTaskId(null);
    }
  }

  return (
    <AppScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
      >
        <AppPageHeader
          eyebrow="Admin"
          title="Missions YouTube"
          subtitle="Controle les rewards, les claims suspects et les statuts de campagne."
          onBack={() => navigation.goBack()}
        />

        <AppPanel accent={theme.isDark ? ['#7C2D12', '#B45309', '#451A03'] : ['#F5C093', '#EA8C55', '#C26040']}>
          <Text style={s.heroEyebrow}>Control center</Text>
          <Text style={s.heroTitle}>Fraud review and reward revocation.</Text>
          <Text style={s.heroCopy}>
            Cette vue admin permet maintenant de passer une mission en pause, inspecter les claims et revoquer une reward.
          </Text>
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Nouvelle mission</Text>
          <TextInput
            value={form.title}
            onChangeText={(value) => setForm((current) => ({ ...current, title: value }))}
            placeholder="Titre"
            placeholderTextColor={theme.inputPlaceholder}
            style={[s.input, { color: theme.text, backgroundColor: theme.inputBg, borderColor: theme.border }]}
          />
          <TextInput
            value={form.description}
            onChangeText={(value) => setForm((current) => ({ ...current, description: value }))}
            placeholder="Description"
            placeholderTextColor={theme.inputPlaceholder}
            style={[s.input, s.multilineInput, { color: theme.text, backgroundColor: theme.inputBg, borderColor: theme.border }]}
            multiline
          />
          <TextInput
            value={form.youtube_url}
            onChangeText={(value) => setForm((current) => ({ ...current, youtube_url: value }))}
            placeholder="Lien YouTube"
            placeholderTextColor={theme.inputPlaceholder}
            autoCapitalize="none"
            style={[s.input, { color: theme.text, backgroundColor: theme.inputBg, borderColor: theme.border }]}
          />
          <TextInput
            value={form.reward_amount}
            onChangeText={(value) => setForm((current) => ({ ...current, reward_amount: value }))}
            placeholder="Montant XAF"
            placeholderTextColor={theme.inputPlaceholder}
            keyboardType="numeric"
            style={[s.input, { color: theme.text, backgroundColor: theme.inputBg, borderColor: theme.border }]}
          />
          <TextInput
            value={form.secret_code}
            onChangeText={(value) => setForm((current) => ({ ...current, secret_code: value }))}
            placeholder="Code secret"
            placeholderTextColor={theme.inputPlaceholder}
            autoCapitalize="characters"
            style={[s.input, { color: theme.text, backgroundColor: theme.inputBg, borderColor: theme.border }]}
          />

          <TouchableOpacity
            style={[s.primaryButton, { backgroundColor: theme.accent }, submitting && s.buttonDisabled]}
            disabled={submitting}
            onPress={submit}
          >
            <Text style={s.primaryButtonText}>{submitting ? 'Creation...' : 'Creer la mission'}</Text>
          </TouchableOpacity>
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Missions existantes</Text>
          {loading ? <Text style={[s.metaText, { color: theme.textMuted }]}>Chargement...</Text> : null}
          {!loading && tasks.length === 0 ? (
            <Text style={[s.metaText, { color: theme.textMuted }]}>Aucune mission creee.</Text>
          ) : null}
          {tasks.map((task) => {
            const audit = audits[task.id];
            return (
              <View key={task.id} style={[s.taskCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={s.taskTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.taskTitle, { color: theme.text }]}>{task.title}</Text>
                    <Text style={[s.taskMeta, { color: theme.textMuted }]}>
                      {task.status.toUpperCase()} · {Number(task.reward_amount).toLocaleString()} XAF
                    </Text>
                  </View>
                  <View style={[s.statusPill, { backgroundColor: theme.accentSoft }]}>
                    <Text style={[s.statusPillText, { color: theme.accent }]}>{task.verification_type}</Text>
                  </View>
                </View>
                <Text style={[s.taskLine, { color: theme.textSoft }]} numberOfLines={2}>
                  {task.youtube_url}
                </Text>
                <Text style={[s.taskLine, { color: '#FDE68A' }]}>
                  Code secret admin: {task.secret_code_admin_value || 'non disponible'}
                </Text>
                <Text style={[s.taskLine, { color: theme.textSoft }]}>
                  Claims {task.claim_count ?? 0} · Rewarded {task.rewarded_count ?? 0} · Suspicious {task.suspicious_count ?? 0}
                </Text>

                <View style={s.actionRow}>
                  <TouchableOpacity style={[s.actionButton, s.activeButton]} onPress={() => changeStatus(task.id, 'active')}>
                    <Text style={s.actionButtonText}>Activer</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.actionButton, s.pauseButton]} onPress={() => changeStatus(task.id, 'draft')}>
                    <Text style={s.actionButtonText}>Pause</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.actionButton, s.archiveButton]} onPress={() => changeStatus(task.id, 'archived')}>
                    <Text style={s.actionButtonText}>Archiver</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.actionButton, { backgroundColor: theme.accent }]}
                    onPress={() => loadAudit(task.id)}
                    disabled={busyTaskId === task.id}
                  >
                    <Text style={s.actionButtonText}>{busyTaskId === task.id ? '...' : 'Audit'}</Text>
                  </TouchableOpacity>
                </View>

                {audit ? (
                  <View style={[s.auditBox, { borderColor: theme.border }]}>
                    {audit.claims.length === 0 ? (
                      <Text style={[s.metaText, { color: theme.textMuted }]}>Aucune tentative pour cette mission.</Text>
                    ) : null}
                    {audit.claims.map((claim) => (
                      <View key={claim.id} style={[s.claimCard, { borderColor: theme.border }]}>
                        <Text style={[s.claimTitle, { color: theme.text }]}>
                          {claim.username || 'Utilisateur inconnu'} · {claim.status.toUpperCase()}
                        </Text>
                        <Text style={[s.claimLine, { color: theme.textSoft }]}>
                          {claim.email || claim.user_id}
                        </Text>
                        <Text style={[s.claimLine, { color: theme.textSoft }]}>
                          Attempts {claim.attempt_count} · Code {claim.submitted_code || 'n/a'}
                        </Text>
                        <Text style={[s.claimLine, { color: theme.textSoft }]}>
                          Risk {claim.risk_score ?? 'n/a'} · Behavior {claim.behavior_score ?? 'n/a'} · HB {claim.heartbeat_count ?? 0}
                        </Text>
                        <Text style={[s.claimLine, { color: theme.textSoft }]}>
                          Status {claim.risk_status || 'n/a'} · Review {claim.review_required ? 'yes' : 'no'}
                        </Text>
                        <Text style={[s.claimLine, { color: theme.textSoft }]}>
                          IP open {claim.opened_ip || 'n/a'} · IP claim {claim.claim_ip || 'n/a'}
                        </Text>
                        <Text style={[s.claimLine, { color: theme.textSoft }]} numberOfLines={1}>
                          FP open {claim.device_fingerprint_open || 'n/a'}
                        </Text>
                        <Text style={[s.claimLine, { color: theme.textSoft }]} numberOfLines={1}>
                          FP claim {claim.device_fingerprint_claim || 'n/a'}
                        </Text>
                        {claim.risk_reasons.map((reason) => (
                          <Text key={reason} style={[s.claimRisk, { color: '#FCA5A5' }]}>
                            Risk: {reason}
                          </Text>
                        ))}
                        {claim.revocation_reason ? (
                          <Text style={[s.claimLine, { color: theme.textSoft }]}>Reason: {claim.revocation_reason}</Text>
                        ) : null}
                        {claim.status === 'rewarded' ? (
                          <TouchableOpacity
                            style={[s.revokeButton, { borderColor: '#7F1D1D', backgroundColor: 'rgba(127,29,29,0.28)' }]}
                            onPress={() => revokeClaim(task.id, claim)}
                          >
                            <Text style={[s.actionButtonText, { color: '#FCA5A5' }]}>Revoquer reward</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </AppPanel>
      </ScrollView>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  heroEyebrow: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 22,
    marginBottom: 8,
  },
  heroCopy: {
    color: 'rgba(255,255,255,0.84)',
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
    lineHeight: 21,
  },
  sectionTitle: {
    fontFamily: 'Sora_700Bold',
    fontSize: 18,
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
    marginBottom: 12,
  },
  multilineInput: {
    minHeight: 92,
    textAlignVertical: 'top',
  },
  primaryButton: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Sora_600SemiBold',
    fontSize: 14,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  metaText: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
  },
  taskCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginTop: 10,
  },
  taskTop: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  taskTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 15,
    marginBottom: 4,
  },
  taskMeta: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
  },
  taskLine: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 4,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusPillText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
  },
  activeButton: {
    backgroundColor: 'rgba(16,185,129,0.25)',
  },
  pauseButton: {
    backgroundColor: 'rgba(245,158,11,0.25)',
  },
  archiveButton: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  auditBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    marginTop: 12,
  },
  claimCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginTop: 10,
  },
  claimTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 14,
  },
  claimLine: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 12,
    marginTop: 4,
  },
  claimRisk: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
    marginTop: 4,
  },
  revokeButton: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 10,
  },
});
