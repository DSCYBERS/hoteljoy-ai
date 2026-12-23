import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  QrCode,
  ShieldCheck,
  Sliders,
  Users,
} from "lucide-react";
import { PublicPageShell } from "@/components/marketing/public-shell";
import { FEATURE_PAGES, getFeatureBySlug } from "@/lib/marketing/feature-registry";
import "@/components/marketing/experience.css";

export const Route = createFileRoute("/features/$slug")({
  loader: ({ params }) => {
    const spec = getFeatureBySlug(params.slug);
    if (!spec) throw notFound();
    return spec;
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Feature Not Found — AI Hotel OS" }] };
    }
    return {
      meta: [
        { title: loaderData.seo.title },
        { name: "description", content: loaderData.seo.description },
        { name: "keywords", content: loaderData.seo.keywords },
        { property: "og:title", content: loaderData.seo.title },
        { property: "og:description", content: loaderData.seo.description },
        { property: "og:image", content: "/media/arrival.webp" },
      ],
      links: [{ rel: "canonical", href: `https://aihotelos.dscyber.in/features/${loaderData.slug}` }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: `AI Hotel OS — ${loaderData.name}`,
            applicationCategory: "BusinessApplication",
            operatingSystem: "Cloud Web / Responsive Mobile",
            description: loaderData.summary,
          }),
        },
      ],
    };
  },
  component: FeatureDetailPage,
});

function FeatureDetailPage() {
  const spec = Route.useLoaderData();
  if (!spec) return null;
  const related = FEATURE_PAGES.filter((f) => spec.relatedSlugs.includes(f.slug));

  return (
    <PublicPageShell>
      <section className="about-hero">
        <div className="about-container">
          <Link to="/features" className="feature-back-link">
            <ArrowLeft size={14} /> All platform features
          </Link>
          <div className="about-kicker-wrap">
            <span className="experience-kicker">
              <span /> {spec.kicker}
            </span>
            <span className="about-cert-badge">
              <ShieldCheck size={13} /> Implemented Capability · Sandbox Verifiable
            </span>
          </div>
          <h1 className="about-hero-title">{spec.name}</h1>
          <p className="about-hero-lead">{spec.summary}</p>
          <div className="about-hero-actions">
            <Link to="/sandbox" className="about-primary-btn">
              <span>Test in Isolated Sandbox</span>
              <QrCode size={16} />
            </Link>
            <Link to="/auth" className="about-secondary-btn">
              <span>{spec.adminRouteLabel} ({spec.adminRoute})</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="feature-detail-band">
        <div className="about-container">
          <div className="feature-detail-grid">
            <article className="feature-detail-card">
              <small>Business Problem Solved</small>
              <h2>Why hotels replace legacy workflows</h2>
              <p>{spec.businessProblem}</p>
            </article>
            <article className="feature-detail-card">
              <small>Guest Experience Impact</small>
              <h2>How guests experience {spec.name}</h2>
              <ul>
                {spec.guestBenefits.map((item) => (
                  <li key={item}>
                    <CheckCircle2 size={14} className="text-emerald-700 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          <div className="feature-workflow-box">
            <div className="feature-section-head">
              <span className="experience-kicker">
                <span /> Verified Architectural Flow
              </span>
              <h2>End-to-end execution lifecycle</h2>
            </div>
            <div className="feature-steps-grid">
              {spec.workflowSteps.map((st) => (
                <div key={st.step} className="feature-step-card">
                  <small>{st.step}</small>
                  <strong>{st.actor}</strong>
                  <p>{st.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="feature-matrix-grid">
            <article className="feature-matrix-card">
              <h3><Sliders size={17} /> Hotel Admin Controls</h3>
              <ul>
                {spec.adminControls.map((c) => (
                  <li key={c}><CheckCircle2 size={14} className="text-emerald-700 shrink-0" /><span>{c}</span></li>
                ))}
              </ul>
            </article>

            <article className="feature-matrix-card">
              <h3><Users size={17} /> Staff Workflow Sync</h3>
              <ul>
                {spec.staffIntegration.map((c) => (
                  <li key={c}><CheckCircle2 size={14} className="text-emerald-700 shrink-0" /><span>{c}</span></li>
                ))}
              </ul>
            </article>

            <article className="feature-matrix-card">
              <h3><Lock size={17} /> Security Safeguards</h3>
              <ul>
                {spec.securitySafeguards.map((c) => (
                  <li key={c}><ShieldCheck size={14} className="text-emerald-700 shrink-0" /><span>{c}</span></li>
                ))}
              </ul>
            </article>
          </div>

          <div className="feature-scope-callout">
            <div>
              <strong>Supported Capabilities</strong>
              <div className="feature-cap-pills">
                {spec.supportedCapabilities.map((cap) => (
                  <span key={cap}>{cap}</span>
                ))}
              </div>
            </div>
            <div>
              <strong>Transparent Boundaries</strong>
              {spec.scopeNotes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="features-crosslink-band">
        <div className="about-container">
          <div className="about-section-header">
            <p className="experience-kicker">
              <span /> Connected Capabilities
            </p>
            <h2>Continue exploring related modules</h2>
          </div>
          <div className="features-hub-grid">
            {related.map((rel) => (
              <Link
                key={rel.slug}
                to="/features/$slug"
                params={{ slug: rel.slug }}
                className="feature-hub-card"
              >
                <small>{rel.kicker}</small>
                <h3>{rel.name}</h3>
                <p>{rel.tagline}</p>
                <span>
                  Open {rel.name} <ArrowRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
