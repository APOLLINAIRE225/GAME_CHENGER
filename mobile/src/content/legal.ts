export const LEGAL_EFFECTIVE_DATE = 'May 16, 2026';
export const LEGAL_CONTACT_EMAIL = 'lorddev228@gmail.com';

export type LegalSection = {
  title: string;
  body: string[];
};

export const privacySections: LegalSection[] = [
  {
    title: 'Who we are',
    body: [
      'GAME CHANGER is a mobile-first gaming and rewards platform operated within the CoreDesk Africa product environment. This policy explains how we collect, use, store and protect personal information across the mobile app, website and connected services.',
      `If you have questions about privacy or your data, contact ${LEGAL_CONTACT_EMAIL}.`,
    ],
  },
  {
    title: 'Information we collect',
    body: [
      'We may collect information such as your username, email address, authentication identifiers, wallet activity, gameplay history, support messages, device details and connection logs.',
      'When you choose to connect a Google or YouTube feature, we may also receive the account data and YouTube data that you explicitly authorize through Google.',
    ],
  },
  {
    title: 'How we use information',
    body: [
      'We use information to create and secure accounts, run tournaments and wallet features, personalize the experience, provide support, detect abuse, comply with legal obligations and improve service reliability.',
      'YouTube API data, when authorized by you, is used only to provide the YouTube-related functionality you requested inside GAME CHANGER.',
    ],
  },
  {
    title: 'Google and YouTube data',
    body: [
      'Our use of information received from Google APIs will comply with the Google API Services User Data Policy, including Limited Use requirements where applicable.',
      'You can revoke our access at any time from your Google account security settings. If you revoke access, related features may stop working until you reconnect your account.',
    ],
  },
  {
    title: 'Sharing, retention and security',
    body: [
      'We do not sell your personal information. We may share data with infrastructure, payment, authentication, analytics or security providers only when needed to operate the service or comply with the law.',
      'We retain data only for as long as needed for operations, security, accounting, dispute resolution and legal compliance, and we apply reasonable safeguards to protect it.',
    ],
  },
  {
    title: 'Your choices',
    body: [
      `You may request access, correction or deletion of your personal information by contacting ${LEGAL_CONTACT_EMAIL}.`,
      'You may also choose not to connect Google or YouTube services, but some features may then be unavailable.',
    ],
  },
];

export const termsSections: LegalSection[] = [
  {
    title: 'Acceptance of the terms',
    body: [
      'These terms govern the use of the GAME CHANGER mobile app, website and related services. By creating an account, accessing the service or using a connected feature, you agree to these terms.',
      'If you do not agree, do not use the service.',
    ],
  },
  {
    title: 'Accounts and eligibility',
    body: [
      'You are responsible for the information you provide, the security of your credentials and all activity that takes place under your account.',
      'We may suspend or restrict access where necessary to investigate abuse, fraud, unauthorized access or other risks to the platform or users.',
    ],
  },
  {
    title: 'Allowed use',
    body: [
      'You agree not to misuse the service, attempt unauthorized access, interfere with gameplay, manipulate wallet or reward flows, scrape restricted data or use automation that degrades the platform.',
      'Features, rewards, tournaments, wallet tools and integrations may change, be limited or be discontinued at any time.',
    ],
  },
  {
    title: 'Google and YouTube integrations',
    body: [
      'Some features depend on Google or YouTube services. By using them, you also agree to the terms that apply to those connected services.',
      'You remain responsible for using YouTube-connected features in a way that respects platform rules, third-party rights and applicable law.',
    ],
  },
  {
    title: 'Payments, rewards and liability',
    body: [
      'Deposits, withdrawals, purchases, prizes and rewards may be subject to verification, anti-fraud controls, operational review, limits, delays, reversals or cancellation when needed for compliance or service integrity.',
      'To the extent permitted by applicable law, the service is provided as available and we are not liable for indirect or consequential damages arising from your use of the platform.',
    ],
  },
  {
    title: 'Termination and updates',
    body: [
      'We may update these terms from time to time. Continued use of the service after an update means you accept the revised terms.',
      'We may suspend or terminate access to all or part of the service where necessary for security, abuse prevention, maintenance or legal compliance.',
    ],
  },
];
