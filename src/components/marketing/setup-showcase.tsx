import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Building2,
  Users,
  Lock,
  Plug,
  Globe,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Layers,
  KeyRound,
  Check,
} from "lucide-react";

interface SetupStepItem {
  number: string;
  title: string;
  category: string;
  description: string;
  deliverable: string;
  icon: typeof Building2;
}

const SETUP_STEPS: SetupStepItem[] = [
  {
    number: "01",
    title: "Business & Legal Identity",
    category: "Property",
    description: "Legal corporate structure, tax GSTIN configuration, property geolocation, and currency specifications.",
    deliverable: "Automated organization container & schema",
    icon: Building2,
  },
  {
    number: "02",
    title: "Staff & Role-Based RBAC",
    category: "Access",
    description: "Owner, General Manager, Front Desk, Concierge and Revenue Manager accounts with dual-control privileges.",
    deliverable: "19 distinct hospitality roles provisioned",
    icon: Users,
  },
  {
    number: "03",
    title: "Settlement Banking & Security",
    category: "Finance",
    description: "Automated merchant onboarding, KYC verification, payout schedule and bank account masking.",
    deliverable: "Escrow & payout settlement routing",
    icon: Lock,
  },
  {
    number: "04",
    title: "OTA & ARI Distribution",
    category: "Channels",
    description: "Two-way ARI synchronization with direct first-party booking engine, Booking.com, Expedia and Google Hotels.",
    deliverable: "Dry-run verified rate & inventory mapping",
    icon: Plug,
  },
  {
    number: "05",
    title: "White-Label Branding & DNS",
    category: "Domains",
    description: "Custom guest portal hostname with automated SSL provisioning and cryptographic TXT anti-takeover token.",
    deliverable: "Zero-SSL Cloudflare edge verification",
    icon: Globe,
  },
  {
    number: "06",
    title: "Operational Go / No-Go Launch",
    category: "Activation",
    description: "Automated synthetic test reservation, credit card tokenization test, keycard pass issuance, and go-live gate.",
    deliverable: "Full production activation certificate",
    icon: ShieldCheck,
  },
];

export function SetupShowcase() {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const activeStep = SETUP_STEPS[activeStepIndex];

  return (
    <section id="setup-center" className="setup-showcase" aria-labelledby="setup-showcase-title">
      <div className="setup-container">
        <header className="setup-header">
          <p className="experience-kicker">
            <span /> White-Label SaaS 3.0 Control Plane
          </p>
          <h2 id="setup-showcase-title">
            Zero-Touch Hotel Setup.
            <br />
            <em>Launch a property without writing code.</em>
          </h2>
          <p className="setup-subtitle">
            Whether you operate an independent 45-room boutique hotel or manage a 1,000-property reseller fleet, the self-service setup wizard handles tenant provisioning, staff RBAC, settlement accounts and custom domain verification in minutes.
          </p>
        </header>

        {/* Setup Flow Grid */}
        <div className="setup-grid">
          {/* Left Step Navigator */}
          <div className="setup-nav-list">
            {SETUP_STEPS.map((step, idx) => {
              const isSelected = idx === activeStepIndex;
              const Icon = step.icon;

              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => setActiveStepIndex(idx)}
                  className={`setup-step-button ${isSelected ? "setup-step-button--active" : ""}`}
                >
                  <span className="setup-step-number">{step.number}</span>
                  <div className="setup-step-info">
                    <span className="setup-step-category">{step.category}</span>
                    <strong className="setup-step-title">{step.title}</strong>
                  </div>
                  <Icon size={18} className="setup-step-icon" />
                </button>
              );
            })}
          </div>

          {/* Right Step Detail Card */}
          <div className="setup-detail-card">
            <div className="setup-card-header">
              <span className="setup-card-badge">Step {activeStep.number} of 06</span>
              <span className="setup-card-security">
                <ShieldCheck size={14} className="text-emerald-700" /> Cloudflare Edge Verified
              </span>
            </div>

            <div className="setup-card-body">
              <h3 className="setup-active-title">{activeStep.title}</h3>
              <p className="setup-active-desc">{activeStep.description}</p>

              <div className="setup-deliverable-box">
                <small>Engine Automation Outcome</small>
                <div className="setup-deliverable-item">
                  <CheckCircle2 size={16} className="text-emerald-700" />
                  <span>{activeStep.deliverable}</span>
                </div>
              </div>

              {/* Guest Experience Onboarding Integration */}
              <div className="setup-safeguards-box">
                <strong>Guest Experience Modules Connected in Setup:</strong>
                <ul>
                  <li>
                    <Check size={13} /> Guest portal branding, Room QR generation &amp; session security
                  </li>
                  <li>
                    <Check size={13} /> F&amp;B menus, encrypted Wi-Fi vault, GPS origin &amp; nearby places
                  </li>
                  <li>
                    <Check size={13} /> Department routing &amp; live guest inbox takeover (/concierge/inbox)
                  </li>
                </ul>
              </div>
            </div>

            <div className="setup-card-footer">
              <Link to="/setup" className="setup-launch-btn">
                <span>Open Self-Service Setup Center</span>
                <ArrowRight size={16} />
              </Link>
              <Link to="/sandbox" className="setup-control-link">
                Preview in Sandbox <ArrowRight size={13} />
              </Link>
              <Link to="/dashboard/launch-v2" className="setup-control-link">
                View Fleet Launch Control <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
