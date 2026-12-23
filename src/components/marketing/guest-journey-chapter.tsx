import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BellRing,
  Bot,
  ChefHat,
  Compass,
  DoorOpen,
  KeyRound,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  QrCode,
  Receipt,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  Wifi,
} from "lucide-react";

interface JourneyScene {
  id: string;
  number: string;
  kicker: string;
  title: string;
  narrative: string;
  metricLabel: string;
  metricValue: string;
  routeTo: string;
  routeLabel: string;
  icon: typeof DoorOpen;
}

const SCENES: JourneyScene[] = [
  {
    id: "room-arrival",
    number: "01",
    kicker: "Suite Arrival · Check-In Sync",
    title: "Luxury room arrival synchronized with housekeeping.",
    narrative:
      "The moment reception checks a guest into Suite 304, the physical room record moves from Ready to In-House—activating the digital stay window without a single manual tablet setup.",
    metricLabel: "Stay State",
    metricValue: "Checked In · Session Armed",
    routeTo: "/features/digital-guest-experience",
    routeLabel: "Explore Guest Experience 360",
    icon: DoorOpen,
  },
  {
    id: "qr-scan",
    number: "02",
    kicker: "Zero-App Entry · Bedside Scan",
    title: "Guest discovers and scans the stay-verified Room QR.",
    narrative:
      "A 128-bit cryptographic QR opens Cove House’s branded portal instantly. Public browsing stays privacy-safe; entering the room PIN unlocks encrypted Wi-Fi QR and in-room controls.",
    metricLabel: "Security Boundary",
    metricValue: "HMAC HttpOnly + Rate Limit",
    routeTo: "/features/smart-room-qr",
    routeLabel: "How Smart Room QR Works",
    icon: QrCode,
  },
  {
    id: "dining-kds",
    number: "03",
    kicker: "In-Room Dining · Kitchen Display",
    title: "Customize dining and dispatch straight to the kitchen.",
    narrative:
      "Tapping Coastal Malabari Curry + garlic naan validates live stock, creates a kitchen station ticket (`HOT_LINE`), updates prep timers in the room, and posts idempotently to the reservation folio.",
    metricLabel: "Order -> KDS -> Folio",
    metricValue: "One Canonical State",
    routeTo: "/features/in-room-dining",
    routeLabel: "Inspect In-Room Dining & KDS",
    icon: UtensilsCrossed,
  },
  {
    id: "nearby-geo",
    number: "04",
    kicker: "Destination Intelligence · GPS Origin",
    title: "Verified nearby attractions calculated from your property.",
    narrative:
      "Anchored to your hotel’s exact latitude and longitude, guests filter beaches, restaurants, clinics, and transit hubs with transparent walking and driving times plus real map directions.",
    metricLabel: "Origin Accuracy",
    metricValue: "Verified Geo + House Tips",
    routeTo: "/features/location-intelligence",
    routeLabel: "View Location Intelligence",
    icon: Compass,
  },
  {
    id: "messaging-dispatch",
    number: "05",
    kicker: "AI Concierge · Department Routing",
    title: "Requests and messages route themselves to the right team.",
    narrative:
      "Extra towels route automatically to Housekeeping; AC trouble creates a Maintenance ticket; and the AI Concierge answers breakfast questions while escalating sensitive requests to reception.",
    metricLabel: "Shift Handover",
    metricValue: "7-Department Auto-Routing",
    routeTo: "/features/guest-communication",
    routeLabel: "See Messaging & Routing",
    icon: MessageSquare,
  },
  {
    id: "unified-command",
    number: "06",
    kicker: "Command Centre · Operational Intelligence",
    title: "Unified administration across stays, kitchens, and rates.",
    narrative:
      "Hospitality leaders monitor live service SLAs, toggle unavailable dishes across every room in one click, revoke guest sessions at checkout, and pair guest experience with Demand Radar 3.0.",
    metricLabel: "Lifecycle Close",
    metricValue: "Checkout Revokes QR Access",
    routeTo: "/sandbox",
    routeLabel: "Test Inside Interactive Sandbox",
    icon: LayoutDashboard,
  },
];

