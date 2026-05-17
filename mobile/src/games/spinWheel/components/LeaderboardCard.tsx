import { BlurView } from 'expo-blur';
import { StyleSheet, Text, View } from 'react-native';
import { SpinWheelLeaderboardEntry } from '../../../types';

export default function LeaderboardCard({
  entry,
}: {
  entry: SpinWheelLeaderboardEntry;
}) {
  const isTopThree = entry.rank <= 3;

  return (
    <BlurView intensity={22} tint="dark" style={[s.card, isTopThree && s.cardTop]}>
      <View style={s.rankWrap}>
        <Text style={s.rank}>#{entry.rank}</Text>
      </View>

      <View style={s.body}>
        <Text style={s.username} numberOfLines={1}>
          {entry.username}
        </Text>
        <Text style={s.meta}>
          {entry.totalSpins} spins · VIP {entry.vipLevel}
        </Text>
      </View>

      <View style={s.rewardWrap}>
        <Text style={s.rewardValue}>{entry.totalRewards.toLocaleString()}</Text>
        <Text style={s.rewardLabel}>coins gagnés</Text>
      </View>
    </BlurView>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTop: {
    borderColor: 'rgba(103,232,249,0.35)',
  },
  rankWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: 'rgba(103,232,249,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rank: {
    color: '#67E8F9',
    fontSize: 17,
    fontWeight: '900',
  },
  body: {
    flex: 1,
    paddingHorizontal: 12,
  },
  username: {
    color: '#F8FAFF',
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 4,
  },
  meta: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  rewardWrap: {
    alignItems: 'flex-end',
  },
  rewardValue: {
    color: '#FDE68A',
    fontSize: 16,
    fontWeight: '900',
  },
  rewardLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
});
