import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL_EFFECTIVE_DATE, privacySections } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy | GAME CHANGER",
  description:
    "Public privacy policy for GAME CHANGER and connected Google or YouTube features.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy Policy"
      intro="This page explains how GAME CHANGER collects, uses and protects personal information across the website, the mobile application and any Google or YouTube-connected feature that a user chooses to enable."
      effectiveDate={LEGAL_EFFECTIVE_DATE}
      sections={[...privacySections]}
    />
  );
}
