import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "CoreDesk Africa",
  description:
    "Vue d'ensemble de CoreDesk Africa, de ses plateformes et de sa gestion des donnees.",
};

const products = [
  {
    name: "Game Changer",
    status: "En ligne",
    summary:
      "Plateforme mobile-first de tournois, wallet et experience temps reel pour des parcours rapides et accessibles.",
    points: [
      "Authentification, depot, retrait et classement",
      "Sessions en direct avec backend temps reel",
      "Deploiement public deja accessible sur mobile",
    ],
    links: [
      { href: "/login", label: "Ouvrir la plateforme" },
      { href: "/register", label: "Creer un compte" },
    ],
  },
  {
    name: "The Heartbeat",
    status: "Programme entreprise",
    summary:
      "Socle SaaS oriente operations pour l'entreprise: onboarding, roles, audit, RH, finance et workflows Mobile Money.",
    points: [
      "Multi-tenant avec plans, abonnements et paiements",
      "RBAC, journaux d'audit et procedures d'incident",
      "Ingestion SMS Mobile Money avec scoring et revue manuelle",
    ],
    links: [
      { href: "#heartbeat", label: "Voir l'overview" },
      { href: "#data", label: "Voir la gouvernance data" },
    ],
  },
];

const principles = [
  {
    title: "Clarte produit",
    text: "Chaque plateforme a un role net: experience joueur, operations internes, ou briques transverses reutilisables.",
  },
  {
    title: "Controle des acces",
    text: "Les roles, permissions et journaux d'audit sont traites comme des fondations, pas comme une couche ajoutee apres coup.",
  },
  {
    title: "Approche terrain",
    text: "Les parcours sont penses pour le mobile, les paiements locaux et les contextes operationnels africains reels.",
  },
];

const signals = [
  "Mobile-first",
  "Paiements locaux",
  "Audit & roles",
  "Runbooks incident",
  "Temps reel",
  "Multi-tenant",
];

const dataRules = [
  "Les acces applicatifs sont separes par role, par tenant et par perimetre fonctionnel.",
  "Les actions sensibles peuvent etre tracees via journaux d'audit et logs de connexion.",
  "Les flux financiers critiques prevoient revue manuelle, detection de doublons et corrections supervisees.",
  "Les incidents et restaurations suivent un runbook dedie avec classification, priorites et etapes de reprise.",
];

