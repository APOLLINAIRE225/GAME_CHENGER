import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL_EFFECTIVE_DATE, termsSections } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms of Service | GAME CHANGER",
  description:
    "Public terms of service for GAME CHANGER, including connected Google and YouTube features.",
};

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of Service"
      intro="These terms describe the rules that apply when you access GAME CHANGER on the web, inside the mobile application or through features connected to Google or YouTube services."
      effectiveDate={LEGAL_EFFECTIVE_DATE}
      sections={[...termsSections]}
    />
  );
}