function SceneVisual({ sceneIndex }: { sceneIndex: number }) {
  return (
    <div className="journey-visual-card" aria-live="polite">
      <div className="journey-visual-topbar">
        <span>
          <Sparkles size={13} /> Scene 0{sceneIndex + 1} / 06
        </span>
        <small>{SCENES[sceneIndex].metricValue}</small>
      </div>

      {sceneIndex === 0 && (
        <div className="journey-scene-stage">
          <div className="journey-suite-banner">
            <div>
              <small>PMS Reservation Lifecycle</small>
              <strong>Suite 304 · Ocean Pool Wing</strong>
            </div>
            <span className="journey-pill-live">Checked In</span>
          </div>
          <div className="journey-mini-grid">
            <div className="journey-mini-box">
              <KeyRound size={16} />
              <strong>Housekeeping</strong>
              <small>Inspected &amp; Ready · 14:20</small>
            </div>
            <div className="journey-mini-box">
              <ShieldCheck size={16} />
              <strong>Room QR Window</strong>
              <small>Active until Oct 16 · 11:00</small>
            </div>
          </div>
        </div>
      )}

      {sceneIndex === 1 && (
        <div className="journey-scene-stage">
          <div className="journey-qr-unlock">
            <div className="journey-qr-box" aria-hidden="true">
              <QrCode size={48} strokeWidth={1.5} />
            </div>
            <div>
              <small>Stay-Verified Entry</small>
              <strong>/r/cove-304-9kL2xP…</strong>
              <p>Public preview shows hotel facilities; PIN verification unlocks Wi-Fi QR &amp; ordering.</p>
            </div>
          </div>
          <div className="journey-mini-grid">
            <div className="journey-mini-box">
              <Wifi size={16} />
              <strong>CoveHouse_Floor3_5G</strong>
              <small>AES-256-GCM · Scan-to-join QR</small>
            </div>
            <div className="journey-mini-box">
              <ShieldCheck size={16} />
              <strong>Brute-Force Shield</strong>
              <small>Lockout after 5 bad PINs</small>
            </div>
          </div>
        </div>
      )}

      {sceneIndex === 2 && (
        <div className="journey-scene-stage">
          <div className="journey-pipeline-row">
            <div className="journey-pipe-step journey-pipe-step--done">
              <UtensilsCrossed size={15} />
              <strong>Room Cart</strong>
              <small>₹1,420 + GST</small>
            </div>
            <div className="journey-pipe-step journey-pipe-step--active">
              <ChefHat size={15} />
              <strong>KDS Ticket #402</strong>
              <small>Preparing · 12 min</small>
            </div>
            <div className="journey-pipe-step">
              <Receipt size={15} />
              <strong>Folio Posted</strong>
              <small>Idempotent Key</small>
            </div>
          </div>
          <div className="journey-folio-line">
            <span>2x Malabari Prawn Curry · 2x Garlic Naan (No peanuts)</span>
            <strong>₹1,491</strong>
          </div>
        </div>
      )}

      {sceneIndex === 3 && (
        <div className="journey-scene-stage">
          <div className="journey-place-list">
            <div className="journey-place-row">
              <MapPin size={15} />
              <div>
                <strong>Chapora Lighthouse Walk</strong>
                <small>Verified Origin · 1.1 km · ~14 min walk</small>
              </div>
              <span>Sightseeing</span>
            </div>
            <div className="journey-place-row">
              <Compass size={15} />
              <div>
                <strong>Coastal Pharmacy &amp; Clinic</strong>
                <small>Verified Origin · 2.4 km · ~7 min drive</small>
              </div>
              <span>24h Essentials</span>
            </div>
          </div>
        </div>
      )}

      {sceneIndex === 4 && (
        <div className="journey-scene-stage">
          <div className="journey-chat-preview">
            <div className="journey-bubble-guest">
              &ldquo;Could we get 2 extra pool towels and check Spa hours?&rdquo;
            </div>
            <div className="journey-bubble-ai">
              <Bot size={13} /> <span>AI Concierge · Labelled Assistant</span>
              <p>Aura Spa is open until 21:00. I&apos;ve dispatched fresh towels to Housekeeping (SLA 15 min).</p>
            </div>
          </div>
          <div className="journey-mini-grid">
            <div className="journey-mini-box">
              <BellRing size={15} />
              <strong>HOUSEKEEPING</strong>
              <small>Assigned · In Progress</small>
            </div>
            <div className="journey-mini-box">
              <ShieldCheck size={15} />
              <strong>Human Takeover Ready</strong>
              <small>Reception can pause AI anytime</small>
            </div>
          </div>
        </div>
      )}

      {sceneIndex === 5 && (
        <div className="journey-scene-stage">
          <div className="journey-pipeline-row">
            <div className="journey-pipe-step journey-pipe-step--done">
              <strong>Live Menu Sync</strong>
              <small>1-Click 86 Toggle</small>
            </div>
            <div className="journey-pipe-step journey-pipe-step--done">
              <strong>Checkout Revoke</strong>
              <small>Sessions Closed</small>
            </div>
            <div className="journey-pipe-step journey-pipe-step--active">
              <strong>Demand Radar</strong>
              <small>Catchment Signals</small>
            </div>
          </div>
          <div className="journey-folio-line">
            <span>All modules read canonical Neon + Supabase property state</span>
            <strong>100% Synced</strong>
          </div>
        </div>
      )}
    </div>
  );
}