export default function Home() {
  return (
    <main className="relative overflow-hidden">
      <div className="corp-orb corp-orb-a" />
      <div className="corp-orb corp-orb-b" />

      <section className="relative mx-auto w-full max-w-6xl px-4 pb-10 pt-4 sm:px-6 sm:pb-14 sm:pt-8">
        <header className="corp-stack-card corp-fade-up">
          <p className="text-[11px] font-black uppercase tracking-[0.28em] text-[#FDBA74]">
            CoreDesk Africa
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#C7D2FE]">
            Plateformes numeriques, operations produit et gouvernance des flux.
          </p>

          <nav className="mt-4 flex flex-wrap gap-2">
            <a href="#products" className="corp-mobile-nav">
              Produits
            </a>
            <a href="#data" className="corp-mobile-nav">
              Donnees
            </a>
            <a href="#heartbeat" className="corp-mobile-nav">
              Heartbeat
            </a>
          </nav>
        </header>

        <section className="corp-stack-card corp-fade-up mt-4" style={{ animationDelay: "80ms" }}>
          <div className="corp-pill">Overview entreprise</div>
          <h1 className="mt-4 text-[2rem] font-black leading-[0.98] tracking-[-0.05em] text-white sm:text-[3.4rem]">
            Une maison produit pour lancer, relier et securiser des plateformes utiles.
          </h1>
          <p className="mt-4 max-w-2xl text-[0.96rem] leading-6 text-[#CBD5E1] sm:text-base sm:leading-7">
            CoreDesk Africa construit des produits mobiles et des outils
            d&apos;operations pour le jeu competitif, l&apos;onboarding
            entreprise, les paiements, le suivi d&apos;activite et
            l&apos;exploitation de donnees sensibles avec controle.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Link href="/login" className="corp-cta-primary corp-cta-block">
              Entrer dans Game Changer
            </Link>
            <a href="#products" className="corp-cta-secondary corp-cta-block">
              Voir les plateformes
            </a>
          </div>
        </section>

        <section className="corp-stack-card corp-fade-up mt-4" style={{ animationDelay: "120ms" }}>
          <p className="text-xs font-black uppercase tracking-[0.22em] text-[#FCA5A5]">
            Signaux cles
          </p>
          <div className="mt-4 overflow-hidden rounded-[18px] border border-white/10 bg-white/[0.03] px-3 py-3">
            <div className="corp-mobile-marquee">
              {[...signals, ...signals].map((signal, index) => (
                <span key={`${signal}-${index}`} className="corp-mobile-signal">
                  {signal}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="corp-stack-grid corp-fade-up mt-4" style={{ animationDelay: "160ms" }}>
          <div className="corp-stat-card">
            <span className="corp-stat-value">2</span>
            <span className="corp-stat-label">poles produits actifs</span>
          </div>
          <div className="corp-stat-card">
            <span className="corp-stat-value">RBAC</span>
            <span className="corp-stat-label">permissions et audit integres</span>
          </div>
          <div className="corp-stat-card">
            <span className="corp-stat-value">MM</span>
            <span className="corp-stat-label">workflows Mobile Money suivis</span>
          </div>
        </section>

        <section className="corp-stack-card corp-fade-up mt-4" style={{ animationDelay: "200ms" }}>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-[#FCA5A5]">
            Ce qu&apos;un visiteur comprend
          </p>
          <div className="mt-5 space-y-4">
            {principles.map((item) => (
              <div key={item.title} className="corp-line-card">
                <h2 className="text-base font-extrabold text-white">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-[#CBD5E1]">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="corp-stack-card corp-fade-up mt-4" style={{ animationDelay: "140ms" }}>
          <p className="text-xs font-black uppercase tracking-[0.22em] text-[#FDE68A]">
            Legal
          </p>
          <h2 className="mt-3 text-2xl font-black tracking-[-0.03em] text-white">
            Public pages for trust and Google verification
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#CBD5E1]">
            The public privacy policy and terms of service are available for users,
            partners and OAuth verification flows.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Link href="/privacy" className="corp-inline-link">
              Privacy Policy
            </Link>
            <Link href="/terms" className="corp-inline-link">
              Terms of Service
            </Link>
          </div>
        </section>
      </section>

      <section id="products" className="relative mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
        <div className="corp-section-head">
          <p className="corp-kicker">Plateformes</p>
          <h2 className="corp-title">Produits visibles et socles en construction</h2>
          <p className="corp-copy">
            La vitrine publique doit montrer a la fois le produit deja
            utilisable et l&apos;infrastructure metier qui soutient l&apos;entreprise.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:gap-6 lg:grid-cols-2">
          {products.map((product, index) => (
            <article
              key={product.name}
              className="corp-fade-up corp-product-card"
              style={{ animationDelay: `${240 + index * 60}ms` }}
            >
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#FDE68A]">
                {product.status}
              </p>
              <h3 className="mt-3 text-2xl font-black tracking-[-0.03em] text-white sm:text-3xl">
                {product.name}
              </h3>

              <p className="mt-4 text-sm leading-6 text-[#D6E0FF] sm:text-base sm:leading-7">
                {product.summary}
              </p>

              <div className="mt-5 space-y-3">
                {product.points.map((point) => (
                  <div key={point} className="corp-bullet-row">
                    <span className="corp-bullet-dot" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-col gap-3">
                {product.links.map((link) =>
                  link.href.startsWith("/") ? (
                    <Link key={link.label} href={link.href} className="corp-inline-link">
                      {link.label}
                    </Link>
                  ) : (
                    <a key={link.label} href={link.href} className="corp-inline-link">
                      {link.label}
                    </a>
                  ),
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="data" className="relative mx-auto w-full max-w-6xl px-4 pb-8 pt-8 sm:px-6 sm:pt-10">
        <div className="corp-section-head">
          <p className="corp-kicker">Donnees & confiance</p>
          <h2 className="corp-title">Comment les donnees sont gerees</h2>
          <p className="corp-copy">
            La promesse n&apos;est pas seulement de livrer une interface. Elle est
            aussi de rendre les flux plus tracables, plus recuperables et plus
            gouvernables.
          </p>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {dataRules.map((rule, index) => (
            <div
              key={rule}
              className="corp-fade-up corp-data-card"
              style={{ animationDelay: `${360 + index * 40}ms` }}
            >
              <p className="text-sm leading-6 text-[#D6E0FF]">{rule}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="heartbeat" className="relative mx-auto w-full max-w-6xl px-4 pb-14 pt-8 sm:px-6 sm:pt-10">
        <div className="corp-section-head">
          <p className="corp-kicker">Project Focus</p>
          <h2 className="corp-title">The Heartbeat, en une vue</h2>
          <p className="corp-copy">
            The Heartbeat est le projet de colonne vertebrale operationnelle. Il
            assemble plusieurs modules d&apos;entreprise dans une meme architecture:
            inscription tenant, abonnement, audit, RH et finance.
          </p>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <article className="corp-panel">
            <h3 className="text-xl font-black text-white sm:text-2xl">Onboarding entreprise</h3>
            <p className="mt-3 text-sm leading-6 text-[#CBD5E1]">
              Plans, abonnement, enregistrement d&apos;un tenant, compte admin,
              paiements et activation progressive du service.
            </p>
          </article>

          <article className="corp-panel">
            <h3 className="text-xl font-black text-white sm:text-2xl">Pilotage interne</h3>
            <p className="mt-3 text-sm leading-6 text-[#CBD5E1]">
              Gestion des roles, permissions, journaux d&apos;audit, logs de
              connexion et espaces de controle pour l&apos;administration.
            </p>
          </article>

          <article className="corp-panel">
            <h3 className="text-xl font-black text-white sm:text-2xl">Finance & Mobile Money</h3>
            <p className="mt-3 text-sm leading-6 text-[#CBD5E1]">
              Ingestion SMS, parsing non structure, scoring de confiance,
              validation auto ou revue humaine, puis correction apprentissage.
            </p>
          </article>
        </div>

        <div className="corp-panel mt-6">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-[#FCA5A5]">
            Liens utiles
          </p>
          <div className="mt-4 flex flex-col gap-3">
            <Link href="/login" className="corp-inline-link">
              Acceder a Game Changer
            </Link>
            <Link href="/register" className="corp-inline-link">
              Creer un acces
            </Link>
            <a href="#data" className="corp-inline-link">
              Lire la politique operationnelle
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
