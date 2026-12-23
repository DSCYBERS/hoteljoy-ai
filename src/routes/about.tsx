import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Compass,
  Rocket,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowUpRight,
  Lock,
  Plug,
  TrendingUp,
  DollarSign,
  ChevronDown,
  Globe,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { PublicPageShell } from "@/components/marketing/public-shell";
import {
  PROPERTY_SOLUTIONS,
  SETUP_CONCIERGE_BRIDGE,
  SEVEN_PILLARS,
} from "@/lib/marketing/feature-registry";
import "@/components/marketing/experience.css";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      {
        title: "Architecture & Seven Pillars — Smart Guest Experience & PMS | AI Hotel OS",
      },
      {
        name: "description",
        content:
          "Inspect the 7 architectural pillars of AI Hotel OS: AI Demand Radar 3.0, Smart Guest Experience 360, Zero-Touch Setup, White-Label Fleet, Privacy Quarantine, Direct Booking & Financial Ledger.",
      },
      {
        name: "keywords",
        content:
          "AI hotel management software, white-label hotel operating system, hotel guest experience platform, hotel demand forecasting, smart room QR architecture",
      },
      {
        property: "og:title",
        content: "Why Hoteliers Choose AI Hotel OS — 7 Pillars & Architecture",
      },
      {
        property: "og:description",
        content:
          "See how Smart Room QR, AI Concierge, Kitchen KDS, Demand Radar 3.0, and White-Label fleet controls operate on one unified stack.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/media/arrival.webp" },
    ],
    links: [{ rel: "canonical", href: "https://aihotelos.dscyber.in/about" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "SoftwareApplication",
              name: "AI Hotel OS",
              operatingSystem: "Cloud Web",
              applicationCategory: "BusinessApplication",
              description:
                "Unified hospitality operating system combining Smart Guest Experience 360, PMS, Kitchen KDS, channel distribution, zero-touch onboarding, and Demand Radar 3.0.",
              featureList: SEVEN_PILLARS.map((p) => p.title),
            },
            {
              "@type": "FAQPage",
              mainEntity: [
                {
                  "@type": "Question",
                  name: "How do guest Smart Room QR requests connect to hotel operations?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Every guest action in the stay-verified room portal validates server-side, classifies department ownership (Kitchen, Housekeeping, Maintenance, IT, Concierge, or Front Desk), writes persistent records in PostgreSQL, and updates reception, kitchen, and folio views cleanly.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Are private Wi-Fi credentials or guest folios ever exposed by scanning a room QR?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "No. Physical QR codes only display public hotel metadata until the guest verifies an active checked-in stay on that room. Wi-Fi passwords are encrypted at rest with AES-256-GCM and stripped from public previews and AI prompts.",
                  },
                },
                {
                  "@type": "Question",
                  name: "How does White-Label Reseller Fleet Management protect guest privacy?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "Reseller accounts manage fleet configuration and custom domain branding while PostgreSQL Row-Level Security and RBAC policies isolate hotel guest PII and payment records from external partners.",
                  },
                },
              ],
            },
          ],
        }),
      },
    ],
  }),
  component: AboutPage,
});

const COMPARISON_ROWS = [
  {
    feature: "System Architecture",
    legacy: "5+ disconnected vendors, separate logins & manual exports",
    hotelOs: "Single unified operating system backed by Neon & Supabase PostgreSQL",
  },
  {
    feature: "Onboarding & Launch",
    legacy: "Weeks of agency coordination & brittle manual DB setup",
    hotelOs: "Guided 12-step Setup Center with draft versioning & auto-bootstrapped serverless DB",
  },
  {
    feature: "In-Room Guest Experience",
    legacy: "Printed binders, static Wi-Fi slips, and ad-hoc WhatsApp phones",
    hotelOs: "Smart Guest Experience 360: stay-verified Room QR, Wi-Fi QR, KDS dining & live inbox",
  },
  {
    feature: "Operations & Request Routing",
    legacy: "Front desk phone notes dropped during shift changes",
    hotelOs: "Deterministic 7-department routing linked to /housekeeping, /maintenance & /concierge/inbox",
  },
  {
    feature: "Market & Event Intelligence",
    legacy: "Static backward-looking rate spreadsheets",
    hotelOs: "AI Demand Radar 3.0 scanning events across catchment zones with What-If simulations",
  },
  {
    feature: "OTA & Direct Reservations",
    legacy: "High OTA dependence & commission leakage",
    hotelOs: "Direct `/book` reservation engine + structured channel mapping & conflict checks",
  },
  {
    feature: "Reseller & Security Controls",
    legacy: "Shared staff credentials & unencrypted credential spreadsheets",
    hotelOs: "Direct login rate limiting, AES-256-GCM vaults, PII isolation & weekly encrypted backups",
  },
];

