import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, QrCode, Rocket, Sparkles } from "lucide-react";
import { PublicPageShell } from "@/components/marketing/public-shell";
import { FEATURE_PAGES, PROPERTY_SOLUTIONS } from "@/lib/marketing/feature-registry";
import "@/components/marketing/experience.css";

export const Route = createFileRoute("/features/")({
  head: () => ({
    meta: [
      { title: "Hospitality Platform Features & Smart Room QR Suite | AI Hotel OS" },
      {
        name: "description",
        content:
          "Explore AI Hotel OS capabilities: Smart Room QR, Digital Guest Experience, AI Concierge, QR Food Ordering & KDS, Operations Dispatch, Guest Messaging, Encrypted Wi-Fi QR, and Location Intelligence.",
      },
      { property: "og:title", content: "Platform Features — AI Hotel OS" },
      { property: "og:image", content: "/media/arrival.webp" },
    ],
    links: [{ rel: "canonical", href: "https://aihotelos.dscyber.in/features" }],
  }),
  component: FeaturesHubPage,
});

function FeaturesHubPage() {
  return (
    <PublicPageShell>
      <section className="about-hero">
        <div className="about-container">
          <div className="about-kicker-wrap">
            <span className="experience-kicker">
              <span /> Complete Hospitality Operating System
            </span>
          </div>
          <h1 className="about-hero-title">
            Every workflow connected.
            <br />
            <em>Built from real room to revenue.</em>
          </h1>
          <p className="about-hero-lead">
            Inspect the documented architecture, security safeguards, admin controls, and staff integrations across all eight operational domains of AI Hotel OS.
          </p>
          <div className="about-hero-actions">
            <Link to="/sandbox" className="about-primary-btn">
              <span>Launch Interactive Sandbox</span>
              <QrCode size={16} />
            </Link>
            <Link to="/setup" className="about-secondary-btn">
              <span>Start Zero-Touch Setup</span>
              <Rocket size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="features-hub-section">
        <div className="about-container">
          <div className="features-hub-grid">
            {FEATURE_PAGES.map((feat, idx) => (
              <Link
                key={feat.slug}
                to="/features/$slug"
                params={{ slug: feat.slug }}
                className="feature-hub-card"
              >
                <div className="feature-hub-top">
                  <span className="feature-hub-num">0{idx + 1}</span>
                  <small>{feat.kicker}</small>
                </div>
                <h2>{feat.name}</h2>
                <p>{feat.summary}</p>
                <span>
                  Explore {feat.name} <ArrowRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="solutions-band">
        <div className="about-container">
          <div className="about-section-header">
            <p className="experience-kicker">
              <span /> Hospitality Segment Solutions
            </p>
            <h2>
              One core engine configured
              <br />
              <em>for every property type.</em>
            </h2>
          </div>

          <div className="solutions-grid">
            {PROPERTY_SOLUTIONS.map((sol) => (
              <article key={sol.id} className="solution-card">
                <div className="solution-card-head">
                  <small>{sol.roomRange}</small>
                  <h3>{sol.segment}</h3>
                </div>
                <p className="solution-headline">{sol.headline}</p>
                <p className="solution-challenge">{sol.challenge}</p>
                <ul className="solution-list">
                  {sol.configurationHighlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <div className="solution-links">
                  {sol.recommendedModules.map((mod) => (
                    <Link key={mod.to} to={mod.to as any}>
                      {mod.label} <ArrowRight size={12} />
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
