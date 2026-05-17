import LegalDocumentScreen from './LegalDocumentScreen';
import { termsSections } from '../../content/legal';

export default function TermsOfServiceScreen(props: any) {
  return (
    <LegalDocumentScreen
      {...props}
      eyebrow="Terms"
      title="Terms of Service"
      subtitle="The rules that apply when you use GAME CHANGER on mobile, on the web or through Google and YouTube-connected functionality."
      sections={termsSections}
    />
  );
}
