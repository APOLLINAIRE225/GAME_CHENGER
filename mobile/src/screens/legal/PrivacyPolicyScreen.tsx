import LegalDocumentScreen from './LegalDocumentScreen';
import { privacySections } from '../../content/legal';

export default function PrivacyPolicyScreen(props: any) {
  return (
    <LegalDocumentScreen
      {...props}
      eyebrow="Privacy"
      title="Privacy Policy"
      subtitle="How GAME CHANGER handles personal data across the app, the website and Google or YouTube-connected features."
      sections={privacySections}
    />
  );
}
