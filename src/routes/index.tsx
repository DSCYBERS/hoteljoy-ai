import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Compass, Layers3, MousePointer2 } from "lucide-react";
import { HotelMark } from "@/components/hotel-mark";
import { Arrival } from "@/components/marketing/arrival";
import { GuestJourneyChapter } from "@/components/marketing/guest-journey-chapter";
import { InteractiveSandbox } from "@/components/marketing/interactive-sandbox";
import { DemandShowcase } from "@/components/marketing/demand-showcase";
import { SetupShowcase } from "@/components/marketing/setup-showcase";
import { Architecture } from "@/components/marketing/architecture";
import ProductTour, { TourClosing } from "@/components/marketing/product-tour";
import { FEATURE_PAGES, PROPERTY_SOLUTIONS } from "@/lib/marketing/feature-registry";
import "@/components/marketing/experience.css";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Hotel OS — Smart Guest Experience, AI Demand Radar & Hotel PMS" },
      {
        name: "description",
        content:
          "One operating system. Every hotel. Every guest. Every moment. Connect Smart Room QR portals, QR food ordering & KDS, AI concierge, guest messaging, encrypted Wi-Fi, white-label setup, and Demand Radar 3.0.",
      },
      {
        name: "keywords",
        content:
          "AI hotel management software, hotel QR code room service, digital guest concierge, hotel guest experience platform, QR-based hotel food ordering, hotel guest messaging software, white-label hotel operating system, AI-powered hospitality management",
      },
      { property: "og:title", content: "AI Hotel OS — Smart Guest Experience 360 & Hospitality OS" },
      {
        property: "og:description",
        content:
          "From autonomous demand intelligence to seamless in-room experiences, AI Hotel OS connects your entire property through one intelligent hospitality operating system.",
      },
      { property: "og:image", content: "/media/arrival.webp" },
    ],
    links: [{ rel: "canonical", href: "https://aihotelos.dscyber.in/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "AI Hotel OS",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Cloud Web",
          url: "https://aihotelos.dscyber.in/",
          description:
            "Unified hospitality operating system combining Smart Room QR guest concierge, kitchen KDS & billing folio sync, PMS operations, white-label onboarding, and Demand Radar 3.0.",
        }),
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="hotel-experience">
      <a className="experience-skip" href="#guest-journey">
        Skip to Smart Guest Experience 360
      </a>
      <main>
        <Arrival />
        <GuestJourneyChapter />
        <InteractiveSandbox />
        <DemandShowcase />
        <ProductTour />
        <BespokeDesign />
        <FeatureDirectoryBand />
        <SolutionsShowcaseBand />
        <SetupShowcase />
        <Architecture />
        <TourClosing />
      </main>
      <footer className="experience-footer">
        <a className="hotel-wordmark" href="#arrival" aria-label="AI Hotel OS, back to top">
          <HotelMark />
          <span>
            AI Hotel <strong>OS</strong>
          </span>
        </a>
        <nav aria-label="Footer navigation" className="experience-footer-nav">
          <Link to="/features">All features</Link>
          <Link to="/features/$slug" params={{ slug: "smart-room-qr" }}>Smart Room QR</Link>
          <Link to="/sandbox">Live sandbox</Link>
          <Link to="/about">Why us &amp; 7 Pillars</Link>
          <a href="#platform">Platform tour</a>
          <a href="#demand-radar">Demand radar 3.0</a>
          <Link to="/setup">Hotel setup center</Link>
          <Link to="/guest">Guest portal</Link>
          <Link to="/book">Book a room</Link>
          <Link to="/auth">
            Staff sign in <ArrowUpRight size={14} />
          </Link>
        </nav>
      </footer>
    </div>
  );
}

function BespokeDesign() {
  const principles = [
    {
      icon: Compass,
      label: "Built around your operation",
      text: "Every screen follows the way your property actually works — from front desk rhythm and Smart Room QR concierges to revenue decisions.",
    },
    {
      icon: MousePointer2,
      label: "Calm for every role",
      text: "Clear actions, automatic department routing and live kitchen/housekeeping sync help teams move faster without losing control.",
    },
    {
      icon: Layers3,
      label: "Ready to grow with you",
      text: "A flexible interface for one boutique hotel today, a multi-property or white-label reseller fleet tomorrow.",
    },
  ];

  return (
    <section className="bespoke-design" id="design" aria-labelledby="bespoke-design-title">
      <div className="bespoke-design-container">
        <div className="bespoke-design-heading">
          <div className="experience-kicker"><span /> Bespoke UX/UI Design</div>
          <h2 id="bespoke-design-title">A better system<br /><em>feels made for you.</em></h2>
          <p>AI Hotel OS brings enterprise-grade capability into an interface that feels intentional, focused and unmistakably yours.</p>
        </div>
        <div className="bespoke-design-grid">
          {principles.map(({ icon: Icon, label, text }, index) => (
            <article className="bespoke-design-card" key={label}>
              <div className="bespoke-design-index">0{index + 1}</div>
              <Icon className="bespoke-design-icon" size={22} strokeWidth={1.5} />
              <h3>{label}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
        <Link className="bespoke-design-link" to="/features">Explore all 8 modules <ArrowUpRight size={16} /></Link>
      </div>
    </section>
  );
}

function FeatureDirectoryBand() {
  return (
    <section className="features-hub-section" id="capabilities" aria-labelledby="capabilities-title">
      <div className="about-container">
        <div className="about-section-header">
          <p className="experience-kicker">
            <span /> Smart Guest Experience 360 &amp; Platform Suite
          </p>
          <h2 id="capabilities-title">
            Eight connected modules.
            <br />
            <em>Every capability verified in code.</em>
          </h2>
        </div>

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
              <h3>{feat.name}</h3>
              <p>{feat.tagline}</p>
              <span>
                Explore module <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function SolutionsShowcaseBand() {
  return (
    <section className="solutions-band" id="solutions" aria-labelledby="solutions-title">
      <div className="about-container">
        <div className="about-section-header">
          <p className="experience-kicker">
            <span /> Hospitality Business Solutions
          </p>
          <h2 id="solutions-title">
            Tailored to every property model
            <br />
            <em>on one shared infrastructure.</em>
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
                {sol.recommendedModules.map((m) => (
                  <Link key={m.to} to={m.to as any}>
                    {m.label} <ArrowRight size={12} />
                  </Link>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