const FAQS = [
  {
    q: "How do guest requests from Smart Room QR connect to hotel staff workflows?",
    a: "When an in-house guest orders food, taps an amenity button, or sends a chat message inside `/r/$qrToken`, the request validates their HMAC stay cookie server-side. Food orders write `pos_orders` and `kitchen_tickets` in Neon plus idempotent `folio_charges` in Supabase. Service requests classify via `routing.server.ts` into Housekeeping, Maintenance, IT/Wi-Fi, Kitchen, or Front Desk and create trackable tickets inside `/concierge/inbox`, `/housekeeping`, and `/maintenance`.",
  },
  {
    q: "Can someone place room charges or read Wi-Fi passwords just by photographing a Room QR card?",
    a: "No. Scanning the 128-bit cryptographic QR code alone only reveals a safe public hotel welcome preview. Viewing Wi-Fi credentials, browsing private folios, placing room charges, and chatting with staff require active check-in stay verification—and checkout automatically revokes every session.",
  },
  {
    q: "Why do we need AI Hotel OS if we already list on OTAs?",
    a: "Online travel agencies typically charge 15%–25% commission per booking. AI Hotel OS provides a direct first-party booking engine (`/book`) alongside structured inventory holds, rate rules, and conflict detection.",
  },
  {
    q: "How does AI Demand Radar 3.0 work?",
    a: "Demand Radar 3.0 tracks concerts, festivals, expos, and travel signals across local walking, driving, and regional radiuses. It produces rate recommendations requiring authorized management approval rather than blind unapproved price swings.",
  },
  {
    q: "Are the ROI figures shown on this page guaranteed results?",
    a: "No. All financial impact calculations and sample Demand Radar projections are illustrative planning estimates derived from your inputs (room count and target ADR) and assumed conversion/commission ranges—actual hotel performance varies by market and execution.",
  },
];

const PILLAR_ICONS = {
  "01": Compass,
  "02": QrCode,
  "03": Rocket,
  "04": Globe,
  "05": Lock,
  "06": Plug,
  "07": DollarSign,
} as const;

