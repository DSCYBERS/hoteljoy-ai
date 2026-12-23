import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { PublicPageShell } from "@/components/marketing/public-shell";
import { InteractiveSandbox } from "@/components/marketing/interactive-sandbox";
import { FEATURE_PAGES } from "@/lib/marketing/feature-registry";
import "@/components/marketing/experience.css";

export const Route = createFileRoute("/sandbox")({
  head: () => ({
    meta: [
      { title: "Interactive Product Sandbox — Test Guest QR & Admin Desk | AI Hotel OS" },
      {
        name: "description",
        content:
          "Try AI Hotel OS in an isolated public sandbox. Scan a fictional room QR, order room service, test kitchen sync, configure Wi-Fi QR, message reception, and simulate checkout revocation.",
      },
      { property: "og:title", content: "Interactive Product Sandbox — AI Hotel OS" },
      { property: "og:image", content: "/media/arrival.webp" },
    ],
    links: [{ rel: "canonical", href: "https://aihotelos.dscyber.in/sandbox" }],
  }),
  component: SandboxPage,
});

function SandboxPage() {
  return (
    <PublicPageShell>
      <section className="about-hero">
        <div className="about-container">
          <div className="about-kicker-wrap">
            <span className="experience-kicker">
              <span /> Live Public Sandbox Environment
            </span>
            <span className="about-cert-badge">
              <ShieldCheck size={13} /> Fictional Property · Isolated State
            </span>
          </div>
          <h1 className="about-hero-title">
            Experience the connected hotel
            <br />
            <em>before you launch.</em>
          </h1>
          <p className="about-hero-lead">
            Interact with a synchronized guest smartphone and hotel administration desk for fictional <strong>Cove House Resort &amp; Spa (Goa)</strong>. Zero real hotel reservations, folios, or staff queues are affected.
          </p>
        </div>
      </section>

      <InteractiveSandbox />

      <section className="features-crosslink-band">
        <div className="about-container">
          <div className="about-section-header">
            <p className="experience-kicker">
              <span /> Explore Production Modules
            </p>
            <h2>
              Deep dive into every
              <br />
              <em>operational capability.</em>
            </h2>
          </div>

          <div className="features-hub-grid">
            {FEATURE_PAGES.map((feat) => (
              <Link
                key={feat.slug}
                to="/features/$slug"
                params={{ slug: feat.slug }}
                className="feature-hub-card"
              >
                <small>{feat.kicker}</small>
                <h3>{feat.name}</h3>
                <p>{feat.tagline}</p>
                <span>
                  View architecture &amp; safeguards <ArrowRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