export function GuestJourneyChapter() {
  const [activeScene, setActiveScene] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 960px)");
    let raf = 0;

    const updateByScroll = () => {
      raf = 0;
      if (reduced.matches) return;
      if (desktop.matches && stageRef.current && frameRef.current) {
        const bounds = stageRef.current.getBoundingClientRect();
        const top = parseFloat(getComputedStyle(frameRef.current).top) || 88;
        const travel = bounds.height - frameRef.current.offsetHeight;
        if (travel <= 0) return;
        const progress = Math.max(0, Math.min(1, (top - bounds.top) / travel));
        setActiveScene(Math.round(progress * (SCENES.length - 1)));
      }
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(updateByScroll);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (desktop.matches || reduced.matches) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.sceneIndex);
            if (!Number.isNaN(idx)) setActiveScene(idx);
          }
        }
      },
      { threshold: 0.55 },
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    updateByScroll();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const selectScene = (index: number) => {
    setActiveScene(index);
    if (!stageRef.current || !frameRef.current) return;
    if (!window.matchMedia("(min-width: 960px) and (prefers-reduced-motion: no-preference)").matches) return;
    const bounds = stageRef.current.getBoundingClientRect();
    const top = parseFloat(getComputedStyle(frameRef.current).top) || 88;
    const travel = bounds.height - frameRef.current.offsetHeight;
    if (travel <= 0) return;
    const offset = (travel * index) / (SCENES.length - 1);
    window.scrollTo({ top: window.scrollY + bounds.top - top + offset, behavior: "smooth" });
  };

  const current = SCENES[activeScene];

  return (
    <section
      id="guest-journey"
      className="guest-journey-section"
      aria-labelledby="guest-journey-title"
    >
      <div className="journey-container">
        <header className="journey-header">
          <p className="experience-kicker">
            <span /> Smart Guest Experience 360 · Six-Scene Story
          </p>
          <h2 id="guest-journey-title">
            From Check-In
            <br />
            <em>to Extraordinary.</em>
          </h2>
          <p className="journey-lead">
            Scroll forward or back—or select any moment—to trace how a single stay-verified Room QR links your guest directly to dining, Wi-Fi, curated destinations, and hotel operations.
          </p>
        </header>

        <div ref={stageRef} className="journey-scroll-stage">
          <div ref={frameRef} className="journey-sticky-frame">
            <div className="journey-scenes-list" role="tablist" aria-label="Guest journey scenes">
              {SCENES.map((scene, idx) => {
                const Icon = scene.icon;
                const isSelected = idx === activeScene;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    data-scene-index={idx}
                    ref={(el) => {
                      stepRefs.current[idx] = el;
                    }}
                    onClick={() => selectScene(idx)}
                    className={`journey-scene-btn ${isSelected ? "journey-scene-btn--active" : ""}`}
                  >
                    <span className="journey-scene-num">{scene.number}</span>
                    <div className="journey-scene-text">
                      <small>{scene.kicker}</small>
                      <strong>{scene.title}</strong>
                    </div>
                    <Icon size={17} className="journey-scene-icon" />
                  </button>
                );
              })}
            </div>

            <div className="journey-stage-panel" role="tabpanel">
              <div className="journey-stage-copy">
                <span className="journey-stage-kicker">{current.kicker}</span>
                <h3>{current.title}</h3>
                <p>{current.narrative}</p>
              </div>

              <SceneVisual sceneIndex={activeScene} />

              <div className="journey-stage-footer">
                <Link to={current.routeTo as any} className="journey-stage-link">
                  <span>{current.routeLabel}</span>
                  <ArrowRight size={15} />
                </Link>
                <div className="journey-progress-dots" aria-hidden="true">
                  {SCENES.map((scene, i) => (
                    <span
                      key={scene.id}
                      className={i === activeScene ? "journey-dot journey-dot--active" : "journey-dot"}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