function AboutPage() {
  const [roomCount, setRoomCount] = useState<number>(50);
  const [avgAdr, setAvgAdr] = useState<number>(7500);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Illustrative estimation model (not a guarantee)
  const totalAnnualRoomNights = roomCount * 365 * 0.7;
  const directCaptureShare = 0.25;
  const otaCommissionSaved = totalAnnualRoomNights * directCaptureShare * avgAdr * 0.18;
  const demandRadarLift = totalAnnualRoomNights * avgAdr * 0.08;
  const totalAnnualGain = otaCommissionSaved + demandRadarLift;

  return (
    <PublicPageShell>
      {/* Hero Section */}
      <section className="about-hero">
        <div className="about-container">
          <div className="about-kicker-wrap">
            <span className="experience-kicker">
              <span /> Product Architecture · Seven Pillars
            </span>
            <span className="about-cert-badge">
              <ShieldCheck size={13} className="text-emerald-700" /> Direct Auth · AES-256-GCM · Weekly Encrypted Backups
            </span>
          </div>

          <h1 className="about-hero-title">
            The connected hotel.
            <br />
            <em>Built to predict, serve and scale.</em>
          </h1>

          <p className="about-hero-lead">
            Disconnected PMS, kitchen tickets, paper room compendiums, and spreadsheet pricing slow down hospitality teams. AI Hotel OS connects stay lifecycles, Smart Room QR services, staff operations, and Demand Radar 3.0 on one shared operating foundation.
          </p>

          <div className="about-hero-actions">
            <Link to="/sandbox" className="about-primary-btn">
              <span>Try Interactive Sandbox</span>
              <QrCode size={16} />
            </Link>
            <Link to="/setup" className="about-secondary-btn">
              <span>Start Setup Center</span>
              <Rocket size={16} />
            </Link>
          </div>

          {/* Substantiated Architecture Strip */}
          <div className="about-metric-strip">
            <div className="about-stat-card">
              <small>Core Architecture</small>
              <strong>7 Pillars</strong>
              <span>PMS, Guest 360, KDS, Radar &amp; Billing</span>
            </div>
            <div className="about-stat-card">
              <small>Onboarding Workflow</small>
              <strong>12 Steps</strong>
              <span>Guided PostgreSQL setup &amp; drafts</span>
            </div>
            <div className="about-stat-card">
              <small>Data Protection</small>
              <strong>Weekly Auto</strong>
              <span>AES-256-GCM + SHA-256 backups</span>
            </div>
            <div className="about-stat-card">
              <small>Access Security</small>
              <strong>8 Staff Roles</strong>
              <span>Direct login + strict RBAC &amp; RLS</span>
            </div>
          </div>
        </div>
      </section>

      {/* Operational Comparison Table */}
      <section className="about-comparison-section">
        <div className="about-container">
          <div className="about-section-header">
            <p className="experience-kicker">
              <span /> Why Hoteliers Consolidate
            </p>
            <h2>
              Fragmented software vs.
              <br />
              <em>one connected operating system.</em>
            </h2>
          </div>

          <div className="about-table-wrap">
            <table className="about-table">
              <thead>
                <tr>
                  <th>Operational Area</th>
                  <th className="about-th-legacy">Legacy Fragmented Stack</th>
                  <th className="about-th-hoteljoy">AI Hotel OS Unified Stack</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="about-td-feature">{row.feature}</td>
                    <td className="about-td-legacy">
                      <XCircle size={15} className="text-rose-500 shrink-0" />
                      <span>{row.legacy}</span>
                    </td>
                    <td className="about-td-hoteljoy">
                      <CheckCircle2 size={15} className="text-emerald-700 shrink-0" />
                      <strong>{row.hotelOs}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Seven Core Capabilities */}
      <section className="about-capabilities-section">
        <div className="about-container">
          <div className="about-section-header">
            <p className="experience-kicker">
              <span /> What AI Hotel OS Delivers
            </p>
            <h2>
              Seven pillars of modern
              <br />
              <em>connected hospitality.</em>
            </h2>
          </div>

          <div className="about-caps-grid">
            {SEVEN_PILLARS.map((pillar) => {
              const Icon = PILLAR_ICONS[pillar.number];
              return (
                <div key={pillar.number} className="about-cap-card">
                  <div className="about-cap-icon-wrap">
                    <Icon size={22} className="text-emerald-700" />
                  </div>
                  <h3>{pillar.number}. {pillar.title}</h3>
                  <p>{pillar.summary}</p>
                  <div className="about-cap-footer">
                    {pillar.highlights.map((h) => (
                      <span key={h}>✓ {h}</span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Guest Requests to Operations Architecture Diagram */}
      <section className="about-pipeline-section">
        <div className="about-container">
          <div className="about-section-header">
            <p className="experience-kicker">
              <span /> Interconnected Execution Architecture
            </p>
            <h2>
              How every guest request connects
              <br />
              <em>directly to hotel operations.</em>
            </h2>
          </div>

          <div className="feature-steps-grid">
            <div className="feature-step-card">
              <small>01 · Room Action</small>
              <strong>Guest QR Portal (/r/$qrToken)</strong>
              <p>Stay-verified guest submits meal order, Wi-Fi help, amenity request, or chat message with HMAC cookie.</p>
            </div>
            <div className="feature-step-card">
              <small>02 · Server Validation &amp; Routing</small>
              <strong>API &amp; Deterministic Router</strong>
              <p>Validates active check-in status, calculates pricing server-side, and classifies department + SLA target.</p>
            </div>
            <div className="feature-step-card">
              <small>03 · Live Department Sync</small>
              <strong>KDS, Housekeeping, Engineering, Inbox</strong>
              <p>Writes `kitchen_tickets`, `housekeeping_tasks`, `maintenance_tickets`, or `guest_messages` in parallel.</p>
            </div>
            <div className="feature-step-card">
              <small>04 · Folio &amp; Analytics Closure</small>
              <strong>Accounting Ledger &amp; Checkout</strong>
              <p>Posts idempotent room charges to `folio_charges` and revokes QR sessions when front desk checks out.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Setup Center Guest Experience Mapping */}
      <section className="about-comparison-section">
        <div className="about-container">
          <div className="about-section-header">
            <p className="experience-kicker">
              <span /> Property Setup &amp; Configuration Ownership
            </p>
            <h2>
              Zero duplicated settings across
              <br />
              <em>Setup Center and Operations.</em>
            </h2>
          </div>

          <div className="feature-hub-grid">
            {SETUP_CONCIERGE_BRIDGE.map((item) => (
              <div key={item.area} className="feature-hub-card">
                <small>{item.setupStep}</small>
                <h3>{item.area}</h3>
                <p>{item.description}</p>
                <span>Canonical Control: {item.location}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hospitality Solutions */}
      <section className="solutions-band">
        <div className="about-container">
          <div className="about-section-header">
            <p className="experience-kicker">
              <span /> Hospitality Use Cases
            </p>
            <h2>
              Designed for every property model
              <br />
              <em>across the hospitality spectrum.</em>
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
                <ul className="solution-list">
                  {sol.configurationHighlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive ROI Estimation Model */}
      <section className="about-roi-section">
        <div className="about-container">
          <div className="about-roi-card">
            <div className="about-roi-left">
              <p className="experience-kicker">
                <span /> Illustrative Model Estimate
              </p>
              <h2>
                Estimate your property’s
                <br />
                <em>direct capture &amp; yield range.</em>
              </h2>
              <p>
                Planning estimator showing illustrative annual impact based on assumed 70% occupancy, 25% OTA-to-direct share shift, and +8% demand-driven ADR lift. Actual outcomes depend on local demand and execution.
              </p>

              <div className="about-roi-inputs">
                <div className="about-input-group">
                  <label htmlFor="roi-rooms">Number of Guest Rooms: <strong>{roomCount} keys</strong></label>
                  <input
                    id="roi-rooms"
                    type="range"
                    min={10}
                    max={250}
                    step={5}
                    value={roomCount}
                    onChange={(e) => setRoomCount(Number(e.target.value))}
                    className="about-slider"
                  />
                </div>

                <div className="about-input-group">
                  <label htmlFor="roi-adr">Average Nightly Rate (ADR): <strong>₹{avgAdr.toLocaleString("en-IN")}</strong></label>
                  <input
                    id="roi-adr"
                    type="range"
                    min={2500}
                    max={35000}
                    step={500}
                    value={avgAdr}
                    onChange={(e) => setAvgAdr(Number(e.target.value))}
                    className="about-slider"
                  />
                </div>
              </div>
            </div>

            <div className="about-roi-right">
              <div className="about-roi-summary">
                <small>Illustrative Annual Model Estimate</small>
                <strong className="about-roi-total">
                  ₹{Math.round(totalAnnualGain).toLocaleString("en-IN")}
                </strong>
                <span className="about-roi-total-sub">projected estimate (not a guarantee)</span>
              </div>

              <div className="about-roi-breakdown">
                <div className="about-roi-item">
                  <div className="about-roi-item-title">
                    <CheckCircle2 size={15} className="text-emerald-700" />
                    <span>Est. Direct Booking Commission Savings</span>
                  </div>
                  <strong>₹{Math.round(otaCommissionSaved).toLocaleString("en-IN")}</strong>
                </div>

                <div className="about-roi-item">
                  <div className="about-roi-item-title">
                    <TrendingUp size={15} className="text-amber-600" />
                    <span>Est. Event Surge Pricing Lift (+8%)</span>
                  </div>
                  <strong>₹{Math.round(demandRadarLift).toLocaleString("en-IN")}</strong>
                </div>
              </div>

              <Link to="/sandbox" className="about-roi-cta">
                <span>Explore Live Interactive Sandbox</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="about-faq-section">
        <div className="about-container">
          <div className="about-section-header">
            <p className="experience-kicker">
              <span /> Frequently Asked Questions
            </p>
            <h2>
              Key questions before launching
              <br />
              <em>AI Hotel OS on your property.</em>
            </h2>
          </div>

          <div className="about-faq-list">
            {FAQS.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={faq.q} className={`about-faq-item ${isOpen ? "about-faq-item--open" : ""}`}>
                  <button
                    type="button"
                    className="about-faq-question"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown size={18} className="about-faq-chevron" />
                  </button>
                  {isOpen && (
                    <div className="about-faq-answer">
                      <p>{faq.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final Banner */}
      <section className="about-cta-banner">
        <div className="about-container">
          <div className="about-cta-card">
            <h2>
              Ready to test the connected
              <br />
              <em>hospitality operating system?</em>
            </h2>
            <p>
              Walk through the fictional resort inside the Interactive Sandbox or open the Staff Portal directly.
            </p>
            <div className="about-cta-buttons">
              <Link to="/sandbox" className="about-primary-btn">
                <span>Open Interactive Sandbox</span>
                <ArrowRight size={16} />
              </Link>
              <Link to="/setup" className="about-secondary-btn">
                <span>Start Hotel Setup Wizard</span>
                <Compass size={16} />
              </Link>
              <Link to="/auth" className="about-signin-btn">
                <span>Staff Direct Login</span>
                <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
