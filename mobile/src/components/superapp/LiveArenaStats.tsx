import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';
import { LiveSnapshotPayload } from '../../types';

export default function LiveArenaStats({ snapshot }: { snapshot: LiveSnapshotPayload | null }) {
  const theme = useAppTheme();
  const stats = snapshot?.stats;
  const cardStyle = theme.isDark
    ? { backgroundColor: '#2D3039' }
    : {
        backgroundColor: 'rgba(255, 247, 242, 0.68)',
        borderColor: 'rgba(194, 96, 64, 0.16)',
        borderWidth: 1,
        shadowColor: 'rgba(194, 96, 64, 0.12)',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 1,
        shadowRadius: 18,
        elevation: 4,
      };
  const titleColor = theme.isDark ? 'rgba(255,255,255,0.7)' : '#6B7280';
  const winningsLabelColor = theme.isDark ? 'rgba(255,255,255,0.5)' : '#6B7280';
  const winningsValueColor = theme.isDark ? '#EF4444' : '#C26040';
  const avatarBorderColor = theme.isDark ? '#2D3039' : '#FFFFFF';
  const avatarBg1 = theme.isDark ? '#C1C6D7' : '#CBD5E1';
  const avatarBg2 = theme.isDark ? '#717786' : '#94A3B8';
  const avatarBg3 = theme.isDark ? '#414755' : '#64748B';
  
  // Use a default for active players if none given
  const activePlayers = stats?.activePlayers || 124;
  const liveWinnings = stats?.livePayout || 12492;

  return (
    <View style={[s.card, cardStyle]}>
      <View style={s.header}>
        <View style={s.pulseDot} />
        <Text style={[s.title, { color: titleColor }]}>LIVE ARENA</Text>
      </View>
      
      <View style={s.content}>
        <View style={s.avatars}>
          <View style={[s.avatar, { zIndex: 3, backgroundColor: avatarBg1, borderColor: avatarBorderColor }]} />
          <View style={[s.avatar, { zIndex: 2, backgroundColor: avatarBg2, marginLeft: -12, borderColor: avatarBorderColor }]} />
          <View style={[s.avatar, { zIndex: 1, backgroundColor: avatarBg3, marginLeft: -12, borderColor: avatarBorderColor }]} />
          <View style={[s.avatarCount, { marginLeft: -12, borderColor: avatarBorderColor }]}>
            <Text style={s.avatarCountText}>+{activePlayers}</Text>
          </View>
        </View>
        
        <View style={s.winningsArea}>
          <Text style={[s.winningsLabel, { color: winningsLabelColor }]}>LIVE WINNINGS</Text>
          <Text style={[s.winningsValue, { color: winningsValueColor }]}>
            {liveWinnings.toLocaleString()} XAF
          </Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ba1a1a', // error color
  },
  title: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avatars: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#2d3039',
  },
  avatarCount: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#2d3039',
    backgroundColor: '#C26040',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCountText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
    color: '#FFFFFF',
  },
  winningsArea: {
    alignItems: 'flex-end',
  },
  winningsLabel: {
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 12,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  winningsValue: {
    fontFamily: 'Sora_700Bold',
    fontSize: 24,
    color: '#00dbe7', // secondary-fixed-dim
  },
});
