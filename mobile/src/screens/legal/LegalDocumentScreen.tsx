import { FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_EFFECTIVE_DATE,
  type LegalSection,
} from '../../content/legal';
import { useAppTheme } from '../../theme/appTheme';

function MetaPill({ label, value }: { label: string; value: string }) {
  const theme = useAppTheme();

  return (
    <View style={[s.metaPill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[s.metaLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[s.metaValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

export default function LegalDocumentScreen({
  navigation,
  title,
  eyebrow,
  subtitle,
  sections,
}: {
  navigation: any;
  title: string;
  eyebrow: string;
  subtitle: string;
  sections: LegalSection[];
}) {
  const theme = useAppTheme();

  return (
    <AppScreen>
      <FlatList
        data={sections}
        keyExtractor={(item) => item.title}
        contentContainerStyle={s.list}
        ListHeaderComponent={
          <>
            <AppPageHeader
              eyebrow={eyebrow}
              title={title}
              subtitle={subtitle}
              onBack={() => navigation.goBack()}
            />

            <View style={s.metaRow}>
              <MetaPill label="Effective date" value={LEGAL_EFFECTIVE_DATE} />
              <MetaPill label="Contact" value={LEGAL_CONTACT_EMAIL} />
            </View>

            <AppPanel accent={theme.isDark ? ['#0D2545', '#11325C', '#0A1730'] : ['#F0C6AC', '#E59B74', '#CF6D46']}>
              <Text style={s.heroEyebrow}>Public legal notice</Text>
              <Text style={s.heroTitle}>{title}</Text>
              <Text style={s.heroCopy}>{subtitle}</Text>
            </AppPanel>
          </>
        }
        renderItem={({ item }) => (
          <AppPanel>
            <Text style={[s.sectionTitle, { color: theme.text }]}>{item.title}</Text>
            <View style={s.sectionBody}>
              {item.body.map((paragraph) => (
                <Text key={paragraph} style={[s.paragraph, { color: theme.textSoft }]}>
                  {paragraph}
                </Text>
              ))}
            </View>
          </AppPanel>
        )}
        ListFooterComponent={
          <AppPanel>
            <Text style={[s.sectionTitle, { color: theme.text }]}>Contact</Text>
            <Text style={[s.paragraph, { color: theme.textSoft }]}>
              For privacy, legal or YouTube integration questions, contact us directly.
            </Text>
            <Pressable
              style={[s.contactButton, { backgroundColor: theme.accent }]}
              onPress={() => Linking.openURL(`mailto:${LEGAL_CONTACT_EMAIL}`)}
            >
              <Text style={s.contactButtonText}>Email support</Text>
            </Pressable>
          </AppPanel>
        }
      />
    </AppScreen>
  );
}

const s = StyleSheet.create({
  list: {
    paddingBottom: 36,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  metaPill: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  metaLabel: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  metaValue: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 13,
  },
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
    fontSize: 24,
    marginBottom: 10,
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
    marginBottom: 10,
  },
  sectionBody: {
    gap: 12,
  },
  paragraph: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
    lineHeight: 22,
  },
  contactButton: {
    marginTop: 14,
    alignSelf: 'flex-start',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  contactButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Sora_600SemiBold',
    fontSize: 14,
  },
});
