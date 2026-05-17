import Link from "next/link";

type LegalSection = {
  title: string;
  body: readonly string[];
};

export function LegalPage({
  eyebrow,
  title,
  intro,
  effectiveDate,
  sections,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  effectiveDate: string;
  sections: readonly LegalSection[];
}) {
  return (
    <main className="relative overflow-hidden">
      <div className="corp-orb corp-orb-a" />
      <div className="corp-orb corp-orb-b" />
      <div className="corp-orb corp-orb-c" />

      <section className="relative mx-auto w-full max-w-4xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <div className="corp-stack-card corp-fade-up">
          <p className="text-[11px] font-black uppercase tracking-[0.28em] text-[#FDBA74]">
            {eyebrow}
          </p>
          <h1 className="mt-4 text-[2.4rem] font-black leading-[0.98] tracking-[-0.05em] text-white sm:text-[3.3rem]">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#CBD5E1] sm:text-base">
            {intro}
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-xs font-bold uppercase tracking-[0.18em] text-[#FDE68A]">
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2">
              Effective date: {effectiveDate}
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2">
              Contact: lorddev228@gmail.com
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {sections.map((section, index) => (
            <article
              key={section.title}
              className="corp-stack-card corp-fade-up"
              style={{ animationDelay: `${80 + index * 40}ms` }}
            >
              <h2 className="text-xl font-black tracking-[-0.03em] text-white">
                {section.title}
              </h2>
              <div className="mt-4 space-y-4">
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="text-sm leading-7 text-[#D6E0FF] sm:text-[0.97rem]">
                    {paragraph}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </div>

        <div className="corp-stack-card corp-fade-up mt-4" style={{ animationDelay: "320ms" }}>
          <h2 className="text-lg font-black text-white">Useful links</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/" className="corp-inline-link">
              Back to home
            </Link>
            <Link href="/privacy" className="corp-inline-link">
              Privacy Policy
            </Link>
            <Link href="/terms" className="corp-inline-link">
              Terms of Service
            </Link>
            <a href="mailto:lorddev228@gmail.com" className="corp-inline-link">
              Contact support
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
